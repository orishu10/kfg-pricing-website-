import { useEffect, useState } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import { hasUnsavedWork, latestSaveHandler } from '../../hooks/useUnsavedWork';

const shouldBlock: BlockerFunction = ({ currentLocation, nextLocation }) =>
  hasUnsavedWork()
  && currentLocation.pathname !== nextLocation.pathname
  && !(nextLocation.state as { skipUnsavedPrompt?: boolean } | null)?.skipUnsavedPrompt;

export const UnsavedChangesPrompt = () => {
  const blocker = useBlocker(shouldBlock);
  const [saving, setSaving] = useState(false);
  const blocked = blocker.state === 'blocked';
  const save = blocked ? latestSaveHandler() : undefined;

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedWork()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, []);

  const stay = () => blocker.reset?.();
  const leave = () => blocker.proceed?.();
  const saveAndLeave = async () => {
    if (!save) return;
    setSaving(true);
    try {
      await save();
      blocker.proceed?.();
    } catch {
      blocker.reset?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={blocked} onClose={saving ? undefined : stay} maxWidth="xs" fullWidth>
      <DialogContent sx={{ pt: 3, pb: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box
          sx={{
            width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center',
            justifyContent: 'center', bgcolor: '#fff8e1', color: '#ed6c02',
          }}
        >
          <SaveOutlinedIcon />
        </Box>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.3 }}>Save changes?</Typography>
        <Typography sx={{ fontSize: '0.9rem', color: 'text.secondary', lineHeight: 1.5 }}>
          {save
            ? 'You have unsaved changes on this page. Save them before leaving?'
            : 'You have unsaved changes on this page. Leaving now will discard them.'}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 0.5 }}>
        <Button onClick={stay} disabled={saving}>Cancel</Button>
        <Button onClick={leave} variant="outlined" color="error" disabled={saving}>
          {save ? "Don't Save" : 'Discard'}
        </Button>
        {save && (
          <Button
            onClick={saveAndLeave}
            variant="contained"
            autoFocus
            disabled={saving}
            startIcon={saving ? <CircularProgress size={14} color="inherit" /> : undefined}
          >
            Save
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
