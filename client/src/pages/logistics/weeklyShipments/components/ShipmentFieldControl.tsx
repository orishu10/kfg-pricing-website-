import Box from '@mui/material/Box';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import { SegmentedControl } from '../../../../components';
import { FormField, FormSelect } from '../../components/form';
import { useLookups } from '../../../../hooks/useLookups';
import { useShipmentFormOptions } from '../hooks/useShipmentFormOptions';
import {
  allowsMultipleFiles, appendValue, isDocumentKey, isValidContainerNumber, removeValue, scheduleSummary, updateValue,
  type DocumentFileEntry,
} from '../utils/helpers';
import {
  CHARGE_PAYER_OPTIONS, CONTAINER_NUMBER_HINT, FREIGHT_PAYMENT_OPTIONS, SCHEDULE_DRIVEN_KEYS, SHIPMENT_CURRENCY_OPTIONS,
  type ShipmentDocumentKey, type ShipmentFieldKey, type ShipmentFieldSpec, type ShipmentForm, type ShipmentRowKey,
} from '../utils/consts';
import type { ShipmentDocumentRow } from '../../../../api';
import { DocumentRowGroup } from './DocumentRowGroup';
import { DocumentUploadField } from './DocumentUploadField';
import { AddRowButton, RemoveRowButton } from './RowActions';

export interface ShipmentFileControls {
  entries: (documentType: ShipmentDocumentKey) => DocumentFileEntry[];
  addFile: (documentType: ShipmentDocumentKey, file: File) => void;
  removeFile: (entry: DocumentFileEntry) => void;
  openFile: (entry: DocumentFileEntry) => void;
}

interface ShipmentFieldControlProps {
  spec: ShipmentFieldSpec;
  form: ShipmentForm;
  files: ShipmentFileControls;
  setField: (key: ShipmentFieldKey) => (value: string) => void;
  setSuppliers: (suppliers: string[]) => void;
  setRows: (key: ShipmentRowKey, rows: ShipmentDocumentRow[]) => void;
}

interface ToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleField = ({ label, checked, onChange }: ToggleFieldProps) => (
  <FormControlLabel
    sx={{ alignSelf: 'end', m: 0, gap: 0.5, height: 40 }}
    control={<Switch size="small" checked={checked} onChange={(event) => onChange(event.target.checked)} />}
    label={label}
    slotProps={{ typography: { fontSize: '0.8rem', fontWeight: 600 } }}
  />
);

export const ShipmentFieldControl = ({
  spec, form, files, setField, setSuppliers, setRows,
}: ShipmentFieldControlProps) => {
  const { options } = useLookups();
  const {
    customerOptions, scheduleOptions, supplierOptions, tempLoggerOptions, findSchedule, findCustomer, findSupplier,
  } = useShipmentFormOptions();

  if (isDocumentKey(spec.key)) {
    const documentType = spec.key;
    return (
      <DocumentUploadField
        label={spec.label}
        multiple={allowsMultipleFiles(documentType)}
        entries={files.entries(documentType)}
        onAdd={(file) => files.addFile(documentType, file)}
        onRemove={files.removeFile}
        onOpen={files.openFile}
      />
    );
  }

  if (spec.control === 'supplierList') {
    const pickSupplier = (index: number, name: string) => {
      setSuppliers(updateValue(form.suppliers, index, name));
      if (index === 0) setField('supplier_incoterms')(findSupplier(name)?.incoterms ?? '');
    };

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {form.suppliers.map((supplier, index) => (
          <Box key={index} sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 0.5 }}>
            <FormSelect
              label={index === 0 ? spec.label : undefined}
              value={supplier}
              onChange={(value) => pickSupplier(index, value)}
              options={supplierOptions(supplier)}
            />
            <RemoveRowButton
              label="Remove supplier"
              onClick={() => setSuppliers(removeValue(form.suppliers, index))}
            />
          </Box>
        ))}
        <AddRowButton label="Add Supplier" onClick={() => setSuppliers(appendValue(form.suppliers))} />
      </Box>
    );
  }

  if (spec.control === 'documentRows') {
    return (
      <DocumentRowGroup
        addLabel={spec.addLabel ?? `Add ${spec.label}`}
        rows={form[spec.key as ShipmentRowKey]}
        columns={spec.columns ?? []}
        onChange={(rows) => setRows(spec.key as ShipmentRowKey, rows)}
      />
    );
  }

  const key = spec.key as ShipmentFieldKey;
  const value = form[key];

  if (spec.control === 'checkbox') {
    return <ToggleField label={spec.label} checked={value === 'true'} onChange={(checked) => setField(key)(checked ? 'true' : '')} />;
  }

  if (spec.control === 'storage') {
    const stored = value === 'true';
    return (
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2.5, alignItems: 'end' }}>
        <ToggleField label={spec.label} checked={stored} onChange={(checked) => setField(key)(checked ? 'true' : '')} />
        {stored && (
          <FormField label="Pickup Date" type="date" value={form.pickup_date} onChange={setField('pickup_date')} />
        )}
      </Box>
    );
  }

  if (spec.control === 'freightPayment') {
    return (
      <SegmentedControl label={spec.label} value={value} onChange={setField(key)} options={FREIGHT_PAYMENT_OPTIONS} />
    );
  }

  if (spec.control === 'money' && spec.currencyKey) {
    const currencyKey = spec.currencyKey;
    return (
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 96px', gap: 0.75, alignItems: 'end' }}>
        <FormField label={spec.label} value={value} onChange={setField(key)} />
        <FormSelect
          label="Currency"
          value={form[currencyKey]}
          onChange={setField(currencyKey)}
          options={SHIPMENT_CURRENCY_OPTIONS}
        />
      </Box>
    );
  }

  if (spec.control === 'containerNumber') {
    const invalid = !isValidContainerNumber(value);
    return (
      <FormField
        label={spec.label}
        value={value}
        onChange={(next) => setField(key)(next.replace(/\s+/g, '').toUpperCase())}
        error={invalid}
        hint={invalid ? `Use ${CONTAINER_NUMBER_HINT}` : undefined}
      />
    );
  }

  if (spec.control === 'tempLogger') {
    return (
      <FormSelect label={spec.label} value={value} onChange={setField(key)} options={tempLoggerOptions(value)} />
    );
  }

  if (spec.control === 'schedule') {
    const summary = scheduleSummary(findSchedule(value));
    const pickSchedule = (scheduleId: string) => {
      setField(key)(scheduleId);
      const schedule = findSchedule(scheduleId);
      if (!schedule) return;
      setField('vessel')(schedule.vessel ?? '');
      setField('voyage')(schedule.voyage ?? '');
    };

    return (
      <Box>
        <FormSelect label={spec.label} value={value} onChange={pickSchedule} options={scheduleOptions} />
        {summary.map((line) => (
          <Typography key={line} sx={{ fontSize: '0.72rem', color: 'text.secondary', mt: 0.25 }}>
            {line}
          </Typography>
        ))}
      </Box>
    );
  }

  if (spec.control === 'lookup') {
    return (
      <FormSelect
        label={spec.label}
        value={value}
        onChange={setField(key)}
        options={options(spec.lookup!, value)}
      />
    );
  }

  if (spec.control === 'customer') {
    const pickCustomer = (name: string) => {
      const customer = findCustomer(name);
      setField(key)(name);
      setField('customer_incoterms')(customer?.incoterms ?? '');
      setField('customer_payment_terms')(customer?.payment_terms ?? '');
    };

    return (
      <FormSelect
        label={spec.label}
        value={value}
        onChange={pickCustomer}
        options={customerOptions(value)}
      />
    );
  }

  if (spec.control === 'payer') {
    return (
      <FormSelect
        label={spec.label}
        value={value}
        onChange={setField(key)}
        options={CHARGE_PAYER_OPTIONS}
      />
    );
  }

  return (
    <FormField
      label={spec.label}
      type={spec.control === 'date' ? 'date' : undefined}
      unit={spec.unit}
      value={value}
      onChange={setField(key)}
      auto={SCHEDULE_DRIVEN_KEYS.includes(key) && form.schedule_id !== ''}
    />
  );
};
