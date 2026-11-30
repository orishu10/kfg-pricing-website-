import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { Column } from '../../../components';
import { fmtDate } from '../../pricing/utils/helpers';
import type { WeeklyShipment } from '../../../api';
import { ETA_PLAN_CHANGED_COLOR } from '../weeklyShipments/utils/consts';
import { etaCheckSummary, etaPlanDiffers, etaShiftLabel } from '../weeklyShipments/utils/helpers';

type PartyShortName = (value: string | null | undefined) => string;

interface ShipmentColumnOptions {
  customerShortName: PartyShortName;
  supplierShortName: PartyShortName;
  onToggleBooked?: (shipment: WeeklyShipment) => void;
}

export const buildShipmentColumns = ({
  customerShortName,
  supplierShortName,
  onToggleBooked,
}: ShipmentColumnOptions): Column<WeeklyShipment>[] => {
  const supplierLabel = (shipment: WeeklyShipment) =>
    (shipment.suppliers?.length ? shipment.suppliers : [shipment.supplier])
      .map(supplierShortName)
      .filter(Boolean)
      .join(', ');

  return [
  { key: 'id', label: 'LOG #', mono: true, align: 'center', width: 58 },
  { key: 'con', label: 'CON', width: 92, render: (r) => r.con ?? '' },
  { key: 'customer', label: 'Customer', sortable: true, render: (r) => customerShortName(r.customer) },
  {
    key: 'supplier',
    label: 'Supplier',
    sortable: true,
    width: 100,
    value: supplierLabel,
    render: supplierLabel,
  },
  { key: 'description', label: 'Description', render: (r) => r.description ?? '' },
  { key: 'pup', label: 'PUP', width: 68, render: (r) => r.pup ?? '' },
  { key: 'pol', label: 'POL', width: 68, render: (r) => r.pol ?? '' },
  { key: 'pod', label: 'POD', width: 84, render: (r) => r.pod ?? '' },
  {
    key: 'vessel',
    label: 'Schedule',
    width: 118,
    render: (r) => (
      <Box>
        <Typography sx={{ fontSize: '0.85rem' }}>{r.vessel ?? ''}</Typography>
        {r.voyage && (
          <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>V: {r.voyage}</Typography>
        )}
      </Box>
    ),
  },
  { key: 'etd', label: 'ETD', sortable: true, width: 82, value: (r) => r.etd, render: (r) => fmtDate(r.etd) },
  { key: 'eta', label: 'ETA', sortable: true, width: 82, value: (r) => r.eta, render: (r) => fmtDate(r.eta) },
  {
    key: 'new_eta_plan',
    label: 'New ETA Plan',
    sortable: true,
    width: 96,
    value: (r) => r.new_eta_plan,
    render: (r) => {
      const changed = etaPlanDiffers(r.eta, r.new_eta_plan);
      return (
        <Tooltip title={etaCheckSummary(r)} placement="top">
          <Box>
            <Typography sx={{ fontSize: '0.85rem', fontWeight: changed ? 700 : 400, color: changed ? ETA_PLAN_CHANGED_COLOR : 'inherit' }}>
              {fmtDate(r.new_eta_plan)}
            </Typography>
            {changed && (
              <Typography sx={{ fontSize: '0.7rem', color: ETA_PLAN_CHANGED_COLOR }}>{etaShiftLabel(r.eta, r.new_eta_plan)}</Typography>
            )}
          </Box>
        </Tooltip>
      );
    },
  },
  {
    key: 'booked',
    label: 'Booking',
    align: 'center',
    width: 76,
    render: (r) => (
      <Checkbox
        size="small"
        checked={r.booked}
        disabled={!onToggleBooked}
        onClick={(e) => e.stopPropagation()}
        onChange={() => onToggleBooked?.(r)}
        sx={{ p: 0 }}
      />
    ),
  },
  ];
};
