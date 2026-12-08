import { formatNumber } from '../../../utils/format';
import {
  CURRENCY_SYMBOLS, DEFAULT_SUPPLIER_CURRENCY, EMPTY_PRICING, ILS_SYMBOL, PRICING_KEYS,
  HISTORY_FIELD_LABELS, HISTORY_INPUT_KEYS, ROUTE_CURRENCY_SUFFIX, TEXT_KEYS,
  type BulkField, type PricingForm,
} from './consts';
import {
  getFxRates, type Item, type Pricing, type PricingFieldChange, type PricingHistoryEntry, type Route,
} from '../../../api';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const LB_PER_KG = 2.20462;
const ILS_CURRENCY = 'ILS';

const INTEGER_KEYS: readonly string[] = [
  'units_in_case', 'cases_in_fcl', 'cases_per_pallet', 'pallets_per_fcl', 'pallets',
];
const RATE_KEYS: readonly string[] = ['ex_rate', 'ex_current'];

const toFixedStr = (v: string | number | null | undefined, digits: number): string => {
  if (v == null || v === '') return '';
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isNaN(n) ? String(v) : n.toFixed(digits);
};

export const to2 = (v: string | number | null | undefined): string => toFixedStr(v, 2);
export const to4 = (v: string | number | null | undefined): string => toFixedStr(v, 4);

export const pricingToForm = (p: Pricing): PricingForm => {
  const out = { ...EMPTY_PRICING };
  PRICING_KEYS.forEach((k) => {
    const v = (p as unknown as Record<string, unknown>)[k];
    if (v == null) { out[k] = ''; return; }
    if (TEXT_KEYS.includes(k) || INTEGER_KEYS.includes(k)) out[k] = String(v);
    else if (RATE_KEYS.includes(k)) out[k] = to4(v as string | number);
    else out[k] = to2(v as string | number);
  });
  return out;
};

export const itemCasesInContainer = (item: Item | undefined): string => {
  const cases = item?.cases_in_fcl ?? item?.cases_in_fcl_palletized;
  return cases != null ? String(cases) : '';
};

export const symbol = (currency: string | null | undefined): string =>
  CURRENCY_SYMBOLS[currency ?? ''] ?? ILS_SYMBOL;

export const currencyPair = (
  supplierCurrency: string | null | undefined,
  customerCurrency: string | null | undefined,
): string => {
  const from = (supplierCurrency ?? '').trim().toUpperCase() || DEFAULT_SUPPLIER_CURRENCY;
  const to = (customerCurrency ?? '').trim().toUpperCase();
  return to ? `${from} > ${to}` : '';
};

// "ILS > USD" → ['ILS', 'USD']: the supplier's currency, then the customer's.
export const currencyPairSides = (pair: string | null | undefined): [string, string] => {
  const [from = '', to = ''] = (pair ?? '').split('>').map((side) => side.trim().toUpperCase());
  return [from, to];
};

export const isSameCurrencyPair = (pair: string | null | undefined): boolean => {
  const [from, to] = currencyPairSides(pair);
  return !!from && from === to;
};

// Ex Rate is read as "supplier currency per one unit of customer currency",
// so a customer-currency amount is always the supplier amount divided by it.
export const exRateUnit = (pair: string | null | undefined): string => {
  const [from, to] = currencyPairSides(pair);
  return from && to ? `${symbol(from)}/${symbol(to)}` : '';
};

export const routeIncotermPrices = (
  route: Route | undefined,
  currency: string | null | undefined,
): Pick<PricingForm, 'fob' | 'cif' | 'dap' | 'ddp'> => {
  const suffix = ROUTE_CURRENCY_SUFFIX[currency ?? ''] ?? ROUTE_CURRENCY_SUFFIX.USD;
  const values = (route ?? {}) as unknown as Record<string, string | null | undefined>;
  return {
    fob: to2(values[`fob_${suffix}`]),
    cif: to2(values[`cif_${suffix}`]),
    dap: to2(values[`dap_${suffix}`]),
    ddp: to2(values[`ddp_${suffix}`]),
  };
};

export const fetchFxRate = async (pair: string): Promise<number | null> => {
  const [from, to] = currencyPairSides(pair);
  if (!from || !to) return null;
  if (from === to) return 1;
  try {
    const rates = await getFxRates();
    // The Bank of Israel quotes shekels per one unit of each foreign currency.
    const shekelsPer = (currency: string): number | null =>
      currency === ILS_CURRENCY ? 1 : rates[currency as keyof typeof rates];
    const fromRate = shekelsPer(from);
    const toRate = shekelsPer(to);
    if (!fromRate || !toRate || fromRate <= 0 || toRate <= 0) return null;
    return toRate / fromRate;
  } catch {
    return null;
  }
};

export const fmtDate = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${String(d.getFullYear()).slice(-2)}`;
};

export const fmtDateTime = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${fmtDate(iso)} ${hh}:${mm}`;
};

export const derivePricing = (f: PricingForm): Partial<PricingForm> => {
  const num = (k: keyof PricingForm) => parseFloat(f[k]) || 0;
  const int = (k: keyof PricingForm) => parseInt(f[k], 10) || 0;

  const unit = num('supplier_price_unit');
  const uic = int('units_in_case');
  const wt = num('unit_weight');
  const cifcl = int('cases_in_fcl');
  const fob = num('fob');
  const cif = num('cif');
  const dap = num('dap');
  const ddp = num('ddp');
  const tarPct = num('us_tariff_pct');
  const kfgPct = num('kfg_commission_pct');
  const sameCurrency = isSameCurrencyPair(f.currency_pair);
  const ex = sameCurrency ? 1 : num('ex_rate');
  const supCostRate = num('supervision_cost_rate');
  const supFeesRate = num('supervision_fees_rate');

  const spCase = unit > 0 && uic > 0 ? unit * uic : null;
  const spFcl = spCase != null && cifcl > 0 ? spCase * cifcl : null;
  const sp1kg = unit > 0 && wt > 0 ? unit / wt : null;

  const convertedUnit = ex > 0 && unit > 0 ? unit / ex : null;
  const convertedCase = ex > 0 && spCase != null ? spCase / ex : null;
  const pfUsd = convertedCase != null && cifcl > 0 ? convertedCase * cifcl : null;

  const supCostVal = cifcl > 0 && supCostRate > 0 ? supCostRate * cifcl : null;
  const supFeesVal = cifcl > 0 && supFeesRate > 0 ? supFeesRate * cifcl : null;
  const sup = (supCostVal ?? 0) + (supFeesVal ?? 0);

  const incoSum = fob + cif + dap + ddp;
  const st1 = incoSum > 0 || pfUsd != null || sup > 0 ? incoSum + (pfUsd ?? 0) + sup : null;

  const tarVal = pfUsd != null ? (tarPct / 100) * pfUsd : null;
  const kfgVal = st1 != null ? (kfgPct / 100) * st1 : null;
  const tar = tarVal ?? 0;
  const kfg = kfgVal ?? 0;

  const st2 = st1 != null ? st1 + tar : null;
  const imp = st1 != null && st1 > 0 ? incoSum / st1 : null;
  const kfgTot = st1 != null ? kfg + st1 : null;
  const tot = st2 != null ? st2 + kfg : null;
  const cCase = st2 != null && cifcl > 0 ? st2 / cifcl : null;
  const cUnit = cCase != null && uic > 0 ? cCase / uic : null;
  const pCase = tot != null && cifcl > 0 ? tot / cifcl : null;
  const pUnit = pCase != null && uic > 0 ? pCase / uic : null;
  const sapUnit = num('sap_price_unit');
  const sapCase = sapUnit > 0 && uic > 0 ? sapUnit * uic : null;

  const wtEff = f.weight_unit === 'LB' ? wt * LB_PER_KG : wt;
  const c1kg = cUnit != null && wtEff > 0 ? cUnit / wtEff : null;
  const p1kg = pUnit != null && wtEff > 0 ? pUnit / wtEff : null;
  const sap1kg = sapUnit > 0 && wtEff > 0 ? sapUnit / wtEff : null;

  const s = (v: number | null) => (v != null ? v.toFixed(2) : '');

  return {
    supplier_price_case: s(spCase),
    supplier_price_fcl: s(spFcl),
    supplier_price_1kg: s(sp1kg),
    price_unit_usd: sameCurrency ? '' : s(convertedUnit),
    price_case_usd: sameCurrency ? '' : s(convertedCase),
    price_fcl_usd: s(pfUsd),
    sub_total_1: s(st1),
    sub_total_2: s(st2),
    supervision_cost: s(supCostVal),
    supervision_fees: s(supFeesVal),
    us_tariff: s(tarVal),
    kfg_commission: s(kfgVal),
    import_factor: imp != null ? (imp * 100).toFixed(2) : '',
    kfg_commission_total: s(kfgTot),
    total: s(tot),
    cost_case: s(cCase),
    cost_unit: s(cUnit),
    price_case: s(pCase),
    price_unit: s(pUnit),
    sap_price_case: s(sapCase),
    cost_1kg: s(c1kg),
    price_1kg: s(p1kg),
    sap_price_1kg: s(sap1kg),
  };
};

export const pricingLabel = (pricing: Pricing): string =>
  pricing.kfg_sku || pricing.description || pricing.id;

export const byLabel = (a: { label: string }, b: { label: string }): number =>
  a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true });

export const byRouteNumber = (a: Route, b: Route): number =>
  (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0) || a.id.localeCompare(b.id);

export const routeLabel = (route: Route): string => {
  const leg = route.origin && route.destination
    ? `${route.origin} → ${route.destination}`
    : route.origin_port ?? '';
  return [`#${route.id}`, route.reference, leg].filter(Boolean).join(' · ');
};

export const bulkTargetRows = (field: BulkField | null, rows: Pricing[]): Pricing[] =>
  field === 'us_tariff_pct' ? rows.filter((row) => row.us_tariff_applies) : rows;

export interface HistoryFieldChange extends PricingFieldChange {
  key: string;
  label: string;
}

export const historyFieldLabel = (key: string): string =>
  HISTORY_FIELD_LABELS[key]
  ?? key.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

export const historyValue = (key: string, value: string | number | null): string => {
  if (value == null || value === '') return '—';
  if (TEXT_KEYS.includes(key) || INTEGER_KEYS.includes(key)) return String(value);
  return formatNumber(RATE_KEYS.includes(key) ? to4(value) : to2(value));
};

export const splitHistoryChanges = (
  entry: PricingHistoryEntry,
): { edited: HistoryFieldChange[]; recalculated: HistoryFieldChange[] } => {
  const all = Object.entries(entry.changes).map(([key, change]) => ({
    key, label: historyFieldLabel(key), ...change,
  }));
  return {
    edited: all.filter((change) => HISTORY_INPUT_KEYS.includes(change.key)),
    recalculated: all.filter((change) => !HISTORY_INPUT_KEYS.includes(change.key)),
  };
};
