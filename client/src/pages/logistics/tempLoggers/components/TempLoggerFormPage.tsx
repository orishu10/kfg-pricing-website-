import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../../../../context/auth';
import { ErrorAlert, LoadingPage } from '../../../../components';
import { SKIP_UNSAVED_PROMPT, useUnsavedWork } from '../../../../hooks/useUnsavedWork';
import { changedFieldCount } from '../../../../utils/forms';
import { FormField, FormPanel, gridSx } from '../../components/form';
import { EMPTY_TEMP_LOGGER, TEMP_LOGGERS_PATH, type TempLoggerForm } from '../utils/consts';
import { tempLoggerToForm } from '../utils/helpers';
import {
  getTempLogger, createTempLogger, updateTempLogger, type TempLoggerInput,
} from '../../../../api';

export const TempLoggerFormPage = () => {
  const { loggerId } = useParams<{ loggerId: string }>();
  const isEdit = !!loggerId;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { username } = useAuth();
  const [error, setError] = useState('');
  const [form, setForm] = useState<TempLoggerForm>(EMPTY_TEMP_LOGGER);

  const loggerQuery = useQuery({
    queryKey: ['tempLogger', loggerId],
    queryFn: () => getTempLogger(loggerId!),
    enabled: isEdit,
  });

  const logger = loggerQuery.data;
  const syncKey = isEdit ? (logger ? `${logger.id}:${logger.updated_at ?? ''}` : null) : '__new__';
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (syncKey && syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    setForm(logger ? tempLoggerToForm(logger) : EMPTY_TEMP_LOGGER);
  }

  const initialForm = logger ? tempLoggerToForm(logger) : EMPTY_TEMP_LOGGER;

  const set = (key: keyof TempLoggerForm) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const onError = (fallback: string) => (err: unknown) => {
    const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error;
    setError(message || fallback);
  };
  const refreshLoggers = () => queryClient.invalidateQueries({ queryKey: ['tempLoggers'] });
  const backToList = () => navigate(TEMP_LOGGERS_PATH, { state: SKIP_UNSAVED_PROMPT });

  const createMutation = useMutation({
    mutationFn: (data: TempLoggerInput) => createTempLogger(data),
    onSuccess: refreshLoggers,
    onError: onError('Failed to create temp logger'),
  });
  const updateMutation = useMutation({
    mutationFn: (data: TempLoggerInput) => updateTempLogger(loggerId!, data),
    onSuccess: refreshLoggers,
    onError: onError('Failed to update temp logger'),
  });

  const save = async () => {
    setError('');
    if (!form.logger_id.trim()) {
      setError('Logger ID is required');
      throw new Error('Logger ID is required');
    }
    const payload: TempLoggerInput = { ...form, updated_by: username ?? '' };
    await (isEdit ? updateMutation : createMutation).mutateAsync(payload);
  };
  useUnsavedWork(changedFieldCount(form, initialForm) > 0, save);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    save().then(backToList, () => undefined);
  };

  if (isEdit && loggerQuery.isLoading) return <LoadingPage />;

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(TEMP_LOGGERS_PATH)} sx={{ textTransform: 'none' }}>
          Temp Loggers
        </Button>
        <Typography variant="h5" fontWeight={800} color="text.primary">
          {isEdit ? `Logger ${logger?.logger_id ?? ''}` : 'New Temp Logger'}
        </Typography>
      </Box>

      <Box sx={{ mb: 2 }}><ErrorAlert message={error} /></Box>

      <FormPanel>
        <Box sx={gridSx(3)}>
          <FormField label="Logger ID" value={form.logger_id} onChange={set('logger_id')} required autoFocus={!isEdit} />
          <FormField label="Expiration Date" type="date" value={form.expiration_date} onChange={set('expiration_date')} />
          <FormField label="Issued To" value={form.issued_to} onChange={set('issued_to')} />
        </Box>
      </FormPanel>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3 }}>
        <Button variant="outlined" onClick={() => navigate(TEMP_LOGGERS_PATH)}>Cancel</Button>
        <Button type="submit" variant="contained" size="large">Save</Button>
      </Box>
    </Box>
  );
};

export default TempLoggerFormPage;
