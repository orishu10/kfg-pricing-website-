import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

interface DuplicateSelectedButtonProps {
  selectedCount: number;
  onDuplicate: () => void;
}

export const DuplicateSelectedButton = ({ selectedCount, onDuplicate }: DuplicateSelectedButtonProps) => (
  <Tooltip title={selectedCount === 1 ? '' : 'Select a single row to duplicate'}>
    <span>
      <Button size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={onDuplicate} disabled={selectedCount !== 1}>
        Duplicate
      </Button>
    </span>
  </Tooltip>
);
