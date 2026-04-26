CREATE TABLE contractors (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE,
    created_by VARCHAR(100) NOT NULL DEFAULT 'system',
    updated_by VARCHAR(100)
);

CREATE TABLE bank_statements (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    statement_date   DATE NOT NULL,
    statement_number VARCHAR(50) NOT NULL,
    currency         VARCHAR(3) NOT NULL,
    iban             VARCHAR(34) NOT NULL,
    balance_opening  NUMERIC(19,4) NOT NULL,
    balance_closing  NUMERIC(19,4) NOT NULL,
    notes            TEXT,
    status           VARCHAR(1) NOT NULL CHECK (status IN ('W', 'Z', 'X')) DEFAULT 'W',
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE,
    created_by       VARCHAR(100) NOT NULL DEFAULT 'system',
    updated_by       VARCHAR(100)
);

CREATE TABLE statement_items (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    statement_id     BIGINT NOT NULL REFERENCES bank_statements(id),
    contractor_id    BIGINT NOT NULL REFERENCES contractors(id),
    item_number      INT NOT NULL,
    type             VARCHAR(1) NOT NULL CHECK (type IN ('W', 'Y')),
    amount           NUMERIC(19,4) NOT NULL,
    title            VARCHAR(500) NOT NULL,
    transaction_date DATE NOT NULL,
    booking_date     DATE NOT NULL,
    entry_date       DATE NOT NULL,
    status           VARCHAR(1) NOT NULL CHECK (status IN ('W', 'Z', 'X')) DEFAULT 'W',
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP WITH TIME ZONE,
    created_by       VARCHAR(100) NOT NULL DEFAULT 'system',
    updated_by       VARCHAR(100)
);
