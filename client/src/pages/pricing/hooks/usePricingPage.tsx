import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPricings, type Pricing } from '../../../api';
import { savePricingsAsPdf } from '../utils/pricingSheet';
import { ARCHIVE_STATUS, type BulkField } from '../utils/consts';
import { usePricingArchive } from './usePricingArchive';

export const usePricingPage = () => {
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [bulkUpdate, setBulkUpdate] = useState<{ field: BulkField; rows: Pricing[]; onDone: () => void } | null>(null);
  const archive = usePricingArchive();

  const { data: pricings = [], isError } = useQuery({ queryKey: ['pricing'], queryFn: getPricings });

  const openBulkUpdate = (field: BulkField, rows: Pricing[], onDone: () => void = () => {}) =>
    setBulkUpdate({ field, rows, onDone });

  const closeBulkUpdate = () => setBulkUpdate(null);

  const query = search.toLowerCase();
  const filtered = pricings.filter(
    (p) =>
      (showArchived || p.status !== ARCHIVE_STATUS) &&
      ((p.kfg_sku ?? '').toLowerCase().includes(query) ||
        (p.customer_name ?? '').toLowerCase().includes(query) ||
        (p.supplier_name ?? '').toLowerCase().includes(query) ||
        (p.description ?? '').toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query)),
  );

  return {
    pricings: filtered,
    search, setSearch,
    showArchived, setShowArchived,
    error: isError ? 'Failed to load pricing' : '',
    bulkUpdate, openBulkUpdate, closeBulkUpdate,
    saveAsPdf: savePricingsAsPdf,
    ...archive,
  };
};
