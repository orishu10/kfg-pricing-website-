import Box from '@mui/material/Box';
import type { ShipmentFieldKey, ShipmentForm, ShipmentRowKey, ShipmentSectionSpec } from '../utils/consts';
import type { ShipmentDocumentRow } from '../../../../api';
import { fieldGridColumn, isFieldShown } from '../utils/helpers';
import { ShipmentFieldControl, type ShipmentFileControls } from './ShipmentFieldControl';

interface ShipmentSectionProps {
  section: ShipmentSectionSpec;
  form: ShipmentForm;
  files: ShipmentFileControls;
  setField: (key: ShipmentFieldKey) => (value: string) => void;
  setSuppliers: (suppliers: string[]) => void;
  setRows: (key: ShipmentRowKey, rows: ShipmentDocumentRow[]) => void;
}

export const ShipmentSection = ({ section, form, files, setField, setSuppliers, setRows }: ShipmentSectionProps) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2.5, rowGap: 2, alignItems: 'start' }}>
    {section.fields
      .filter((spec) => isFieldShown(spec, form))
      .map((spec) => (
        <Box key={spec.key} sx={{ minWidth: 0, gridColumn: fieldGridColumn(spec) }}>
          <ShipmentFieldControl
            spec={spec}
            form={form}
            files={files}
            setField={setField}
            setSuppliers={setSuppliers}
            setRows={setRows}
          />
        </Box>
      ))}
  </Box>
);
