CREATE TABLE health_unit (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    address VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE specialty (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE professional (
    id UUID PRIMARY KEY,
    full_name VARCHAR(160) NOT NULL,
    cpf VARCHAR(11) NOT NULL UNIQUE,
    council VARCHAR(30) NOT NULL,
    registration_number VARCHAR(30) NOT NULL,
    specialty_id UUID NOT NULL REFERENCES specialty(id),
    health_unit_id UUID NOT NULL REFERENCES health_unit(id),
    consultation_duration_minutes INTEGER NOT NULL DEFAULT 30,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE patient (
    id UUID PRIMARY KEY,
    full_name VARCHAR(160) NOT NULL,
    social_name VARCHAR(160),
    cpf VARCHAR(11) NOT NULL UNIQUE,
    national_health_card VARCHAR(20) UNIQUE,
    birth_date DATE NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(160),
    address VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE appointment (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES patient(id),
    professional_id UUID NOT NULL REFERENCES professional(id),
    health_unit_id UUID NOT NULL REFERENCES health_unit(id),
    appointment_at TIMESTAMPTZ NOT NULL,
    appointment_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_professional_appointment UNIQUE (professional_id, appointment_at)
);

CREATE INDEX idx_appointment_patient_date ON appointment (patient_id, appointment_at);
CREATE INDEX idx_appointment_status_date ON appointment (status, appointment_at);
