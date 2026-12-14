import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { useTempLoggersPage } from './hooks/useTempLoggersPage';
import { ConfirmDialog, DataTable, ErrorAlert, type Column } from '../../../components';
import { fmtDate } from '../../pricing/utils/helpers';
import { loggerExpiryChip } from './utils/helpers';
import { TEMP_LOGGERS_PATH } from './utils/consts';
import type { TempLogger } from '../../../api';

const ExpirationCell = ({ logger }: { logger: TempLogger }) => {
  const chip = loggerExpiryChip(logger.expiration_date);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {fmtDate(logger.expiration_date)}
      {chip && (
        <Chip size="small" label={chip.label} sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, ...chip.styles }} />
      )}
    </Box>
  );
};

const columns: Column<TempLogger>[] = [
  { key: 'logger_id', label: 'Logger ID', mono: true, sortable: true, render: (r) => r.logger_id },
  {
    key: 'expiration_date',
    label: 'Expiration Date',
    sortable: true,
    value: (r) => r.expiration_date,
    render: (r) => <ExpirationCell logger={r} />,
  },
  { key: 'issued_to', label: 'Issued To', sortable: true, render: (r) => r.issued_to ?? '' },
];

export const TempLoggersPage = () => {
  const navigate = useNavigate();
  const { rows, search, setSearch, error, deleteTarget, setDeleteTarget, confirmDelete } = useTempLoggersPage();

  return (
    <>
      <ErrorAlert message={error} />

      <DataTable
        title="Temp Loggers"
        exportFileName="temp-loggers"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by logger ID or issued to…"
        onAdd={() => navigate(`${TEMP_LOGGERS_PATH}/new`)}
        disableFilters
        columns={columns}
        rows={rows}
        getRowId={(r) => String(r.id)}
        onRowClick={(r) => navigate(`${TEMP_LOGGERS_PATH}/${r.id}`)}
        onEdit={(r) => navigate(`${TEMP_LOGGERS_PATH}/${r.id}`)}
        onDelete={setDeleteTarget}
        emptyMessage="No temp loggers yet."
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete temp logger?"
        message={`Delete logger "${deleteTarget?.logger_id}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};

export default TempLoggersPage;
