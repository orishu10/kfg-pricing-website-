export const ARCHIVE_STATUS = 'Archive';

export const PRICING_STATUS = ['Draft', 'Active', ARCHIVE_STATUS];
export const WEIGHT_UNIT_OPTIONS = ['KG', 'LB'];

export const ILS_SYMBOL = '₪';

export const DEFAULT_SUPPLIER_CURRENCY = 'ILS';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  ILS: ILS_SYMBOL,
};

export const ROUTE_CURRENCY_SUFFIX: Record<string, string> = {
  USD: 'usd',
  EUR: 'eur',
  ILS: 'ils',
};

export const PRICING_KEYS = [
  'customer_id', 'item_id', 'kfg_sku', 'brand', 'status',
  'currency', 'pack_size', 'currency_pair', 'ex_rate', 'ex_current',
  'unit_weight', 'units_in_case', 'cases_in_fcl', 'supplier_name', 'description',
  'cases_per_pallet', 'pallets_per_fcl', 'pallets', 'route', 'container_type',
  'incoterms_supplier', 'incoterms_customer',
  'fob', 'cif', 'dap', 'ddp',
  'supplier_price_unit', 'supplier_price_case', 'supplier_price_fcl', 'supplier_price_1kg',
  'price_unit_ils', 'price_unit_usd', 'price_case_ils', 'price_case_usd', 'price_fcl_usd',
  'sub_total_1', 'sub_total_2', 'us_tariff', 'us_tariff_pct', 'import_factor',
  'kfg_commission', 'kfg_commission_pct', 'kfg_commission_total', 'total', 'usd_nis',
  'supervision_cost', 'supervision_fees', 'supervision_cost_rate', 'supervision_fees_rate',
  'cost_unit', 'cost_case', 'cost_1kg',
  'price_unit', 'price_case', 'price_1kg',
  'sap_price_unit', 'sap_price_case', 'sap_price_1kg',
  'weight_unit',
] as const;

export type PricingForm = Record<(typeof PRICING_KEYS)[number], string>;

export const EMPTY_PRICING: PricingForm = Object.fromEntries(
  PRICING_KEYS.map((k) => [k, '']),
) as PricingForm;

export const TEXT_KEYS: readonly string[] = [
  'customer_id', 'item_id', 'kfg_sku', 'brand', 'status',
  'currency', 'pack_size', 'currency_pair', 'route', 'container_type',
  'incoterms_supplier', 'incoterms_customer',
  'supplier_name', 'description', 'weight_unit',
];

export const TARIFF_RESET: Partial<PricingForm> = { us_tariff_pct: '' };

export const SUPERVISION_RESET: Partial<PricingForm> = { supervision_cost_rate: '', supervision_fees_rate: '' };

export const NUMERIC_KEYS: readonly string[] = PRICING_KEYS.filter((k) => !TEXT_KEYS.includes(k));

export const PRICING_STATUS_STYLES: Record<string, { bgcolor: string; color: string }> = {
  Draft: { bgcolor: '#fdf1d6', color: '#8a5a00' },
  Active: { bgcolor: '#e6efe1', color: '#2e7d32' },
  Archive: { bgcolor: '#e6e6e6', color: '#494445' },
};

export type BulkField = 'ex_rate' | 'us_tariff_pct';

export const BULK_FIELD_META: Record<BulkField, { title: string; button: string; unit?: string }> = {
  ex_rate: { title: 'Update Ex Rate', button: 'Update Ex Rate' },
  us_tariff_pct: { title: 'Update US Tariff %', button: 'Update Tariff %', unit: '%' },
};

export const BULK_PREVIEW_LIMIT = 8;

export const HISTORY_INPUT_KEYS: readonly string[] = [
  'status', 'brand', 'kfg_sku', 'item_id', 'customer_id', 'route', 'currency_pair', 'ex_rate',
  'supplier_price_unit', 'us_tariff_pct', 'kfg_commission_pct',
  'supervision_cost_rate', 'supervision_fees_rate', 'sap_price_unit', 'weight_unit',
];

export const HISTORY_FIELD_LABELS: Record<string, string> = {
  status: 'Status',
  brand: 'Brand',
  kfg_sku: 'KFG SKU',
  item_id: 'Item',
  customer_id: 'Customer',
  route: 'Route',
  currency_pair: 'Currency Pair',
  ex_rate: 'Ex Rate',
  supplier_price_unit: 'Supplier Price - Unit',
  supplier_price_case: 'Supplier Price - Case',
  us_tariff_pct: 'US Tariff %',
  us_tariff: 'US Tariff',
  kfg_commission_pct: 'KFG Commission %',
  kfg_commission: 'KFG Commission',
  supervision_cost_rate: 'Supervision Cost / Case',
  supervision_fees_rate: 'Supervision Fees / Case',
  sap_price_unit: 'SAP Price - Unit',
  sap_price_case: 'SAP Price - Case',
  weight_unit: 'Weight Unit',
  incoterms_supplier: 'Incoterms - Supplier',
  incoterms_customer: 'Incoterms - Customer',
  sub_total_1: 'Subtotal 1',
  sub_total_2: 'Subtotal 2',
  total: 'Total',
  cost_unit: 'Cost - Unit',
  cost_case: 'Cost - Case',
  price_unit: 'Price - Unit',
  price_case: 'Price - Case',
  fob: 'FOB',
  cif: 'CIF',
  dap: 'DAP',
  ddp: 'DDP',
};

export const HISTORY_DRAWER_WIDTH = 420;
