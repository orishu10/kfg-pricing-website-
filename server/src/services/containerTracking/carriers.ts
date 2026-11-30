export interface CarrierConfig {
  code: string;
  name: string;
  shippingLines: string[];
  apiBaseUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  tokenScope: string;
  subscriptionKey: string;
  subscriptionHeader: string;
}

interface CarrierDefinition {
  code: string;
  name: string;
  shippingLines: string[];
  defaultSubscriptionHeader: string;
}

const CARRIER_DEFINITIONS: CarrierDefinition[] = [
  { code: 'MSC', name: 'MSC', shippingLines: ['MSC'], defaultSubscriptionHeader: '' },
  { code: 'ZIM', name: 'ZIM', shippingLines: ['ZIM'], defaultSubscriptionHeader: 'Ocp-Apim-Subscription-Key' },
  { code: 'MAERSK', name: 'Maersk', shippingLines: ['MAERSK'], defaultSubscriptionHeader: 'Consumer-Key' },
  { code: 'HAPAG', name: 'Hapag-Lloyd', shippingLines: ['HAPAG LLOYD', 'HAPAG-LLOYD', 'HAPAG'], defaultSubscriptionHeader: 'X-IBM-Client-Id' },
  { code: 'CMA', name: 'CMA CGM', shippingLines: ['CMA CGM', 'CMA'], defaultSubscriptionHeader: 'KeyId' },
  { code: 'ONE', name: 'ONE', shippingLines: ['ONE', 'OCEAN NETWORK EXPRESS'], defaultSubscriptionHeader: '' },
];

export const normalizeShippingLine = (value: string): string =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, '');

const environmentValue = (code: string, suffix: string): string =>
  process.env[`${code}_${suffix}`]?.trim() ?? '';

const toCarrierConfig = (definition: CarrierDefinition): CarrierConfig => ({
  code: definition.code,
  name: definition.name,
  shippingLines: definition.shippingLines,
  apiBaseUrl: environmentValue(definition.code, 'API_BASE_URL').replace(/\/+$/, ''),
  tokenUrl: environmentValue(definition.code, 'TOKEN_URL'),
  clientId: environmentValue(definition.code, 'CLIENT_ID'),
  clientSecret: environmentValue(definition.code, 'CLIENT_SECRET'),
  tokenScope: environmentValue(definition.code, 'TOKEN_SCOPE'),
  subscriptionKey: environmentValue(definition.code, 'SUBSCRIPTION_KEY'),
  subscriptionHeader:
    environmentValue(definition.code, 'SUBSCRIPTION_HEADER') || definition.defaultSubscriptionHeader,
});

const hasCredentials = (carrier: CarrierConfig): boolean =>
  Boolean(carrier.subscriptionKey || (carrier.tokenUrl && carrier.clientId && carrier.clientSecret));

export const isCarrierConfigured = (carrier: CarrierConfig): boolean =>
  Boolean(carrier.apiBaseUrl) && hasCredentials(carrier);

export const configuredCarriers = (): CarrierConfig[] =>
  CARRIER_DEFINITIONS.map(toCarrierConfig).filter(isCarrierConfigured);

export const carrierForShippingLine = (shippingLine: string | null): CarrierConfig | null => {
  if (!shippingLine) return null;
  const normalized = normalizeShippingLine(shippingLine);
  const definition = CARRIER_DEFINITIONS.find((candidate) =>
    candidate.shippingLines.some((line) => normalizeShippingLine(line) === normalized),
  );
  return definition ? toCarrierConfig(definition) : null;
};
