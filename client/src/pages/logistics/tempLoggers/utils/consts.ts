export const TEMP_LOGGER_KEYS = ['logger_id', 'expiration_date', 'issued_to'] as const;

export type TempLoggerForm = Record<(typeof TEMP_LOGGER_KEYS)[number], string>;

export const EMPTY_TEMP_LOGGER: TempLoggerForm =
  Object.fromEntries(TEMP_LOGGER_KEYS.map((key) => [key, ''])) as TempLoggerForm;

export const LOGGER_EXPIRY_WARNING_DAYS = 30;

export const TEMP_LOGGERS_PATH = '/logistics/temp-loggers';
