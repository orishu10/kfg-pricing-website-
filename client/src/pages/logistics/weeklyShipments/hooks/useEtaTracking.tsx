import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checkShipmentEta, getShipmentEtaChanges, type WeeklyShipment } from '../../../../api';

export const useEtaTracking = (source: WeeklyShipment) => {
  const queryClient = useQueryClient();
  const [shipment, setShipment] = useState(source);
  const [error, setError] = useState('');

  const changesQueryKey = ['weekly-shipment-eta-changes', source.id];

  const { data: changes = [] } = useQuery({
    queryKey: changesQueryKey,
    queryFn: () => getShipmentEtaChanges(source.id),
  });

  const checkMutation = useMutation({
    mutationFn: () => checkShipmentEta(source.id),
    onMutate: () => setError(''),
    onSuccess: (response) => {
      setShipment(response.shipment);
      queryClient.invalidateQueries({ queryKey: ['weekly-shipments'] });
      queryClient.invalidateQueries({ queryKey: changesQueryKey });
    },
    onError: () => setError('Failed to check ETA'),
  });

  return {
    shipment,
    changes,
    error,
    checking: checkMutation.isPending,
    checkNow: () => checkMutation.mutate(),
  };
};
