import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

export default api;

// Shared profile fields — customers and suppliers have the identical field set.
export interface PartyProfile {
  short_name: string | null;
  phone: string | null;
  incoterms: string | null;
  payment_terms: string | null;
  address: string | null;
  city: string | null;
  zip_code: string | null;
  country: string | null;
}

export interface Customer extends PartyProfile {
  id: string;
  name: string;
  currency: string | null; // USD / EUR / ILS — drives the pricing form
  us_tariff_applies: boolean;
  created_at: string;
}

export interface Supplier extends PartyProfile {
  id: string;
  name: string;
  currency: string | null; // USD / EUR / ILS — the currency its prices are quoted in
  requires_supervision: boolean;
  created_at: string;
}

export type PartyPricingFlag = 'us_tariff_applies' | 'requires_supervision';

export interface PartyPayload extends PartyProfile, Partial<Record<PartyPricingFlag, boolean>> {
  name: string;
  currency: string | null;
}

export type N = string | null; // numeric fields come back as strings from pg

export interface Item {
  // Identity
  id: string;
  name: string;
  supplier_id: string;
  supplier_name?: string;
  supplier_short_name?: string | null;
  supplier_currency?: string | null;
  size: string | null;
  created_at: string;
  updated_at: string | null;

  // Terms
  supplier_incoterms: string | null;
  customer_incoterms: string | null;

  // Logistics
  logistics: N;
  container_type: string | null;

  // Incoterm prices
  fob: N;
  cif: N;
  dap: N;
  ddp: N;

  // Volume / weight
  cases_in_fcl: number | null;
  units_in_case: number | null;
  unit_weight: N;
  cases_per_pallet: number | null;
  cases_in_fcl_palletized: number | null;
  pallets_per_fcl: number | null;

  // Supplier pricing
  supplier_price_unit: N;
  supplier_price_case: N;
  supplier_price_fcl: N;
  supplier_price_1kg: N;

  // Cost build-up
  sub_total_1: N;
  us_tariff: N;
  sub_total_2: N;
  import_factor: N;
  kfg_commission: N;
  total: N;
  kfg_commission_total: N;
  usd_nis: N;

  // Final cost & price
  cost_unit: N;
  cost_case: N;
  price_unit: N;
  price_case: N;
  sap_price_unit: N;
  sap_price_case: N;
}

// New-item form fields (id is auto-generated server-side)
export interface NewItem {
  name: string;
  supplier_id: string;
  size: string | null;
  unit_weight: number | null;
  units_in_case: number | null;
  cases_per_pallet: number | null;
  cases_in_fcl: number | null;
  cases_in_fcl_palletized: number | null;
}

// Customers
export const getCustomers = async () => (await api.get<Customer[]>('/customers')).data;
export const getCustomer = async (id: string) => (await api.get<Customer>(`/customers/${id}`)).data;
export const createCustomer = async (data: { id: string } & PartyPayload) =>
  (await api.post<Customer>('/customers', data)).data;
export const updateCustomer = async (id: string, data: PartyPayload) =>
  (await api.put<Customer>(`/customers/${id}`, data)).data;
export const deleteCustomer = async (id: string) => api.delete(`/customers/${id}`);

// Suppliers
export const getSuppliers = async () => (await api.get<Supplier[]>('/suppliers')).data;
export const getSupplier = async (id: string) => (await api.get<Supplier>(`/suppliers/${id}`)).data;
export const createSupplier = async (data: { id: string } & PartyPayload) =>
  (await api.post<Supplier>('/suppliers', data)).data;
export const updateSupplier = async (id: string, data: PartyPayload) =>
  (await api.put<Supplier>(`/suppliers/${id}`, data)).data;
export const deleteSupplier = async (id: string) => api.delete(`/suppliers/${id}`);

// DBM item catalog fields (pricing lives in the Pricing module)
export interface ItemUpdate {
  name: string;
  supplier_id: string;
  size: string | null;
  unit_weight: number | null;
  units_in_case: number | null;
  cases_per_pallet: number | null;
  cases_in_fcl: number | null;
  cases_in_fcl_palletized: number | null;
}

// Items
export const getItems = async (supplierId?: string) =>
  (await api.get<Item[]>('/items', { params: supplierId ? { supplier_id: supplierId } : undefined })).data;
export const getItem = async (id: string) => (await api.get<Item>(`/items/${id}`)).data;
export const createItem = async (data: NewItem) => (await api.post<Item>('/items', data)).data;
export const updateItem = async (id: string, data: ItemUpdate) =>
  (await api.put<Item>(`/items/${id}`, data)).data;
export const deleteItem = async (id: string) => api.delete(`/items/${id}`);

// Pricing — a customer × item cost/price record (numeric cols are strings, like Item).
export interface Pricing {
  id: string;
  customer_id: string;
  item_id: string;
  kfg_sku: string | null;
  brand: string | null;
  status: string | null;

  // joined (read-only)
  customer_name?: string;
  customer_short_name?: string | null;
  us_tariff_applies?: boolean;
  supplier_name?: string;
  supplier_short_name?: string | null;
  requires_supervision?: boolean;
  description?: string;
  size?: string | null;

  currency: string | null;
  pack_size: string | null;
  currency_pair: string | null;
  ex_rate: N;

  unit_weight: N;
  units_in_case: number | null;
  cases_in_fcl: number | null;
  cases_per_pallet: number | null;
  pallets_per_fcl: number | null;
  pallets: number | null;
  route: string | null;
  container_type: string | null;
  incoterms_supplier: string | null;
  incoterms_customer: string | null;

  fob: N; cif: N; dap: N; ddp: N;

  supplier_price_unit: N;
  supplier_price_case: N;
  supplier_price_fcl: N;
  supplier_price_1kg: N;
  price_unit_ils: N;
  price_unit_usd: N;
  price_case_ils: N;
  price_case_usd: N;
  price_fcl_usd: N;

  sub_total_1: N;
  sub_total_2: N;
  us_tariff: N;
  us_tariff_pct: N;
  import_factor: N;
  kfg_commission: N;
  kfg_commission_pct: N;
  kfg_commission_total: N;
  total: N;
  usd_nis: N;
  supervision_cost: N;
  supervision_fees: N;
  supervision_cost_rate: N;
  supervision_fees_rate: N;

  cost_unit: N; cost_case: N; cost_1kg: N;
  price_unit: N; price_case: N; price_1kg: N;
  sap_price_unit: N; sap_price_case: N; sap_price_1kg: N;
  weight_unit: string | null;

  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

// customer_id + item_id are required; other fields are form strings.
export type PricingInput = { customer_id: string; item_id: string } & Record<
  string,
  string | number | null | undefined
>;

export const getPricings = async () => (await api.get<Pricing[]>('/pricing')).data;
export const getPricing = async (id: string) => (await api.get<Pricing>(`/pricing/${id}`)).data;
export const createPricing = async (data: PricingInput) =>
  (await api.post<Pricing>('/pricing', data)).data;
export const updatePricing = async (id: string, data: PricingInput) =>
  (await api.put<Pricing>(`/pricing/${id}`, data)).data;
export const archivePricings = async (ids: string[], updatedBy: string) =>
  (await api.patch<{ archived: number; notFound: number }>('/pricing/archive', { ids, updated_by: updatedBy })).data;

export interface PricingFieldChange {
  from: string | number | null;
  to: string | number | null;
}

export interface PricingHistoryEntry {
  id: number;
  changed_by: string | null;
  changed_at: string;
  changes: Record<string, PricingFieldChange>;
}

export const getPricingHistory = async (id: string) =>
  (await api.get<PricingHistoryEntry[]>(`/pricing/${id}/history`)).data;

export interface Route {
  id: string;
  reference: string | null;
  agent: string | null;
  shipping_line: string | null;
  origin: string | null;
  destination: string | null;
  origin_port: string | null;
  destination_port: string | null;
  container_type: string | null;
  tt: string | null;
  validity: string | null;

  usd_rate: N;
  eur_rate: N;

  fob_currency: string | null; fob_ils: N; fob_usd: N; fob_eur: N;
  cif_currency: string | null; cif_ils: N; cif_usd: N; cif_eur: N;
  dap_currency: string | null; dap_ils: N; dap_usd: N; dap_eur: N;
  ddp_currency: string | null; ddp_ils: N; ddp_usd: N; ddp_eur: N;

  total_currency: string | null; total_cost: N;

  file_name: string | null;
  file_size: number | null;
  file_uploaded_at: string | null;

  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export type RouteInput = Record<string, string | number | null | undefined>;

export const getRoutes = async () => (await api.get<Route[]>('/routes')).data;
export const getRoute = async (id: string) => (await api.get<Route>(`/routes/${id}`)).data;
export const createRoute = async (data: RouteInput) =>
  (await api.post<Route>('/routes', data)).data;
export const updateRoute = async (id: string, data: RouteInput) =>
  (await api.put<Route>(`/routes/${id}`, data)).data;
export const deleteRoute = async (id: string) => api.delete(`/routes/${id}`);

export interface RouteFile {
  file_name: string;
  file_size: number;
  file_uploaded_at: string;
}

export const uploadRouteFile = async (id: string, file: File) =>
  (await api.post<RouteFile>(`/routes/${id}/file`, file, {
    headers: { 'Content-Type': 'application/octet-stream' },
    params: { name: file.name, type: file.type || 'application/octet-stream' },
  })).data;

export const downloadRouteFile = async (id: string) =>
  (await api.get(`/routes/${id}/file`, { responseType: 'blob' })).data as Blob;

export const deleteRouteFile = async (id: string) => api.delete(`/routes/${id}/file`);

export interface RouteExpiryStatus {
  lastSentAt: string | null;
  sentStages: Record<string, string[]>;
}

export const getRouteExpiryStatus = async () =>
  (await api.get<RouteExpiryStatus>('/routes/expiry-notifications')).data;

export interface ShipmentDocumentRow {
  number: string;
  date: string;
  amount: string;
  file: string;
}

export interface WeeklyShipment {
  id: string;
  con: string | null;
  customer: string | null;
  supplier: string | null;
  description: string | null;
  pup: string | null;
  pol: string | null;
  pod: string | null;
  vessel: string | null;
  voyage: string | null;
  etd: string | null;
  eta: string | null;
  booked: boolean;

  route: string | null;
  status: string | null;
  format_id: number | null;

  customer_incoterms: string | null;
  supplier_incoterms: string | null;
  suppliers: string[];

  loading_place: string | null;
  loading_date: string | null;
  trucking_company: string | null;

  container_number: string | null;
  shipping_line: string | null;
  seal_number: string | null;
  mbl_number: string | null;
  temp_logger: string | null;
  booking: string | null;
  temperature: string | null;
  tfc_reference: string | null;
  export_release: string | null;
  schedule_id: string | null;

  purchase_orders: ShipmentDocumentRow[];
  invoices: ShipmentDocumentRow[];
  packing_lists: ShipmentDocumentRow[];
  isf: string | null;
  bl: string | null;
  export_entry: string | null;
  trucking_invoice: string | null;
  sea_freight_invoice: string | null;

  fob_charge: string | null;
  cif_charge: string | null;
  bl_manifest: boolean;
  bl_credit: N;
  additional_ees: N;
  reserve: string | null;
  drop_container: N;
  warehouse_208: N;
  trucking_charge: N;
  extras: string | null;

  customer_payment_terms: string | null;
  export_customs_release: boolean;
  kfg_po_number: string | null;
  storage: boolean;
  pickup_date: string | null;
  freight_payment: string | null;
  container_value: N;
  container_value_currency: string | null;
  bl_fee: N;
  bl_fee_currency: string | null;
  warehouse_currency: string | null;
  trucking_currency: string | null;
  extras_currency: string | null;

  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export type WeeklyShipmentInput = Record<
  string,
  string | number | boolean | ShipmentDocumentRow[] | string[] | null | undefined
>;

export const getWeeklyShipments = async () =>
  (await api.get<WeeklyShipment[]>('/weekly-shipments')).data;
export const getWeeklyShipment = async (id: string) =>
  (await api.get<WeeklyShipment>(`/weekly-shipments/${id}`)).data;
export const createWeeklyShipment = async (data: WeeklyShipmentInput) =>
  (await api.post<WeeklyShipment>('/weekly-shipments', data)).data;
export const updateWeeklyShipment = async (id: string, data: WeeklyShipmentInput) =>
  (await api.put<WeeklyShipment>(`/weekly-shipments/${id}`, data)).data;
export const deleteWeeklyShipment = async (id: string) => api.delete(`/weekly-shipments/${id}`);

export interface ShipmentFile {
  id: number;
  shipment_id: string;
  document_type: string;
  file_name: string;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
}

export const getShipmentFiles = async (shipmentId: string) =>
  (await api.get<ShipmentFile[]>(`/weekly-shipments/${shipmentId}/files`)).data;

export const uploadShipmentFile = async (shipmentId: string, documentType: string, file: File) =>
  (await api.post<ShipmentFile>(`/weekly-shipments/${shipmentId}/files`, file, {
    headers: { 'Content-Type': 'application/octet-stream' },
    params: { document: documentType, name: file.name, type: file.type || 'application/octet-stream' },
  })).data;

export const downloadShipmentFile = async (shipmentId: string, fileId: number) =>
  (await api.get(`/weekly-shipments/${shipmentId}/files/${fileId}`, { responseType: 'blob' })).data as Blob;

export const deleteShipmentFile = async (shipmentId: string, fileId: number) =>
  api.delete(`/weekly-shipments/${shipmentId}/files/${fileId}`);

export interface ShipmentFormat {
  id: number;
  name: string;
  fields: string[];
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface ShipmentFormatPayload {
  name: string;
  fields: string[];
  updated_by?: string;
}

export const getShipmentFormats = async () =>
  (await api.get<ShipmentFormat[]>('/shipment-formats')).data;
export const createShipmentFormat = async (data: ShipmentFormatPayload) =>
  (await api.post<ShipmentFormat>('/shipment-formats', data)).data;
export const updateShipmentFormat = async (id: number, data: ShipmentFormatPayload) =>
  (await api.put<ShipmentFormat>(`/shipment-formats/${id}`, data)).data;
export const deleteShipmentFormat = async (id: number) => api.delete(`/shipment-formats/${id}`);

export interface Schedule {
  id: string;
  vessel: string | null;
  voyage: string | null;
  shipping_line: string | null;
  pol: string | null;
  pod: string | null;
  pup: string | null;
  etd: string | null;
  eta: string | null;
  tt: string | null;
  ddl_con: string | null;
  ddl_docs: string | null;
  ddl_port: string | null;

  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export type ScheduleInput = Record<string, string | number | null | undefined>;

export const getSchedules = async () => (await api.get<Schedule[]>('/schedules')).data;
export const getSchedule = async (id: string) => (await api.get<Schedule>(`/schedules/${id}`)).data;
export const createSchedule = async (data: ScheduleInput) =>
  (await api.post<Schedule>('/schedules', data)).data;
export const updateSchedule = async (id: string, data: ScheduleInput) =>
  (await api.put<Schedule>(`/schedules/${id}`, data)).data;
export const deleteSchedule = async (id: string) => api.delete(`/schedules/${id}`);

export interface TempLogger {
  id: number;
  logger_id: string;
  expiration_date: string | null;
  issued_to: string | null;

  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

export type TempLoggerInput = Record<string, string | null | undefined>;

export const getTempLoggers = async () => (await api.get<TempLogger[]>('/temp-loggers')).data;
export const getTempLogger = async (id: string) => (await api.get<TempLogger>(`/temp-loggers/${id}`)).data;
export const createTempLogger = async (data: TempLoggerInput) =>
  (await api.post<TempLogger>('/temp-loggers', data)).data;
export const updateTempLogger = async (id: string, data: TempLoggerInput) =>
  (await api.put<TempLogger>(`/temp-loggers/${id}`, data)).data;
export const deleteTempLogger = async (id: number) => api.delete(`/temp-loggers/${id}`);

export interface FxRates {
  USD: number | null;
  EUR: number | null;
}

export const getFxRates = async () => (await api.get<FxRates>('/fx')).data;

export type LookupCategory =
  | 'incoterms'
  | 'currency_pair'
  | 'country'
  | 'container'
  | 'shipping_line'
  | 'sea_port'
  | 'payment_terms'
  | 'brand'
  | 'hs_code'
  | 'loading_location'
  | 'trucking_company';

export interface LookupOption {
  id: number;
  category: LookupCategory;
  value: string;
  pallets: number | null;
  sort_order: number;
  active: boolean;
  created_at: string;
}

export type LookupGroups = Record<LookupCategory, LookupOption[]>;

export const getLookups = async () => (await api.get<LookupGroups>('/lookups')).data;
export const getLookupsByCategory = async (category: LookupCategory) =>
  (await api.get<LookupOption[]>('/lookups', { params: { category } })).data;
export const createLookup = async (category: LookupCategory, value: string, pallets?: number | null) =>
  (await api.post<LookupOption>('/lookups', { category, value, pallets })).data;
export const updateLookup = async (id: number, data: { value?: string; active?: boolean; pallets?: number | null }) =>
  (await api.patch<LookupOption>(`/lookups/${id}`, data)).data;
export const reorderLookups = async (category: LookupCategory, ids: number[]) =>
  api.put('/lookups/reorder', { category, ids });
export const deleteLookup = async (id: number) => api.delete(`/lookups/${id}`);

// Users and access control
export type AppModule = 'dbm' | 'pricing' | 'logistics' | 'reports';
export type UserRole = 'admin' | 'manager' | 'user' | 'customer';

export interface AppUser {
  id: number;
  username: string;
  email: string | null;
  role: UserRole;
  permissions: AppModule[];
  created_at: string;
}

export interface UserPayload {
  username: string;
  email: string | null;
  password?: string;
  role: UserRole;
  permissions: AppModule[];
}

export const getUsers = async () => (await api.get<AppUser[]>('/users')).data;
export const createUser = async (data: UserPayload) =>
  (await api.post<AppUser>('/users', data)).data;
export const updateUser = async (id: number, data: UserPayload) =>
  (await api.put<AppUser>(`/users/${id}`, data)).data;
export const deleteUser = async (id: number) => api.delete(`/users/${id}`);

// Auth
export interface AuthSession {
  token: string;
  username: string;
  role: UserRole;
  permissions: AppModule[];
}

export const login = async (username: string, password: string) =>
  (await api.post<AuthSession>('/auth/login', { username, password })).data;

// App version
export interface AppVersion {
  version: string;
  autoRefresh: boolean;
}

export const getAppVersion = async () => (await api.get<AppVersion>('/version')).data;
