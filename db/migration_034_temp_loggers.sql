CREATE TABLE IF NOT EXISTS temp_loggers (
    id              SERIAL       PRIMARY KEY,
    logger_id       VARCHAR(100) NOT NULL,
    expiration_date DATE,
    issued_to       VARCHAR(255),

    created_by      VARCHAR(100),
    updated_by      VARCHAR(100),
    created_at      TIMESTAMP    DEFAULT NOW(),
    updated_at      TIMESTAMP    DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_temp_loggers_logger_id ON temp_loggers(lower(logger_id));

DROP TRIGGER IF EXISTS update_temp_loggers_updated_at ON temp_loggers;
CREATE TRIGGER update_temp_loggers_updated_at
    BEFORE UPDATE ON temp_loggers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
