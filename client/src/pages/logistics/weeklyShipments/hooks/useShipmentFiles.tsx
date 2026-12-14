import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deleteShipmentFile, downloadShipmentFile, getShipmentFiles, uploadShipmentFile } from '../../../../api';
import { saveBlob } from '../../../../utils/download';
import { EMPTY_FILE_DRAFT, type ShipmentDocumentKey, type ShipmentFileDraft } from '../utils/consts';
import {
  addPendingFile, documentFileEntries, fileDraftChangeCount, removeDocumentFile, type DocumentFileEntry,
} from '../utils/helpers';

const isNotFound = (err: unknown) => (err as { response?: { status?: number } }).response?.status === 404;

export const useShipmentFiles = (shipmentId: string | null, resetKey: string | null) => {
  const [draft, setDraft] = useState<ShipmentFileDraft>(EMPTY_FILE_DRAFT);
  const [nextLocalId, setNextLocalId] = useState(1);

  const filesQuery = useQuery({
    queryKey: ['shipment-files', shipmentId],
    queryFn: () => getShipmentFiles(shipmentId!),
    enabled: !!shipmentId,
  });

  const syncKey = `${resetKey}:${shipmentId ?? ''}:${filesQuery.dataUpdatedAt}`;
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    setDraft({ ...EMPTY_FILE_DRAFT, saved: shipmentId ? filesQuery.data ?? [] : [] });
  }

  const entries = (documentType: ShipmentDocumentKey) => documentFileEntries(draft, documentType);

  const addFile = (documentType: ShipmentDocumentKey, file: File) => {
    setDraft((current) => addPendingFile(current, documentType, file, String(nextLocalId)));
    setNextLocalId((id) => id + 1);
  };

  const removeFile = (entry: DocumentFileEntry) => setDraft((current) => removeDocumentFile(current, entry));

  const openFile = async (entry: DocumentFileEntry) => {
    if (entry.savedId == null || !shipmentId) return;
    saveBlob(await downloadShipmentFile(shipmentId, entry.savedId), entry.name);
  };

  const applyFileChanges = async (savedShipmentId: string) => {
    for (const fileId of draft.removedIds) {
      await deleteShipmentFile(savedShipmentId, fileId).catch((err: unknown) => {
        if (!isNotFound(err)) throw err;
      });
    }
    for (const pending of draft.pending) {
      await uploadShipmentFile(savedShipmentId, pending.documentType, pending.file);
    }
  };

  return {
    draft, entries, addFile, removeFile, openFile, applyFileChanges,
    changeCount: fileDraftChangeCount(draft),
  };
};
