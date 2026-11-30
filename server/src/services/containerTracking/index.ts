import { carrierForShippingLine, isCarrierConfigured, type CarrierConfig } from './carriers';
import { finalArrivalEstimate, toEventList } from './dcsaEvents';

export type TrackingStatus = 'ok' | 'not_found' | 'error' | 'unsupported';

export interface TrackableShipment {
  shipping_line: string | null;
  container_number: string | null;
  mbl_number: string | null;
  booking: string | null;
}

export interface TrackingResult {
  status: TrackingStatus;
  carrier: string;
  eta: string | null;
  message: string;
  authFailed?: boolean;
}

interface CachedToken {
  value: string;
  expiresAt: number;
}

const REQUEST_TIMEOUT_MS = 20_000;

const TOKEN_REFRESH_MARGIN_MS = 60_000;

const DEFAULT_TOKEN_LIFETIME_SECONDS = 3600;

const tokenCache = new Map<string, CachedToken>();

class AuthenticationError extends Error {}

const trimmed = (value: string | null): string => value?.trim() ?? '';

const lookupParameter = (shipment: TrackableShipment): [string, string] | null => {
  const container = trimmed(shipment.container_number).replace(/\s+/g, '').toUpperCase();
  if (container) return ['equipmentReference', container];
  const billOfLading = trimmed(shipment.mbl_number);
  if (billOfLading) return ['transportDocumentReference', billOfLading];
  const booking = trimmed(shipment.booking);
  if (booking) return ['carrierBookingReference', booking];
  return null;
};

const fetchWithTimeout = (url: string, init: RequestInit) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

const requestToken = async (carrier: CarrierConfig): Promise<string> => {
  const cached = tokenCache.get(carrier.code);
  if (cached && cached.expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()) return cached.value;

  const form = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: carrier.clientId,
    client_secret: carrier.clientSecret,
  });
  if (carrier.tokenScope) form.set('scope', carrier.tokenScope);

  const headers: Record<string, string> = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (carrier.subscriptionKey && carrier.subscriptionHeader) {
    headers[carrier.subscriptionHeader] = carrier.subscriptionKey;
  }

  const response = await fetchWithTimeout(carrier.tokenUrl, { method: 'POST', headers, body: form });
  if (!response.ok) throw new AuthenticationError(`${carrier.name} login failed (HTTP ${response.status})`);

  const body = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new AuthenticationError(`${carrier.name} login returned no token`);

  tokenCache.set(carrier.code, {
    value: body.access_token,
    expiresAt: Date.now() + (body.expires_in ?? DEFAULT_TOKEN_LIFETIME_SECONDS) * 1000,
  });
  return body.access_token;
};

const requestHeaders = async (carrier: CarrierConfig): Promise<Record<string, string>> => {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (carrier.subscriptionKey && carrier.subscriptionHeader) {
    headers[carrier.subscriptionHeader] = carrier.subscriptionKey;
  }
  if (carrier.tokenUrl && carrier.clientId && carrier.clientSecret) {
    headers.Authorization = `Bearer ${await requestToken(carrier)}`;
  }
  return headers;
};

const result = (
  status: TrackingStatus,
  carrier: string,
  message: string,
  eta: string | null = null,
  authFailed = false,
): TrackingResult => ({ status, carrier, eta, message, authFailed });

export const trackShipment = async (shipment: TrackableShipment): Promise<TrackingResult> => {
  const carrier = carrierForShippingLine(shipment.shipping_line);
  const carrierName = carrier?.name ?? trimmed(shipment.shipping_line);

  if (!carrier) return result('unsupported', carrierName, 'No API connection for this shipping line');
  if (!isCarrierConfigured(carrier)) return result('unsupported', carrierName, `${carrier.name} API key not set up yet`);

  const parameter = lookupParameter(shipment);
  if (!parameter) return result('not_found', carrierName, 'No container, MBL or booking number');

  try {
    const url = new URL(`${carrier.apiBaseUrl}/events`);
    url.searchParams.set(parameter[0], parameter[1]);
    url.searchParams.set('eventType', 'TRANSPORT');

    const response = await fetchWithTimeout(url.toString(), { headers: await requestHeaders(carrier) });

    if (response.status === 401 || response.status === 403) {
      tokenCache.delete(carrier.code);
      return result('error', carrierName, `${carrier.name} rejected the API key (HTTP ${response.status})`, null, true);
    }
    if (response.status === 404) return result('not_found', carrierName, `${carrier.name} has no record of ${parameter[1]}`);
    if (!response.ok) return result('error', carrierName, `${carrier.name} API error (HTTP ${response.status})`);

    const estimate = finalArrivalEstimate(toEventList(await response.json()));
    if (!estimate) return result('not_found', carrierName, `${carrier.name} returned no arrival estimate yet`);

    const detail = [estimate.location, estimate.vessel, estimate.classifier].filter(Boolean).join(' · ');
    return result('ok', carrierName, detail, estimate.eta);
  } catch (err) {
    if (err instanceof AuthenticationError) return result('error', carrierName, err.message, null, true);
    const message = err instanceof Error ? err.message : String(err);
    return result('error', carrierName, `${carrier.name} request failed: ${message}`);
  }
};
