import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { pricingLabel } from '../utils/helpers';
import { BULK_PREVIEW_LIMIT } from '../utils/consts';
import { partyLabel } from '../../../utils/format';
import type { Pricing } from '../../../api';

export const PricingRowList = ({ rows }: { rows: Pricing[] }) => {
  const preview = rows.slice(0, BULK_PREVIEW_LIMIT);
  const hidden = rows.length - preview.length;
  return (
    <Box sx={{ border: '1px solid rgba(0,0,0,0.12)', borderRadius: 1, maxHeight: 200, overflowY: 'auto' }}>
      {preview.map((row, index) => (
        <Typography
          key={row.id}
          noWrap
          sx={{
            px: 1.5,
            py: 0.75,
            fontSize: '0.8rem',
            borderBottom: index < preview.length - 1 || hidden > 0 ? '1px solid rgba(0,0,0,0.06)' : 'none',
          }}
        >
          <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{pricingLabel(row)}</Box>
          {' · '}
          {partyLabel(row.customer_short_name, row.customer_name)}
          {row.description ? ` · ${row.description}` : ''}
        </Typography>
      ))}
      {hidden > 0 && (
        <Typography sx={{ px: 1.5, py: 0.75, fontSize: '0.75rem', color: 'text.secondary' }}>and {hidden} more</Typography>
      )}
    </Box>
  );
};
