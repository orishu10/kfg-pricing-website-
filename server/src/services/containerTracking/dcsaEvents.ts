export interface DcsaTransportEvent {
  eventType?: string;
  eventClassifierCode?: string;
  eventDateTime?: string;
  eventCreatedDateTime?: string;
  transportEventTypeCode?: string;
  transportCall?: {
    UNLocationCode?: string;
    location?: { UNLocationCode?: string; locationName?: string };
    vessel?: { vesselName?: string };
  };
}

export interface ArrivalEstimate {
  eta: string;
  classifier: string;
  location: string;
  vessel: string;
}

const CLASSIFIER_PRIORITY: Record<string, number> = { ACT: 3, EST: 2, PLN: 1 };

const ARRIVAL_EVENT_CODE = 'ARRI';

const eventLocation = (event: DcsaTransportEvent): string =>
  event.transportCall?.location?.UNLocationCode ??
  event.transportCall?.UNLocationCode ??
  event.transportCall?.location?.locationName ??
  '';

const timestamp = (value: string | undefined): number => {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
};

const isArrival = (event: DcsaTransportEvent): boolean =>
  event.transportEventTypeCode === ARRIVAL_EVENT_CODE &&
  Boolean(event.eventDateTime) &&
  (event.eventClassifierCode ?? '') in CLASSIFIER_PRIORITY;

const isStrongerEstimate = (candidate: DcsaTransportEvent, current: DcsaTransportEvent): boolean => {
  const priorityGap =
    CLASSIFIER_PRIORITY[candidate.eventClassifierCode ?? ''] - CLASSIFIER_PRIORITY[current.eventClassifierCode ?? ''];
  if (priorityGap !== 0) return priorityGap > 0;
  return timestamp(candidate.eventCreatedDateTime) > timestamp(current.eventCreatedDateTime);
};

export const toEventList = (body: unknown): DcsaTransportEvent[] => {
  if (Array.isArray(body)) return body as DcsaTransportEvent[];
  const events = (body as { events?: unknown } | null)?.events;
  return Array.isArray(events) ? (events as DcsaTransportEvent[]) : [];
};

export const finalArrivalEstimate = (events: DcsaTransportEvent[]): ArrivalEstimate | null => {
  const arrivals = events.filter(isArrival);
  if (arrivals.length === 0) return null;

  const finalLocation = eventLocation(
    arrivals.reduce((latest, event) =>
      timestamp(event.eventDateTime) > timestamp(latest.eventDateTime) ? event : latest,
    ),
  );

  const best = arrivals
    .filter((event) => eventLocation(event) === finalLocation)
    .reduce((current, candidate) => (isStrongerEstimate(candidate, current) ? candidate : current));

  return {
    eta: (best.eventDateTime ?? '').slice(0, 10),
    classifier: best.eventClassifierCode ?? '',
    location: finalLocation,
    vessel: best.transportCall?.vessel?.vesselName ?? '',
  };
};
