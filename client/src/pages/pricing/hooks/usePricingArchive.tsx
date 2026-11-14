import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../context/auth';
import { useToast } from '../../../components';
import { archivePricings, type Pricing } from '../../../api';

interface ArchiveRequest {
  rows: Pricing[];
  onDone: () => void;
}

export const usePricingArchive = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { username } = useAuth();
  const [request, setRequest] = useState<ArchiveRequest | null>(null);

  const archiveMutation = useMutation({
    mutationFn: (rows: Pricing[]) => archivePricings(rows.map((row) => row.id), username ?? ''),
    onSuccess: ({ archived }) => {
      queryClient.invalidateQueries({ queryKey: ['pricing'] });
      showToast({ title: `${archived} pricing record${archived === 1 ? '' : 's'} archived`, variant: 'info' });
      request?.onDone();
      setRequest(null);
    },
    onError: () => showToast({ title: 'Failed to archive pricing', variant: 'error' }),
  });

  const requestArchive = (rows: Pricing[], onDone: () => void = () => {}) => setRequest({ rows, onDone });

  const confirmArchive = () => {
    if (request) archiveMutation.mutate(request.rows);
  };

  return {
    archiveTargets: request?.rows ?? [],
    requestArchive,
    confirmArchive,
    cancelArchive: () => setRequest(null),
    archiving: archiveMutation.isPending,
  };
};
