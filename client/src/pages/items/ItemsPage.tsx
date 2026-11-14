import { ItemFormDialog } from './components/itemFormDialog/ItemFormDialog';
import { useItemsPage } from './hooks/useItemsPage';
import { ITEM_FIELD_LABELS } from './utils/consts';
import { ConfirmDialog, DataTable, DuplicateSelectedButton, ErrorAlert, PageHeader, type Column } from '../../components';
import { formatNumber, partyLabel } from '../../utils/format';
import type { Item } from '../../api';

const columns: Column<Item>[] = [
  { key: 'id', label: '#', mono: true, align: 'center', width: 70 },
  {
    key: 'supplier_name',
    label: ITEM_FIELD_LABELS.supplier_id,
    sortable: true,
    width: 150,
    render: (r) => partyLabel(r.supplier_short_name, r.supplier_name) || r.supplier_id,
  },
  { key: 'name', label: ITEM_FIELD_LABELS.name, sortable: true },
  { key: 'size', label: ITEM_FIELD_LABELS.size, width: 170, render: (r) => r.size ?? '' },
  { key: 'unit_weight', label: ITEM_FIELD_LABELS.unit_weight, align: 'right', width: 105, render: (r) => formatNumber(r.unit_weight) },
  { key: 'units_in_case', label: ITEM_FIELD_LABELS.units_in_case, align: 'right', width: 105, render: (r) => formatNumber(r.units_in_case) },
  { key: 'cases_per_pallet', label: ITEM_FIELD_LABELS.cases_per_pallet, align: 'right', width: 115, render: (r) => formatNumber(r.cases_per_pallet) },
  { key: 'cases_in_fcl', label: ITEM_FIELD_LABELS.cases_in_fcl, align: 'right', width: 100, render: (r) => formatNumber(r.cases_in_fcl) },
  {
    key: 'cases_in_fcl_palletized',
    label: ITEM_FIELD_LABELS.cases_in_fcl_palletized,
    align: 'right',
    width: 105,
    render: (r) => formatNumber(r.cases_in_fcl_palletized),
  },
];

export const ItemsPage = () => {
  const {
    items, suppliers, search, setSearch,
    dialogOpen, dialogInitial, isEditing, openAdd, openEdit, openDuplicate, closeDialog,
    error, handleSubmit, handleImport, saving,
    bulkDeleteTargets, setBulkDeleteTargets, confirmBulkDelete, bulkDeleting,
  } = useItemsPage();

  return (
    <>
      <PageHeader title="Items" />
      {!dialogOpen && <ErrorAlert message={error} />}

      <DataTable
        exportFileName="items"
        toolbarLayout="start"
        onImport={handleImport}
        onAdd={openAdd}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by description, supplier or ID…"
        columns={columns}
        rows={items}
        getRowId={(i) => i.id}
        fitWidth
        singleLineRows
        selectable
        renderBulkActions={(selected) => (
          <DuplicateSelectedButton selectedCount={selected.length} onDuplicate={() => openDuplicate(selected[0])} />
        )}
        onDeleteMany={setBulkDeleteTargets}
        onRowClick={openEdit}
        emptyMessage="No items."
      />

      <ItemFormDialog
        open={dialogOpen}
        initial={dialogInitial}
        isEdit={isEditing}
        suppliers={suppliers}
        error={error}
        saving={saving}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={bulkDeleteTargets.length > 0}
        title={`Delete ${bulkDeleteTargets.length} item${bulkDeleteTargets.length === 1 ? '' : 's'}?`}
        message="Their pricing records are removed too. This cannot be undone."
        confirmLabel={`Delete ${bulkDeleteTargets.length}`}
        busy={bulkDeleting}
        onConfirm={confirmBulkDelete}
        onCancel={() => setBulkDeleteTargets([])}
      />
    </>
  );
};

export default ItemsPage;
