import { describe, expect, it } from 'vitest';
import { EMPTY_FILE_DRAFT, EMPTY_SHIPMENT, SHIPMENT_SECTIONS, type ShipmentFileDraft } from './consts';
import {
  addPendingFile, documentFileEntries, fileDraftChangeCount, formToInput, isFieldShown, isReeferContainer,
  isValidContainerNumber, removeDocumentFile, shipmentToForm,
} from './helpers';
import type { ShipmentFile, WeeklyShipment } from '../../../../api';

const savedFile = (id: number, documentType: string): ShipmentFile => ({
  id,
  shipment_id: '001',
  document_type: documentType,
  file_name: `${documentType}-${id}.pdf`,
  file_size: 10,
  uploaded_by: null,
  created_at: '2026-12-01T00:00:00Z',
});

const pdf = (name: string) => new File(['x'], name, { type: 'application/pdf' });

describe('container number', () => {
  it('accepts 4 letters and 7 digits, ignoring case and spaces', () => {
    expect(isValidContainerNumber('MSCU1234567')).toBe(true);
    expect(isValidContainerNumber('mscu 123 4567')).toBe(true);
    expect(isValidContainerNumber('')).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isValidContainerNumber('MSC1234567')).toBe(false);
    expect(isValidContainerNumber('MSCU123456')).toBe(false);
    expect(isValidContainerNumber('MSCU12345678')).toBe(false);
    expect(isValidContainerNumber('1234MSCU567')).toBe(false);
  });

  it('is sent upper-cased without spaces', () => {
    const input = formToInput({ ...EMPTY_SHIPMENT, container_number: 'mscu 1234567' }, null);
    expect(input.container_number).toBe('MSCU1234567');
  });
});

describe('reefer-only fields', () => {
  const tempLoggerSpec = SHIPMENT_SECTIONS[0].fields.find((spec) => spec.key === 'temp_logger')!;

  it('treats REF and RF container types as reefers', () => {
    expect(isReeferContainer('REF40HC')).toBe(true);
    expect(isReeferContainer('RFR40')).toBe(true);
    expect(isReeferContainer('DRY40HC')).toBe(false);
  });

  it('shows the temp logger only for a reefer container', () => {
    expect(isFieldShown(tempLoggerSpec, { ...EMPTY_SHIPMENT, con: 'REF40HC' })).toBe(true);
    expect(isFieldShown(tempLoggerSpec, { ...EMPTY_SHIPMENT, con: 'DRY40HC' })).toBe(false);
  });
});

describe('shipment form conversion', () => {
  it('defaults new shipments to Prepaid', () => {
    expect(EMPTY_SHIPMENT.freight_payment).toBe('Prepaid');
  });

  it('fills defaults for shipments saved before the new fields existed', () => {
    const legacy = {
      id: '001', booked: true, bl_manifest: false, suppliers: [], purchase_orders: [], invoices: [], packing_lists: [],
    } as unknown as WeeklyShipment;
    const form = shipmentToForm(legacy);
    expect(form.freight_payment).toBe('Prepaid');
    expect(form.warehouse_currency).toBe('ILS');
    expect(form.booked).toBe('true');
    expect(form.storage).toBe('');
  });

  it('sends the tick boxes as booleans and drops the pickup date when storage is off', () => {
    const withoutStorage = formToInput(
      { ...EMPTY_SHIPMENT, export_customs_release: 'true', pickup_date: '2026-12-20' },
      null,
    );
    expect(withoutStorage.export_customs_release).toBe(true);
    expect(withoutStorage.storage).toBe(false);
    expect(withoutStorage.pickup_date).toBe('');

    const withStorage = formToInput({ ...EMPTY_SHIPMENT, storage: 'true', pickup_date: '2026-12-20' }, null);
    expect(withStorage.storage).toBe(true);
    expect(withStorage.pickup_date).toBe('2026-12-20');
  });
});

describe('shipment file draft', () => {
  const draft: ShipmentFileDraft = {
    ...EMPTY_FILE_DRAFT,
    saved: [savedFile(1, 'inv_file'), savedFile(2, 'tfc_inv_files')],
  };

  it('replaces the saved file of a single-file document', () => {
    const next = addPendingFile(draft, 'inv_file', pdf('new-inv.pdf'), 'a');
    expect(next.removedIds).toEqual([1]);
    expect(documentFileEntries(next, 'inv_file').map((entry) => entry.name)).toEqual(['new-inv.pdf']);
  });

  it('keeps earlier files of a multiple-file document', () => {
    const next = addPendingFile(
      addPendingFile(draft, 'tfc_inv_files', pdf('second.pdf'), 'a'),
      'tfc_inv_files',
      pdf('third.pdf'),
      'b',
    );
    expect(next.removedIds).toEqual([]);
    expect(documentFileEntries(next, 'tfc_inv_files')).toHaveLength(3);
    expect(fileDraftChangeCount(next)).toBe(2);
  });

  it('removes saved and pending files', () => {
    const withPending = addPendingFile(draft, 'mh_inv_files', pdf('mh.pdf'), 'a');
    const [pendingEntry] = documentFileEntries(withPending, 'mh_inv_files');
    const [savedEntry] = documentFileEntries(withPending, 'tfc_inv_files');
    const next = removeDocumentFile(removeDocumentFile(withPending, pendingEntry), savedEntry);
    expect(documentFileEntries(next, 'mh_inv_files')).toHaveLength(0);
    expect(documentFileEntries(next, 'tfc_inv_files')).toHaveLength(0);
    expect(next.removedIds).toEqual([2]);
  });
});
