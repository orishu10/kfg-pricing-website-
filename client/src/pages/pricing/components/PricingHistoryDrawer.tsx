import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { getPricingHistory, type PricingHistoryEntry } from '../../../api';
import { HISTORY_DRAWER_WIDTH } from '../utils/consts';
import { fmtDateTime, historyValue, splitHistoryChanges, type HistoryFieldChange } from '../utils/helpers';

interface PricingHistoryDrawerProps {
  pricingId: string;
  open: boolean;
  onClose: () => void;
}

const ChangeRow = ({ change, muted }: { change: HistoryFieldChange; muted?: boolean }) => (
  <Box
    sx={{
      display: 'grid', gridTemplateColumns: '1fr auto', columnGap: 1.5, py: 0.4,
      fontSize: muted ? '0.72rem' : '0.8rem', color: muted ? 'text.secondary' : 'text.primary',
    }}
  >
    <Box component="span" sx={{ fontWeight: muted ? 500 : 600 }}>{change.label}</Box>
    <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
      <Box component="span" sx={{ color: 'text.secondary', textDecoration: 'line-through' }}>
        {historyValue(change.key, change.from)}
      </Box>
      {'  →  '}
      <Box component="span" sx={{ fontWeight: 700 }}>{historyValue(change.key, change.to)}</Box>
    </Box>
  </Box>
);

const HistoryEntry = ({ entry }: { entry: PricingHistoryEntry }) => {
  const { edited, recalculated } = splitHistoryChanges(entry);
  return (
    <Box sx={{ border: '1px solid rgba(0,0,0,0.12)', borderRadius: 1.5, p: 1.5, bgcolor: '#fff' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
        <Typography sx={{ fontSize: '0.8rem', fontWeight: 700 }}>{entry.changed_by || '—'}</Typography>
        <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>{fmtDateTime(entry.changed_at)}</Typography>
      </Box>
      {edited.map((change) => <ChangeRow key={change.key} change={change} />)}
      {recalculated.length > 0 && (
        <Box sx={{ mt: edited.length > 0 ? 1 : 0, pt: edited.length > 0 ? 1 : 0, borderTop: edited.length > 0 ? '1px dashed rgba(0,0,0,0.12)' : 'none' }}>
          <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: 0.6, color: 'text.secondary', mb: 0.25 }}>
            RECALCULATED
          </Typography>
          {recalculated.map((change) => <ChangeRow key={change.key} change={change} muted />)}
        </Box>
      )}
    </Box>
  );
};

export const PricingHistoryDrawer = ({ pricingId, open, onClose }: PricingHistoryDrawerProps) => {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['pricing', pricingId, 'history'],
    queryFn: () => getPricingHistory(pricingId),
    enabled: open,
  });

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: { xs: '100vw', sm: HISTORY_DRAWER_WIDTH }, height: '100%', bgcolor: '#f4f4f4', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5, bgcolor: '#fff', borderBottom: '1px solid rgba(0,0,0,0.12)' }}>
          <Typography variant="h6" fontWeight={800}>{`Pricing ${pricingId} History`}</Typography>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
        <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {isLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={28} /></Box>}
          {!isLoading && entries.length === 0 && (
            <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', textAlign: 'center', py: 4 }}>
              No changes recorded yet.
            </Typography>
          )}
          {entries.map((entry) => <HistoryEntry key={entry.id} entry={entry} />)}
        </Box>
      </Box>
    </Drawer>
  );
};
