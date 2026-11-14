import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import { ARCHIVE_STATUS } from '../utils/consts';
import type { Pricing } from '../../../api';

interface PricingFormActionsProps {
  pricing: Pricing;
  hasUnsavedChanges: boolean;
  onSaveAsPdf: () => void;
  onArchive: () => void;
}

const SaveFirstTooltip = ({ active, children }: { active: boolean; children: React.ReactElement }) =>
  active ? (
    <Tooltip title="Save your changes first">
      <span>{children}</span>
    </Tooltip>
  ) : (
    children
  );

export const PricingFormActions = ({ pricing, hasUnsavedChanges, onSaveAsPdf, onArchive }: PricingFormActionsProps) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', alignSelf: 'flex-end' }}>
    <SaveFirstTooltip active={hasUnsavedChanges}>
      <Button variant="outlined" startIcon={<PictureAsPdfOutlinedIcon />} onClick={onSaveAsPdf} disabled={hasUnsavedChanges}>
        Save as PDF
      </Button>
    </SaveFirstTooltip>
    {pricing.status !== ARCHIVE_STATUS && (
      <SaveFirstTooltip active={hasUnsavedChanges}>
        <Button
          variant="outlined"
          color="warning"
          startIcon={<ArchiveOutlinedIcon />}
          onClick={onArchive}
          disabled={hasUnsavedChanges}
        >
          Archive
        </Button>
      </SaveFirstTooltip>
    )}
  </Box>
);
