CREATE TABLE app_metadata
(
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    key        VARCHAR(255)              NOT NULL UNIQUE,
    value      VARCHAR(1000)             NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO app_metadata (key, value)
VALUES ('version', '0.0.1-SNAPSHOT');
