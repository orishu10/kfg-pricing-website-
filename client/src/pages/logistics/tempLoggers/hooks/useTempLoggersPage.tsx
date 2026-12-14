import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getTempLoggers, deleteTempLogger, type TempLogger } from '../../../../api';
import { matchesLoggerSearch } from '../utils/helpers';

export const useTempLoggersPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TempLogger | null>(null);

  const { data: loggers = [], isError } = useQuery({
    queryKey: ['tempLoggers'],
    queryFn: getTempLoggers,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTempLogger,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tempLoggers'] }),
    onError: () => setError('Failed to delete temp logger'),
  });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setError('');
    deleteMutation.mutate(deleteTarget.id);
    setDeleteTarget(null);
  };

  const rows = useMemo(
    () => loggers.filter((logger) => matchesLoggerSearch(logger, search)),
    [loggers, search],
  );

  return {
    rows, search, setSearch,
    error: error || (isError ? 'Failed to load temp loggers' : ''),
    deleteTarget, setDeleteTarget, confirmDelete,
  };
};
