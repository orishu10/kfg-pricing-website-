import {
  CONTAINER_NUMBER_PATTERN, DEFAULT_FREIGHT_PAYMENT, EMPTY_DOCUMENT_ROW, EMPTY_SHIPMENT, MULTIPLE_FILE_DOCUMENTS,
  REEFER_CONTAINER_PATTERN, SHIPMENT_BOOLEAN_KEYS, SHIPMENT_DATE_KEYS, SHIPMENT_DOCUMENT_KEYS,
  SHIPMENT_FIELD_KEYS, SHIPMENT_SECTIONS,
  type ShipmentDocumentKey, type ShipmentFieldKey, type ShipmentFieldSpec, type ShipmentFileDraft,
  type ShipmentForm, type ShipmentRowKey, type ShipmentSectionSpec, type ShipmentSelectableKey,
} from './consts';
import { formatDate } from '../../../../utils/time';
import { daysUntil } from '../../routes/utils/helpers';
import { isoWeek } from '../../utils/week';
import type {
  Schedule, ShipmentDocumentRow, ShipmentFormat, TempLogger, WeeklyShipment, WeeklyShipmentInput,
} from '../../../../api';

const toDocumentRows = (value: unknown): ShipmentDocumentRow[] => {
  const rows = Array.isArray(value) ? (value as Partial<ShipmentDocumentRow>[]) : [];
  const filled = rows.map((row) => ({ ...EMPTY_DOCUMENT_ROW, ...row }));
  return filled.length > 0 ? filled : [{ ...EMPTY_DOCUMENT_ROW }];
};

const isEmptyRow = (row: ShipmentDocumentRow) =>
  !row.number.trim() && !row.date.trim() && !row.amount.trim() && !row.file.trim();

export const shipmentToForm = (shipment: WeeklyShipment): ShipmentForm => {
  const form = { ...EMPTY_SHIPMENT };
  SHIPMENT_FIELD_KEYS.forEach((key) => {
    const value = (shipment as unknown as Record<string, unknown>)[key];
    form[key] = value == null ? '' : String(value);
  });
  SHIPMENT_DATE_KEYS.forEach((key) => {
    form[key] = form[key] ? form[key].slice(0, 10) : '';
  });
  SHIPMENT_BOOLEAN_KEYS.forEach((key) => {
    form[key] = shipment[key] ? 'true' : '';
  });
  (['container_value_currency', 'bl_fee_currency', 'warehouse_currency', 'trucking_currency', 'extras_currency'] as const)
    .forEach((key) => {
      form[key] = form[key] || EMPTY_SHIPMENT[key];
    });
  form.freight_payment = form.freight_payment || DEFAULT_FREIGHT_PAYMENT;
  form.suppliers = shipment.suppliers?.length ? [...shipment.suppliers] : [''];
  form.purchase_orders = toDocumentRows(shipment.purchase_orders);
  form.invoices = toDocumentRows(shipment.invoices);
  form.packing_lists = toDocumentRows(shipment.packing_lists);
  return form;
};

export const formToInput = (form: ShipmentForm, formatId: number | null): WeeklyShipmentInput => {
  const fields = Object.fromEntries(
    SHIPMENT_FIELD_KEYS.map((key) => [key, form[key]]),
  ) as Record<ShipmentFieldKey, string>;

  return {
    ...fields,
    ...Object.fromEntries(SHIPMENT_BOOLEAN_KEYS.map((key) => [key, form[key] === 'true'])),
    container_number: normalizeContainerNumber(form.container_number),
    pickup_date: form.storage === 'true' ? form.pickup_date : '',
    format_id: formatId,
    suppliers: form.suppliers.map((supplier) => supplier.trim()).filter(Boolean),
    purchase_orders: form.purchase_orders.filter((row) => !isEmptyRow(row)),
    invoices: form.invoices.filter((row) => !isEmptyRow(row)),
    packing_lists: form.packing_lists.filter((row) => !isEmptyRow(row)),
  };
};

export const normalizeContainerNumber = (value: string) => value.replace(/\s+/g, '').toUpperCase();

export const isValidContainerNumber = (value: string) => {
  const normalized = normalizeContainerNumber(value);
  return normalized === '' || CONTAINER_NUMBER_PATTERN.test(normalized);
};

export const isReeferContainer = (containerType: string) => REEFER_CONTAINER_PATTERN.test(containerType.trim());

export const isFieldShown = (spec: ShipmentFieldSpec, form: ShipmentForm) =>
  spec.showWhen !== 'reeferContainer' || isReeferContainer(form.con);

export const activeLoggerIds = (loggers: TempLogger[]) =>
  loggers
    .filter((logger) => {
      const days = daysUntil(logger.expiration_date);
      return days == null || days >= 0;
    })
    .map((logger) => logger.logger_id);

export const isDocumentKey = (key: string): key is ShipmentDocumentKey =>
  (SHIPMENT_DOCUMENT_KEYS as readonly string[]).includes(key);

export const allowsMultipleFiles = (key: ShipmentDocumentKey) => MULTIPLE_FILE_DOCUMENTS.includes(key);

export interface DocumentFileEntry {
  key: string;
  name: string;
  savedId?: number;
  pendingId?: string;
}

export const documentFileEntries = (draft: ShipmentFileDraft, documentType: ShipmentDocumentKey): DocumentFileEntry[] => [
  ...draft.saved
    .filter((file) => file.document_type === documentType && !draft.removedIds.includes(file.id))
    .map((file) => ({ key: `saved-${file.id}`, name: file.file_name, savedId: file.id })),
  ...draft.pending
    .filter((pending) => pending.documentType === documentType)
    .map((pending) => ({ key: `pending-${pending.localId}`, name: pending.file.name, pendingId: pending.localId })),
];

export const addPendingFile = (
  draft: ShipmentFileDraft,
  documentType: ShipmentDocumentKey,
  file: File,
  localId: string,
): ShipmentFileDraft => {
  const replaces = !allowsMultipleFiles(documentType);
  const replacedSavedIds = replaces
    ? draft.saved.filter((saved) => saved.document_type === documentType).map((saved) => saved.id)
    : [];
  return {
    saved: draft.saved,
    removedIds: [...new Set([...draft.removedIds, ...replacedSavedIds])],
    pending: [
      ...draft.pending.filter((pending) => !replaces || pending.documentType !== documentType),
      { localId, documentType, file },
    ],
  };
};

export const removeDocumentFile = (draft: ShipmentFileDraft, entry: DocumentFileEntry): ShipmentFileDraft => ({
  saved: draft.saved,
  removedIds: entry.savedId != null ? [...draft.removedIds, entry.savedId] : draft.removedIds,
  pending: draft.pending.filter((pending) => pending.localId !== entry.pendingId),
});

export const fileDraftChangeCount = (draft: ShipmentFileDraft) => draft.pending.length + draft.removedIds.length;

export const appendRow = (rows: ShipmentDocumentRow[]) => [...rows, { ...EMPTY_DOCUMENT_ROW }];

export const updateRow = (
  rows: ShipmentDocumentRow[],
  index: number,
  key: keyof ShipmentDocumentRow,
  value: string,
) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row));

export const removeRow = (rows: ShipmentDocumentRow[], index: number) =>
  rows.length > 1 ? rows.filter((_, i) => i !== index) : [{ ...EMPTY_DOCUMENT_ROW }];

export const appendValue = (values: string[]) => [...values, ''];

export const updateValue = (values: string[], index: number, value: string) =>
  values.map((current, i) => (i === index ? value : current));

export const removeValue = (values: string[], index: number) =>
  values.length > 1 ? values.filter((_, i) => i !== index) : [''];

export const scheduleSummary = (schedule?: Schedule) => {
  if (!schedule) return [];
  const heading = [
    schedule.vessel,
    schedule.voyage && `Voyage ${schedule.voyage}`,
    schedule.tt && `TT ${schedule.tt}`,
  ].filter(Boolean).join(', ');

  return [
    heading,
    schedule.ddl_con && `Deadline CON # ${schedule.ddl_con}`,
    schedule.ddl_docs && `Deadline Docs ${schedule.ddl_docs}`,
    schedule.ddl_port && `Deadline Port ${schedule.ddl_port}`,
  ].filter((line): line is string => Boolean(line));
};

export const visibleSections = (fields: ShipmentSelectableKey[] | null) =>
  SHIPMENT_SECTIONS
    .map((section) => ({
      ...section,
      fields: fields ? section.fields.filter((field) => fields.includes(field.key)) : section.fields,
    }))
    .filter((section) => section.fields.length > 0);

export const formatFields = (format: ShipmentFormat | null): ShipmentSelectableKey[] | null =>
  format ? (format.fields as ShipmentSelectableKey[]) : null;

export const fieldGridColumn = (spec: ShipmentFieldSpec) => {
  if (spec.fullWidth) return '1 / -1';
  return spec.newRow ? '1' : 'auto';
};

export const isFieldFilled = (form: ShipmentForm, spec: ShipmentFieldSpec, files: ShipmentFileDraft): boolean => {
  if (isDocumentKey(spec.key)) return documentFileEntries(files, spec.key).length > 0;
  if (spec.control === 'supplierList') return form.suppliers.some((supplier) => supplier.trim() !== '');
  if (spec.control === 'documentRows') return form[spec.key as ShipmentRowKey].some((row) => !isEmptyRow(row));
  return form[spec.key as ShipmentFieldKey].trim() !== '';
};

export const sectionFieldCounts = (sections: ShipmentSectionSpec[], form: ShipmentForm, files: ShipmentFileDraft) =>
  sections.map((section) => {
    const shown = section.fields.filter((spec) => isFieldShown(spec, form));
    return {
      key: section.key,
      label: section.label,
      total: shown.length,
      filled: shown.filter((spec) => isFieldFilled(form, spec, files)).length,
    };
  });

export interface ShipmentSummaryCell {
  label: string;
  value: string;
}

export const shipmentSummary = (form: ShipmentForm): ShipmentSummaryCell[] => [
  { label: 'Customer', value: form.customer },
  { label: 'Suppliers', value: form.suppliers.filter((supplier) => supplier.trim()).join(', ') },
  { label: 'Lane', value: [form.pup || form.pol, form.pod].filter(Boolean).join(' → ') },
  { label: 'Vessel', value: [form.vessel, form.voyage ? `V.${form.voyage}` : ''].filter(Boolean).join(' · ') },
  { label: 'ETD → ETA', value: [formatDate(form.etd), formatDate(form.eta)].filter(Boolean).join(' → ') },
];

export const shipmentEyebrow = (form: ShipmentForm, isEdit: boolean): string => {
  if (!form.etd) return isEdit ? 'Shipment' : 'New shipment';
  const etd = new Date(form.etd);
  if (Number.isNaN(etd.getTime())) return isEdit ? 'Shipment' : 'New shipment';
  return `Week ${isoWeek(etd)} · ETD ${formatDate(form.etd)}`;
};

export const formatUsageCounts = (shipments: WeeklyShipment[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  shipments.forEach((shipment) => {
    const key = shipment.format_id == null ? 'all' : String(shipment.format_id);
    counts[key] = (counts[key] ?? 0) + 1;
  });
  return counts;
};
