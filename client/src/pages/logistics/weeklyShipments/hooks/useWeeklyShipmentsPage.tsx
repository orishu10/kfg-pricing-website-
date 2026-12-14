import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../../context/auth';
import { useToast } from '../../../../components';
import {
  getWeeklyShipments, deleteWeeklyShipment, updateWeeklyShipment, createWeeklyShipment,
  getShipmentFormats,
  type ShipmentFormat, type WeeklyShipment, type WeeklyShipmentInput,
} from '../../../../api';
import { isInWeek, weekStart } from '../../utils/week';
import { ALL_FIELDS_FORMAT_ID, LAST_FORMAT_STORAGE_KEY } from '../utils/consts';
import { formatUsageCounts } from '../utils/helpers';

type ApplyFileChanges = (shipmentId: string) => Promise<void>;

interface SavedShipment {
  shipment: WeeklyShipment;
  fileError: string;
}

const errorMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { error?: string } } }).response?.data?.error || fallback;

export const useWeeklyShipmentsPage = () => {
  const queryClient = useQueryClient();
  const { username } = useAuth();
  const { showToast } = useToast();
  const [lastUsedFormat, setLastUsedFormat] = useState<string | null>(() =>
    localStorage.getItem(LAST_FORMAT_STORAGE_KEY),
  );
  const [monday, setMonday] = useState(() => weekStart(new Date()));
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [formatPickerOpen, setFormatPickerOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ShipmentFormat | null>(null);
  const [sourceShipment, setSourceShipment] = useState<WeeklyShipment | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const { data: shipments = [], isError } = useQuery({
    queryKey: ['weekly-shipments'],
    queryFn: getWeeklyShipments,
  });

  const { data: formats = [] } = useQuery({
    queryKey: ['shipment-formats'],
    queryFn: getShipmentFormats,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['weekly-shipments'] });

  const closeDialog = () => {
    setDialogOpen(false);
    setSourceShipment(null);
    setIsEdit(false);
    setFormError('');
  };

  const handleSaved = ({ shipment, fileError }: SavedShipment) => {
    invalidate();
    queryClient.invalidateQueries({ queryKey: ['shipment-files', shipment.id] });
    if (shipment.etd) setMonday(weekStart(new Date(shipment.etd)));
    closeDialog();
    if (fileError) {
      setError(`Shipment ${shipment.id} was saved, but some documents could not be updated: ${fileError}`);
      return;
    }
    showToast({ title: `Shipment ${shipment.id} saved` });
  };

  const saveWithFiles = async (save: Promise<WeeklyShipment>, applyFileChanges: ApplyFileChanges) => {
    const shipment = await save;
    try {
      await applyFileChanges(shipment.id);
      return { shipment, fileError: '' };
    } catch (err) {
      return { shipment, fileError: errorMessage(err, 'upload failed') };
    }
  };

  const onFormError = (fallback: string) => (err: unknown) => setFormError(errorMessage(err, fallback));

  const createMutation = useMutation({
    mutationFn: ({ data, applyFileChanges }: { data: WeeklyShipmentInput; applyFileChanges: ApplyFileChanges }) =>
      saveWithFiles(createWeeklyShipment(data), applyFileChanges),
    onSuccess: handleSaved,
    onError: onFormError('Failed to create shipment'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data, applyFileChanges }: { id: string; data: WeeklyShipmentInput; applyFileChanges: ApplyFileChanges }) =>
      saveWithFiles(updateWeeklyShipment(id, data), applyFileChanges),
    onSuccess: handleSaved,
    onError: onFormError('Failed to update shipment'),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id }: { id: string; name: string }) => deleteWeeklyShipment(id),
    onSuccess: (_, { name }) => {
      invalidate();
      showToast({ title: `Shipment ${name} deleted`, variant: 'info' });
    },
    onError: () => setError('Failed to delete shipment'),
  });

  const toggleBookedMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: WeeklyShipmentInput }) => updateWeeklyShipment(id, data),
    onSuccess: invalidate,
    onError: () => setError('Failed to update shipment'),
  });

  const openFormatPicker = () => setFormatPickerOpen(true);

  const formatForShipment = (shipment: WeeklyShipment) =>
    formats.find((candidate) => candidate.id === shipment.format_id) ?? null;

  const pickFormat = (picked: ShipmentFormat | null) => {
    const formatKey = picked ? String(picked.id) : ALL_FIELDS_FORMAT_ID;
    localStorage.setItem(LAST_FORMAT_STORAGE_KEY, formatKey);
    setLastUsedFormat(formatKey);
    setFormatPickerOpen(false);
    setSelectedFormat(picked);
    setSourceShipment(null);
    setIsEdit(false);
    setFormError('');
    setDialogOpen(true);
  };

  const openEdit = (shipment: WeeklyShipment) => {
    setSelectedFormat(formatForShipment(shipment));
    setSourceShipment(shipment);
    setIsEdit(true);
    setFormError('');
    setDialogOpen(true);
  };

  const openDuplicate = (shipment: WeeklyShipment) => {
    setSelectedFormat(formatForShipment(shipment));
    setSourceShipment(shipment);
    setIsEdit(false);
    setFormError('');
    setDialogOpen(true);
  };

  const submitShipment = (payload: WeeklyShipmentInput, applyFileChanges: ApplyFileChanges) => {
    setFormError('');
    setError('');
    if (isEdit && sourceShipment) {
      updateMutation.mutate({
        id: sourceShipment.id, data: { ...payload, updated_by: username ?? '' }, applyFileChanges,
      });
      return;
    }
    createMutation.mutate({
      data: { ...payload, created_by: username ?? '', updated_by: username ?? '' }, applyFileChanges,
    });
  };

  const handleDelete = (shipment: WeeklyShipment) =>
    setDeleteTarget({ id: shipment.id, name: shipment.description || shipment.customer || shipment.id });

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setError('');
    deleteMutation.mutate(deleteTarget);
    setDeleteTarget(null);
  };

  const toggleBooked = (shipment: WeeklyShipment) => {
    setError('');
    toggleBookedMutation.mutate({
      id: shipment.id,
      data: { ...shipment, booked: !shipment.booked, updated_by: username ?? '' },
    });
  };

  const formatUsage = useMemo(() => formatUsageCounts(shipments), [shipments]);

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return shipments
      .filter((shipment) => isInWeek(shipment.etd, monday))
      .filter(
        (shipment) =>
          !query ||
          [
            shipment.con, shipment.customer, shipment.description, shipment.pup,
            shipment.pol, shipment.pod, shipment.vessel, shipment.voyage, shipment.id,
            ...(shipment.suppliers ?? []),
          ].some((value) => (value ?? '').toLowerCase().includes(query)),
      );
  }, [shipments, monday, search]);

  return {
    rows, monday, setMonday, search, setSearch,
    error: error || (isError ? 'Failed to load shipments' : ''),
    formats, formatUsage, lastUsedFormat, formError, formatPickerOpen, setFormatPickerOpen, dialogOpen,
    saving: createMutation.isPending || updateMutation.isPending,
    selectedFormat, sourceShipment, isEdit,
    openFormatPicker, pickFormat, openEdit, openDuplicate, closeDialog, submitShipment,
    deleteTarget, setDeleteTarget, handleDelete, confirmDelete, toggleBooked,
  };
};
