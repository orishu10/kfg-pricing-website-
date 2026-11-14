import { ConfirmDialog } from '../../../components';
import { pricingLabel } from '../utils/helpers';
import { PricingRowList } from './PricingRowList';
import type { Pricing } from '../../../api';

interface PricingArchiveDialogProps {
  rows: Pricing[];
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const PricingArchiveDialog = ({ rows, busy, onConfirm, onCancel }: PricingArchiveDialogProps) => {
  const single = rows.length === 1;
  return (
    <ConfirmDialog
      open={rows.length > 0}
      severity="warning"
      title={single ? 'Archive pricing?' : `Archive ${rows.length} pricing records?`}
      target={single ? pricingLabel(rows[0]) : undefined}
      details={single ? undefined : <PricingRowList rows={rows} />}
      message="Archived pricing is hidden from the list. Turn on “Show archived” to see it again."
      confirmLabel={single ? 'Archive' : `Archive ${rows.length}`}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
};
