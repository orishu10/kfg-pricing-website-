import { useNavigate } from 'react-router-dom';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import { usePricingPage } from './hooks/usePricingPage';
import { PricingBulkActions } from './components/PricingBulkActions';
import { PricingBulkUpdateDialog } from './components/PricingBulkUpdateDialog';
import { PricingArchiveDialog } from './components/PricingArchiveDialog';
import { DataTable, ErrorAlert, PageHeader, type Column } from '../../components';
import { fmtDate } from './utils/helpers';
import { PRICING_STATUS_STYLES } from './utils/consts';
import { partyLabel } from '../../utils/format';
import type { Pricing } from '../../api';

const statusCell = (r: Pricing) => {
  if (!r.status) return '';
  const styles = PRICING_STATUS_STYLES[r.status] ?? PRICING_STATUS_STYLES.Archive;
  return <Chip size="small" label={r.status} sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, ...styles }} />;
};

const columns: Column<Pricing>[] = [
  { key: 'id', label: '#', mono: true, align: 'center', width: 70 },
  { key: 'kfg_sku', label: 'KFG SKU #', mono: true, width: 110, render: (r) => r.kfg_sku ?? '' },
  {
    key: 'customer_name',
    label: 'Customer',
    sortable: true,
    width: 150,
    render: (r) => partyLabel(r.customer_short_name, r.customer_name),
  },
  {
    key: 'supplier_name',
    label: 'Supplier',
    sortable: true,
    width: 150,
    render: (r) => partyLabel(r.supplier_short_name, r.supplier_name),
  },
  { key: 'description', label: 'Description', sortable: true, render: (r) => r.description ?? '' },
  { key: 'size', label: 'Size', width: 170, render: (r) => r.size ?? '' },
  { key: 'status', label: 'Status', filterable: true, width: 100, value: (r) => r.status, render: statusCell },
  {
    key: 'updated_at',
    label: 'Last Updated',
    sortable: true,
    width: 180,
    value: (r) => r.updated_at ?? r.created_at,
    render: (r) => fmtDate(r.updated_at ?? r.created_at),
  },
];

export const PricingPage = () => {
  const navigate = useNavigate();
  const {
    pricings, search, setSearch, showArchived, setShowArchived, error,
    bulkUpdate, openBulkUpdate, closeBulkUpdate, saveAsPdf,
    archiveTargets, requestArchive, confirmArchive, cancelArchive, archiving,
  } = usePricingPage();

  return (
    <>
      <PageHeader title="Pricing" />
      <ErrorAlert message={error} />

      <DataTable
        exportFileName="pricing"
        toolbarLayout="start"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by SKU, customer, supplier or description…"
        onAdd={() => navigate('/pricing/new')}
        toolbarEnd={
          <FormControlLabel
            control={<Switch size="small" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />}
            label="Show archived"
            slotProps={{ typography: { fontSize: '0.85rem', color: 'text.secondary' } }}
            sx={{ mr: 0 }}
          />
        }
        columns={columns}
        rows={pricings}
        getRowId={(p) => p.id}
        fitWidth
        singleLineRows
        selectable
        renderBulkActions={(selected, clear) => (
          <PricingBulkActions
            selectedCount={selected.length}
            onUpdate={(field) => openBulkUpdate(field, selected, clear)}
            onSaveAsPdf={() => saveAsPdf(selected)}
            onDuplicate={() => navigate(`/pricing/new?from=${selected[0].id}`)}
            onArchive={() => requestArchive(selected, clear)}
          />
        )}
        onRowClick={(p) => navigate(`/pricing/${p.id}`)}
        emptyMessage={showArchived ? 'No pricing records.' : 'No active pricing records.'}
      />

      <PricingBulkUpdateDialog
        field={bulkUpdate?.field ?? null}
        rows={bulkUpdate?.rows ?? []}
        onClose={closeBulkUpdate}
        onDone={bulkUpdate?.onDone ?? (() => {})}
      />

      <PricingArchiveDialog rows={archiveTargets} busy={archiving} onConfirm={confirmArchive} onCancel={cancelArchive} />
    </>
  );
};

export default PricingPage;
