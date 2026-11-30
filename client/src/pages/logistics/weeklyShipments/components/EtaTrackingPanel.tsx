import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { WeeklyShipment } from '../../../../api';
import { formatDate, timeAgo } from '../../../../utils/time';
import { FormField } from '../../components/form';
import { useEtaTracking } from '../hooks/useEtaTracking';
import { ETA_CHECK_STATUS_COLORS, ETA_PLAN_CHANGED_COLOR } from '../utils/consts';
import { etaCheckSummary, etaPlanDiffers, etaShiftLabel } from '../utils/helpers';

interface EtaTrackingPanelProps {
  source: WeeklyShipment;
  currentEta: string;
  onAccept: (eta: string) => void;
}

export const EtaTrackingPanel = ({ source, currentEta, onAccept }: EtaTrackingPanelProps) => {
  const { shipment, changes, error, checking, checkNow } = useEtaTracking(source);
  const newEtaPlan = shipment.new_eta_plan?.slice(0, 10) ?? '';
  const changed = etaPlanDiffers(currentEta, newEtaPlan);
  const statusColor = shipment.eta_check_status ? ETA_CHECK_STATUS_COLORS[shipment.eta_check_status] : 'text.disabled';

  return (
    <Box sx={{ mt: 2.5, p: 1.75, border: '1px solid', borderColor: changed ? ETA_PLAN_CHANGED_COLOR : 'divider', borderRadius: 1 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', columnGap: 2, alignItems: 'end' }}>
        <FormField label="New ETA Plan" type="date" value={newEtaPlan} readOnly emphasized={changed} />
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" onClick={checkNow} disabled={checking}>
            {checking ? 'Checking…' : 'Check now'}
          </Button>
          <Button variant="contained" size="small" onClick={() => onAccept(newEtaPlan)} disabled={!changed}>
            Accept as ETA
          </Button>
        </Box>
      </Box>
      <Typography sx={{ mt: 0.75, fontSize: '0.72rem', color: statusColor }}>{etaCheckSummary(shipment)}</Typography>
      {changed && (
        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: ETA_PLAN_CHANGED_COLOR }}>
          Carrier ETA moved {etaShiftLabel(currentEta, newEtaPlan)} from {formatDate(currentEta) || 'no ETA'}
        </Typography>
      )}
      {error && <Typography sx={{ fontSize: '0.72rem', color: 'error.main' }}>{error}</Typography>}
      {changes.length > 0 && (
        <Box sx={{ mt: 1.25 }}>
          <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, letterSpacing: 0.6, color: 'text.disabled' }}>
            ETA CHANGES
          </Typography>
          {changes.map((change) => (
            <Typography key={change.id} sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              {formatDate(change.previous_eta) || '—'} → {formatDate(change.new_eta)} · {change.source} · {timeAgo(change.detected_at)}
            </Typography>
          ))}
        </Box>
      )}
    </Box>
  );
};
