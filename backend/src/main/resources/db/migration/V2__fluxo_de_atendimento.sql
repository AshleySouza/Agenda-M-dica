-- Jornada do profissional, usada para calcular os horários disponíveis.
ALTER TABLE professional ADD COLUMN shift_start TIME NOT NULL DEFAULT '08:00';
ALTER TABLE professional ADD COLUMN shift_end TIME NOT NULL DEFAULT '17:00';
ALTER TABLE professional ADD CONSTRAINT ck_professional_shift CHECK (shift_end > shift_start);
ALTER TABLE professional ADD CONSTRAINT ck_professional_duration CHECK (consultation_duration_minutes > 0);

-- Marcos do atendimento, usados na fila e nos indicadores.
ALTER TABLE appointment ADD COLUMN checked_in_at TIMESTAMPTZ;
ALTER TABLE appointment ADD COLUMN started_at TIMESTAMPTZ;
ALTER TABLE appointment ADD COLUMN finished_at TIMESTAMPTZ;
ALTER TABLE appointment ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

-- Uma consulta cancelada não pode continuar bloqueando o horário.
ALTER TABLE appointment DROP CONSTRAINT uq_professional_appointment;
CREATE UNIQUE INDEX uq_professional_active_appointment
    ON appointment (professional_id, appointment_at) WHERE status <> 'CANCELLED';
CREATE UNIQUE INDEX uq_patient_active_appointment
    ON appointment (patient_id, appointment_at) WHERE status <> 'CANCELLED';

CREATE TABLE referral (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES patient(id),
    from_specialty_id UUID NOT NULL REFERENCES specialty(id),
    to_specialty_id UUID NOT NULL REFERENCES specialty(id),
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_referral_specialties CHECK (from_specialty_id <> to_specialty_id)
);
CREATE INDEX idx_referral_status ON referral (status, created_at);
