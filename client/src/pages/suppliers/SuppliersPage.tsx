import { useSuppliersPage } from './hooks/useSuppliersPage';
import {
  ConfirmDialog, DataTable, ErrorAlert, PartyFormDialog, SUPPLIER_PRICING_FLAG, type Column,
} from '../../components';
import { partyLabel } from '../../utils/format';
import type { Supplier } from '../../api';

const columns: Column<Supplier>[] = [
  { key: 'id', label: '#', mono: true, align: 'center' },
  { key: 'short_name', label: 'Supplier', sortable: true, filterable: false, render: (r) => partyLabel(r.short_name, r.name) },
  { key: 'name', label: 'Full Name', hidden: true },
  { key: 'address', label: 'Address', render: (r) => r.address ?? '' },
  { key: 'city', label: 'City', render: (r) => r.city ?? '' },
  { key: 'country', label: 'Country', filterable: true, render: (r) => r.country ?? '' },
  { key: 'currency', label: 'Currency', align: 'center', render: (r) => r.currency ?? '' },
  { key: 'payment_terms', label: 'Payment Terms', filterable: true, render: (r) => r.payment_terms ?? '' },
  { key: 'incoterms', label: 'Incoterms', sortable: true, render: (r) => r.incoterms ?? '' },
];

export const SuppliersPage = () => {
  const {
    suppliers, search, setSearch,
    dialogOpen, editing, openAdd, openEdit, closeDialog,
    error, handleSubmit, handleImport, saving,
    deleteTarget, setDeleteTarget, confirmDelete,
  } = useSuppliersPage();

  const requestDelete = () => {
    if (!editing) return;
    const target = { id: editing.id, name: editing.name };
    closeDialog();
    setDeleteTarget(target);
  };

  return (
    <>
      {!dialogOpen && <ErrorAlert message={error} />}

      <DataTable
        title="Suppliers"
        exportFileName="suppliers"
        onImport={handleImport}
        onAdd={openAdd}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or ID…"
        columns={columns}
        rows={suppliers}
        getRowId={(s) => s.id}
        onRowClick={openEdit}
        onEdit={openEdit}
        onDelete={(s) => setDeleteTarget({ id: s.id, name: s.name })}
        emptyMessage="No suppliers."
      />

      <PartyFormDialog
        open={dialogOpen}
        entity="Supplier"
        initial={editing}
        error={error}
        saving={saving}
        onClose={closeDialog}
        onSubmit={handleSubmit}
        onDelete={requestDelete}
        pricingFlag={SUPPLIER_PRICING_FLAG}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete supplier?"
        target={deleteTarget?.name}
        message="This also removes its items and their pricing. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};

export default SuppliersPage;
