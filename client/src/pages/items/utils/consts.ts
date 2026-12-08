export const EMPTY_ITEM_FORM = {
  supplier_id: '',
  name: '',
  size: '',
  unit_weight: '',
  units_in_case: '',
  cases_per_pallet: '',
  cases_in_fcl: '',
  cases_in_fcl_palletized: '',
};

export type ItemForm = typeof EMPTY_ITEM_FORM;

export const ITEM_FIELD_LABELS: Record<keyof ItemForm, string> = {
  supplier_id: 'Supplier',
  name: 'Description',
  size: 'Size',
  unit_weight: 'Unit Weight',
  units_in_case: 'Units / Case',
  cases_per_pallet: 'Cases / Pallet',
  cases_in_fcl: 'Cases / FL',
  cases_in_fcl_palletized: 'Cases / PLT',
};

export const ITEM_NUMERIC_FIELDS: (keyof ItemForm)[] = [
  'unit_weight', 'units_in_case', 'cases_per_pallet', 'cases_in_fcl', 'cases_in_fcl_palletized',
];

export const ITEM_OPTIONAL_FIELDS: (keyof ItemForm)[] = ['cases_in_fcl', 'cases_in_fcl_palletized'];
