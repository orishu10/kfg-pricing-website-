import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { AppDialog, CommonInput, CommonSelect, FormSection } from '../../../../components';
import { changedFieldCount } from '../../../../utils/forms';
import { partyLabel } from '../../../../utils/format';
import type { Item, NewItem, Supplier } from '../../../../api';
import {
  EMPTY_ITEM_FORM, ITEM_FIELD_LABELS, ITEM_NUMERIC_FIELDS, ITEM_OPTIONAL_FIELDS, type ItemForm,
} from '../../utils/consts';

interface ItemFormDialogProps {
  open: boolean;
  initial: Item | null;
  isEdit: boolean;
  suppliers: Supplier[];
  error: string;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (data: NewItem) => void;
  onDuplicate: (item: Item) => void;
  onDelete: (item: Item) => void;
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));

const validate = (form: ItemForm): Partial<Record<keyof ItemForm, string>> => {
  const errors: Partial<Record<keyof ItemForm, string>> = {};
  (Object.keys(ITEM_FIELD_LABELS) as (keyof ItemForm)[]).forEach((key) => {
    if (form[key].trim() === '') {
      if (!ITEM_OPTIONAL_FIELDS.includes(key)) errors[key] = `${ITEM_FIELD_LABELS[key]} is required`;
    } else if (ITEM_NUMERIC_FIELDS.includes(key)) {
      const n = Number(form[key]);
      if (Number.isNaN(n) || n < 0) errors[key] = 'Enter a valid number';
    }
  });
  return errors;
};

const toForm = (it: Item | null): ItemForm =>
  it
    ? {
        supplier_id: it.supplier_id,
        name: it.name ?? '',
        size: it.size ?? '',
        unit_weight: it.unit_weight ?? '',
        units_in_case: it.units_in_case != null ? String(it.units_in_case) : '',
        cases_per_pallet: it.cases_per_pallet != null ? String(it.cases_per_pallet) : '',
        cases_in_fcl: it.cases_in_fcl != null ? String(it.cases_in_fcl) : '',
        cases_in_fcl_palletized: it.cases_in_fcl_palletized != null ? String(it.cases_in_fcl_palletized) : '',
      }
    : EMPTY_ITEM_FORM;

export const ItemFormDialog = ({
  open, initial, isEdit, suppliers, error, saving, onClose, onSubmit, onDuplicate, onDelete,
}: ItemFormDialogProps) => {
  const [form, setForm] = useState(EMPTY_ITEM_FORM);
  const [submitted, setSubmitted] = useState(false);

  const formKey = open ? `${isEdit ? 'edit' : 'new'}:${initial ? initial.id : '__blank__'}` : null;
  const [activeKey, setActiveKey] = useState<string | null>(null);
  if (formKey !== activeKey) {
    setActiveKey(formKey);
    if (open) {
      setForm(toForm(initial));
      setSubmitted(false);
    }
  }

  const errors = validate(form);
  const hasErrors = Object.keys(errors).length > 0;
  const errFor = (key: keyof ItemForm) => (submitted ? errors[key] : undefined);
  const changedCount = changedFieldCount(form, isEdit ? toForm(initial) : EMPTY_ITEM_FORM);

  const set = (key: keyof ItemForm) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors) return;
    onSubmit({
      supplier_id: form.supplier_id,
      name: form.name.trim(),
      size: form.size.trim() || null,
      unit_weight: num(form.unit_weight),
      units_in_case: num(form.units_in_case),
      cases_per_pallet: num(form.cases_per_pallet),
      cases_in_fcl: num(form.cases_in_fcl),
      cases_in_fcl_palletized: num(form.cases_in_fcl_palletized),
    });
  };

  const supplierOptions = suppliers.map((s) => ({ label: partyLabel(s.short_name, s.name), value: s.id }));
  const supplierName = suppliers.find((s) => s.id === form.supplier_id);

  const title = isEdit ? 'Edit Item' : initial ? 'Duplicate Item' : 'Add Item';
  const subtitle = isEdit && initial
    ? [`#${initial.id}`, partyLabel(initial.supplier_short_name, initial.supplier_name)].filter(Boolean).join(' · ')
    : initial
      ? `Copy of #${initial.id}`
      : supplierName
        ? partyLabel(supplierName.short_name, supplierName.name)
        : 'New item';

  const savedItem = isEdit ? initial : null;
  const actionsLocked = changedCount > 0 || !!saving;
  const itemActions = savedItem && (
    <Tooltip title={changedCount > 0 ? 'Save your changes first' : ''}>
      <Box component="span" sx={{ display: 'flex', gap: 1 }}>
        <Button variant="outlined" startIcon={<ContentCopyIcon />} disabled={actionsLocked} onClick={() => onDuplicate(savedItem)}>
          Duplicate
        </Button>
        <Button variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} disabled={actionsLocked} onClick={() => onDelete(savedItem)}>
          Delete
        </Button>
      </Box>
    </Tooltip>
  );

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      title={title}
      subtitle={subtitle}
      avatar={<Inventory2OutlinedIcon />}
      error={error}
      saving={saving}
      changedCount={changedCount}
      submitDisabled={submitted && hasErrors}
      footerStart={itemActions}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <FormSection label="Item">
          <CommonSelect
            label="Supplier"
            size="small"
            required
            searchable
            value={form.supplier_id}
            onChange={set('supplier_id')}
            options={supplierOptions}
            error={!!errFor('supplier_id')}
            helperText={errFor('supplier_id')}
          />
          <CommonInput
            label="Size"
            size="small"
            required
            value={form.size}
            onChange={set('size')}
            placeholder="e.g. 12/800gr"
            error={!!errFor('size')}
            helperText={errFor('size')}
          />
          <Box sx={{ gridColumn: { sm: 'span 2' } }}>
            <CommonInput
              label="Description"
              size="small"
              required
              value={form.name}
              onChange={set('name')}
              error={!!errFor('name')}
              helperText={errFor('name')}
            />
          </Box>
        </FormSection>

        <FormSection label="Packaging">
          {ITEM_NUMERIC_FIELDS.map((key) => (
            <CommonInput
              key={key}
              label={ITEM_FIELD_LABELS[key]}
              size="small"
              required={!ITEM_OPTIONAL_FIELDS.includes(key)}
              type="number"
              value={form[key]}
              onChange={set(key)}
              error={!!errFor(key)}
              helperText={errFor(key)}
            />
          ))}
        </FormSection>
      </Box>
    </AppDialog>
  );
};
