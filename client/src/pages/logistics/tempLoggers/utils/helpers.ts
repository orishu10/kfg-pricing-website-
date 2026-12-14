import { EMPTY_TEMP_LOGGER, LOGGER_EXPIRY_WARNING_DAYS, TEMP_LOGGER_KEYS, type TempLoggerForm } from './consts';
import { EXPIRY_CHIP_STYLES } from '../../routes/utils/consts';
import { daysUntil } from '../../routes/utils/helpers';
import type { TempLogger } from '../../../../api';

export const tempLoggerToForm = (logger: TempLogger): TempLoggerForm => {
  const form = { ...EMPTY_TEMP_LOGGER };
  TEMP_LOGGER_KEYS.forEach((key) => {
    const value = logger[key];
    form[key] = value == null ? '' : String(value);
  });
  form.expiration_date = form.expiration_date.slice(0, 10);
  return form;
};

export const loggerExpiryChip = (expirationDate: string | null) => {
  const days = daysUntil(expirationDate);
  if (days == null || days > LOGGER_EXPIRY_WARNING_DAYS) return null;
  if (days < 0) return { label: 'Expired', styles: EXPIRY_CHIP_STYLES.expired };
  if (days === 0) return { label: 'Expires today', styles: EXPIRY_CHIP_STYLES.urgent };
  return { label: `${days}d left`, styles: EXPIRY_CHIP_STYLES.soon };
};

export const matchesLoggerSearch = (logger: TempLogger, query: string) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return [logger.logger_id, logger.issued_to].some((value) => (value ?? '').toLowerCase().includes(normalized));
};
