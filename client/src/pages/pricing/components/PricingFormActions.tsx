import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange';
import PercentIcon from '@mui/icons-material/Percent';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import { ARCHIVE_STATUS, BULK_FIELD_META, type BulkField } from '../utils/consts';
import type { Pricing } from '../../../api';

interface PricingFormActionsProps {
  pricing: Pricing;
  hasUnsavedChanges: boolean;
  onDuplicate: () => void;
  onSaveAsPdf: () => void;
  onUpdate: (field: BulkField) => void;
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

export const PricingFormActions = ({
  pricing, hasUnsavedChanges, onDuplicate, onSaveAsPdf, onUpdate, onArchive,
}: PricingFormActionsProps) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', alignSelf: 'flex-end' }}>
    <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={onDuplicate}>
      Duplicate
    </Button>
    <SaveFirstTooltip active={hasUnsavedChanges}>
      <Button variant="outlined" startIcon={<PictureAsPdfOutlinedIcon />} onClick={onSaveAsPdf} disabled={hasUnsavedChanges}>
        Save as PDF
      </Button>
    </SaveFirstTooltip>
    <SaveFirstTooltip active={hasUnsavedChanges}>
      <Button
        variant="outlined"
        startIcon={<CurrencyExchangeIcon />}
        onClick={() => onUpdate('ex_rate')}
        disabled={hasUnsavedChanges}
      >
        {BULK_FIELD_META.ex_rate.button}
      </Button>
    </SaveFirstTooltip>
    <SaveFirstTooltip active={hasUnsavedChanges}>
      <Button
        variant="outlined"
        startIcon={<PercentIcon />}
        onClick={() => onUpdate('us_tariff_pct')}
        disabled={hasUnsavedChanges}
      >
        {BULK_FIELD_META.us_tariff_pct.button}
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
