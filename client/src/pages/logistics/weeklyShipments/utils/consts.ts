import type { LookupCategory, ShipmentDocumentRow, ShipmentFile } from '../../../../api';

export const SHIPMENT_FIELD_KEYS = [
  'route', 'status',
  'customer', 'customer_incoterms', 'description', 'supplier_incoterms',
  'loading_place', 'loading_date', 'trucking_company', 'pup', 'pol', 'pod',
  'con', 'container_number', 'shipping_line', 'seal_number', 'etd', 'mbl_number',
  'eta', 'temp_logger', 'booking', 'temperature', 'tfc_reference', 'export_release',
  'schedule_id', 'vessel', 'voyage', 'booked',
  'isf', 'bl', 'export_entry', 'trucking_invoice', 'sea_freight_invoice',
  'fob_charge', 'cif_charge', 'bl_manifest', 'bl_credit', 'additional_ees',
  'reserve', 'drop_container', 'warehouse_208', 'trucking_charge', 'extras',
  'customer_payment_terms', 'export_customs_release', 'kfg_po_number', 'storage', 'pickup_date',
  'freight_payment', 'container_value', 'container_value_currency', 'bl_fee', 'bl_fee_currency',
  'warehouse_currency', 'trucking_currency', 'extras_currency',
] as const;

export type ShipmentFieldKey = (typeof SHIPMENT_FIELD_KEYS)[number];

export const SHIPMENT_ROW_KEYS = ['purchase_orders', 'invoices', 'packing_lists'] as const;

export type ShipmentRowKey = (typeof SHIPMENT_ROW_KEYS)[number];

export const SHIPMENT_DOCUMENT_KEYS = [
  'inv_file', 'inv_customs_file', 'pl_file', 'draft_bl_file', 'final_bl_file', 'export_entry_file',
  'tfc_inv_files', 'do_file', 'mh_inv_files', 'health_certificate_file', 'euro1_file', 'coo_file',
] as const;

export type ShipmentDocumentKey = (typeof SHIPMENT_DOCUMENT_KEYS)[number];

export const MULTIPLE_FILE_DOCUMENTS: ShipmentDocumentKey[] = ['tfc_inv_files', 'mh_inv_files'];

export type ShipmentHeaderKey = 'route' | 'status';

export type ShipmentCompanionKey =
  | 'pickup_date' | 'container_value_currency' | 'bl_fee_currency'
  | 'warehouse_currency' | 'trucking_currency' | 'extras_currency';

export type ShipmentSelectableKey =
  | Exclude<ShipmentFieldKey, ShipmentHeaderKey | ShipmentCompanionKey>
  | ShipmentRowKey
  | ShipmentDocumentKey
  | 'suppliers';

export type ShipmentForm = Record<ShipmentFieldKey, string> &
  Record<ShipmentRowKey, ShipmentDocumentRow[]> & { suppliers: string[] };

export type ShipmentControl =
  | 'text' | 'date' | 'checkbox' | 'lookup' | 'money' | 'containerNumber' | 'tempLogger'
  | 'storage' | 'freightPayment' | 'upload'
  | 'customer' | 'supplierList' | 'schedule' | 'payer' | 'documentRows';

export type ShipmentFieldCondition = 'reeferContainer';

export interface ShipmentDocumentColumn {
  key: keyof ShipmentDocumentRow;
  label: string;
  type?: string;
}

export interface ShipmentFieldSpec {
  key: ShipmentSelectableKey;
  label: string;
  control: ShipmentControl;
  lookup?: LookupCategory;
  unit?: string;
  currencyKey?: ShipmentFieldKey;
  showWhen?: ShipmentFieldCondition;
  fullWidth?: boolean;
  newRow?: boolean;
  addLabel?: string;
  columns?: ShipmentDocumentColumn[];
}

export interface ShipmentSectionSpec {
  key: string;
  label: string;
  fields: ShipmentFieldSpec[];
}

export const SHIPMENT_SECTIONS: ShipmentSectionSpec[] = [
  {
    key: 'details',
    label: 'Shipping Details',
    fields: [
      { key: 'customer', label: 'Customer', control: 'customer' },
      { key: 'customer_incoterms', label: 'Customer Incoterms', control: 'lookup', lookup: 'incoterms' },
      { key: 'customer_payment_terms', label: 'Payment Terms', control: 'lookup', lookup: 'payment_terms' },
      { key: 'suppliers', label: 'Suppliers', control: 'supplierList', newRow: true },
      { key: 'supplier_incoterms', label: 'Supplier Incoterms', control: 'lookup', lookup: 'incoterms' },
      { key: 'con', label: 'Container Type', control: 'lookup', lookup: 'container', newRow: true },
      { key: 'temp_logger', label: 'Temp Logger ID', control: 'tempLogger', showWhen: 'reeferContainer' },
      { key: 'temperature', label: 'Temperature', control: 'text', unit: '°C', showWhen: 'reeferContainer' },
      { key: 'description', label: 'Description (HS Code)', control: 'lookup', lookup: 'hs_code', fullWidth: true },
      { key: 'container_number', label: 'Container Number', control: 'containerNumber' },
      { key: 'seal_number', label: 'Seal Number', control: 'text' },
      { key: 'schedule_id', label: 'Schedule', control: 'schedule', fullWidth: true },
      { key: 'vessel', label: 'Vessel', control: 'text' },
      { key: 'voyage', label: 'Voyage', control: 'text' },
      { key: 'shipping_line', label: 'Shipping Line', control: 'lookup', lookup: 'shipping_line' },
      { key: 'pup', label: 'PUP', control: 'lookup', lookup: 'sea_port' },
      { key: 'pol', label: 'POL', control: 'lookup', lookup: 'sea_port' },
      { key: 'pod', label: 'POD', control: 'lookup', lookup: 'sea_port' },
      { key: 'etd', label: 'ETD', control: 'date' },
      { key: 'eta', label: 'ETA', control: 'date' },
      { key: 'loading_date', label: 'Loading Date', control: 'date' },
      { key: 'loading_place', label: 'Loading Location', control: 'lookup', lookup: 'loading_location' },
      { key: 'trucking_company', label: 'Trucking By', control: 'lookup', lookup: 'trucking_company' },
      { key: 'booking', label: 'Booking Number', control: 'text' },
      { key: 'tfc_reference', label: 'TFC Reference', control: 'text' },
      { key: 'kfg_po_number', label: 'KFG PO Number', control: 'text' },
      { key: 'mbl_number', label: 'MBL Number', control: 'text' },
      { key: 'export_release', label: 'Export Release', control: 'text' },
      { key: 'freight_payment', label: 'Prepaid / Collect', control: 'freightPayment' },
      { key: 'export_customs_release', label: 'Export Customs Release', control: 'checkbox' },
      { key: 'booked', label: 'Booked', control: 'checkbox' },
      { key: 'storage', label: 'Storage', control: 'storage', fullWidth: true },
    ],
  },
  {
    key: 'documents',
    label: 'Shipping Documents',
    fields: [
      { key: 'inv_file', label: 'INV', control: 'upload' },
      { key: 'inv_customs_file', label: 'INV for Customs', control: 'upload' },
      { key: 'pl_file', label: 'PL', control: 'upload' },
      { key: 'draft_bl_file', label: 'Draft BL', control: 'upload' },
      { key: 'final_bl_file', label: 'Final BL', control: 'upload' },
      { key: 'export_entry_file', label: 'Export Entry', control: 'upload' },
      { key: 'tfc_inv_files', label: 'TFC INV', control: 'upload' },
      { key: 'do_file', label: 'DO', control: 'upload' },
      { key: 'mh_inv_files', label: 'MH INV', control: 'upload' },
      { key: 'health_certificate_file', label: 'Health Certificate', control: 'upload' },
      { key: 'euro1_file', label: 'Euro1', control: 'upload' },
      { key: 'coo_file', label: 'COO', control: 'upload' },
      {
        key: 'purchase_orders',
        label: 'Purchase Orders',
        control: 'documentRows',
        fullWidth: true,
        addLabel: 'Add PO',
        columns: [
          { key: 'number', label: 'PO Number' },
          { key: 'date', label: 'PO Date', type: 'date' },
        ],
      },
      {
        key: 'invoices',
        label: 'Invoices',
        control: 'documentRows',
        fullWidth: true,
        addLabel: 'Add INV',
        columns: [
          { key: 'number', label: 'INV Number' },
          { key: 'date', label: 'INV Date', type: 'date' },
          { key: 'file', label: 'INV Document' },
          { key: 'amount', label: 'INV Amount' },
        ],
      },
      {
        key: 'packing_lists',
        label: 'Packing Lists',
        control: 'documentRows',
        fullWidth: true,
        addLabel: 'Add PL',
        columns: [
          { key: 'number', label: 'PL Number' },
          { key: 'file', label: 'PL Document' },
        ],
      },
      { key: 'isf', label: 'ISF', control: 'text' },
      { key: 'bl', label: 'BL', control: 'text' },
      { key: 'export_entry', label: 'Export Entry #', control: 'text' },
      { key: 'trucking_invoice', label: 'Trucking INV', control: 'text' },
      { key: 'sea_freight_invoice', label: 'Sea Freight INV', control: 'text' },
    ],
  },
  {
    key: 'costs',
    label: 'Shipping Costs',
    fields: [
      { key: 'container_value', label: 'Container Value', control: 'money', currencyKey: 'container_value_currency' },
      { key: 'bl_fee', label: 'BL Fee', control: 'money', currencyKey: 'bl_fee_currency' },
      { key: 'bl_credit', label: 'BL Credit (1/2 Containers)', control: 'text' },
      { key: 'additional_ees', label: 'Additional EE', control: 'text' },
      { key: 'reserve', label: 'Booking Reservation', control: 'text' },
      { key: 'drop_container', label: 'Drop Off Fee', control: 'text', unit: '₪' },
      { key: 'warehouse_208', label: 'Warehouse', control: 'money', currencyKey: 'warehouse_currency' },
      { key: 'trucking_charge', label: 'Trucking', control: 'money', currencyKey: 'trucking_currency' },
      { key: 'extras', label: 'Extras', control: 'money', currencyKey: 'extras_currency' },
      { key: 'fob_charge', label: 'FOB Charges', control: 'payer' },
      { key: 'cif_charge', label: 'CIF Charges', control: 'payer' },
      { key: 'bl_manifest', label: 'BL Manifest', control: 'checkbox' },
    ],
  },
];

export interface PendingShipmentFile {
  localId: string;
  documentType: ShipmentDocumentKey;
  file: File;
}

export interface ShipmentFileDraft {
  saved: ShipmentFile[];
  pending: PendingShipmentFile[];
  removedIds: number[];
}

export const EMPTY_FILE_DRAFT: ShipmentFileDraft = { saved: [], pending: [], removedIds: [] };

export const EMPTY_DOCUMENT_ROW: ShipmentDocumentRow = { number: '', date: '', amount: '', file: '' };

export const FREIGHT_PAYMENT_OPTIONS = ['Prepaid', 'Collect'];

export const DEFAULT_FREIGHT_PAYMENT = 'Prepaid';

export const SHIPMENT_CURRENCY_OPTIONS = ['ILS', 'USD', 'EUR'];

export const DEFAULT_SHIPMENT_CURRENCY = 'ILS';

export const SHIPMENT_BOOLEAN_KEYS = ['booked', 'bl_manifest', 'export_customs_release', 'storage'] as const;

export const CONTAINER_NUMBER_PATTERN = /^[A-Z]{4}\d{7}$/;

export const REEFER_CONTAINER_PATTERN = /^(REF|RF)/i;

export const CONTAINER_NUMBER_HINT = '4 letters + 7 digits, e.g. MSCU1234567';

export const EMPTY_SHIPMENT: ShipmentForm = {
  ...(Object.fromEntries(SHIPMENT_FIELD_KEYS.map((key) => [key, ''])) as Record<ShipmentFieldKey, string>),
  freight_payment: DEFAULT_FREIGHT_PAYMENT,
  container_value_currency: DEFAULT_SHIPMENT_CURRENCY,
  bl_fee_currency: DEFAULT_SHIPMENT_CURRENCY,
  warehouse_currency: DEFAULT_SHIPMENT_CURRENCY,
  trucking_currency: DEFAULT_SHIPMENT_CURRENCY,
  extras_currency: DEFAULT_SHIPMENT_CURRENCY,
  suppliers: [''],
  purchase_orders: [{ ...EMPTY_DOCUMENT_ROW }],
  invoices: [{ ...EMPTY_DOCUMENT_ROW }],
  packing_lists: [{ ...EMPTY_DOCUMENT_ROW }],
};

export const SHIPMENT_STATUS_OPTIONS = [
  'Booking', 'Loading', 'Sailed', 'Arrived', 'Delivered', 'Closed',
];

export const CHARGE_PAYER_OPTIONS = ['KFG', 'Customer', 'Supplier'];

export const SHIPMENT_DATE_KEYS = ['loading_date', 'etd', 'eta', 'pickup_date'] as const;

export const ALL_FIELDS_FORMAT_NAME = 'All fields';

export const LAST_FORMAT_STORAGE_KEY = 'kfg_last_shipment_format';

export const ALL_FIELDS_FORMAT_ID = 'all';

export const SHIPMENT_STATUS_STYLES: Record<string, { bgcolor: string; color: string }> = {
  Booking: { bgcolor: '#f6efc0', color: '#5a4700' },
  Loading: { bgcolor: '#dcecf4', color: '#0b5c8a' },
  Sailed: { bgcolor: '#e9e4f2', color: '#4a3d78' },
  Arrived: { bgcolor: '#e6efe1', color: '#2e7d32' },
  Delivered: { bgcolor: '#e6efe1', color: '#2e7d32' },
  Closed: { bgcolor: '#e6e6e6', color: '#494445' },
};

export const SCHEDULE_DRIVEN_KEYS: ShipmentFieldKey[] = ['vessel', 'voyage'];
