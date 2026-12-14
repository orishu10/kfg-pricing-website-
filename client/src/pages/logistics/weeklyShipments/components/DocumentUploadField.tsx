import Box from '@mui/material/Box';
import { FileField } from '../../components/form';
import { ROUTE_FILE_ACCEPT } from '../../routes/utils/consts';
import type { DocumentFileEntry } from '../utils/helpers';

interface DocumentUploadFieldProps {
  label: string;
  multiple: boolean;
  entries: DocumentFileEntry[];
  onAdd: (file: File) => void;
  onRemove: (entry: DocumentFileEntry) => void;
  onOpen: (entry: DocumentFileEntry) => void;
}

export const DocumentUploadField = ({ label, multiple, entries, onAdd, onRemove, onOpen }: DocumentUploadFieldProps) => {
  const showPicker = multiple || entries.length === 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      {entries.map((entry, index) => (
        <FileField
          key={entry.key}
          label={index === 0 ? label : undefined}
          fileName={entry.name}
          hint={entry.pendingId ? 'Uploads when you save' : undefined}
          onSelect={onAdd}
          onOpen={entry.savedId != null ? () => onOpen(entry) : undefined}
          onRemove={() => onRemove(entry)}
        />
      ))}
      {showPicker && (
        <FileField
          label={entries.length === 0 ? label : undefined}
          fileName={null}
          accept={ROUTE_FILE_ACCEPT}
          emptyLabel={entries.length > 0 ? 'Add another file' : 'Upload a file'}
          onSelect={onAdd}
          onRemove={() => undefined}
        />
      )}
    </Box>
  );
};
