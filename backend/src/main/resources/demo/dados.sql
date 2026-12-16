-- Dados fictícios. Datas são relativas ao dia da primeira execução.
INSERT INTO health_unit (id, name, code, address) VALUES
    ('10000000-0000-0000-0000-000000000001', 'UBS Jardim Aurora', 'UBS-001', 'Rua das Acácias, 120');

INSERT INTO specialty (id, name) VALUES
    ('20000000-0000-0000-0000-000000000001', 'Clínica geral'),
    ('20000000-0000-0000-0000-000000000002', 'Pediatria'),
    ('20000000-0000-0000-0000-000000000003', 'Cardiologia'),
    ('20000000-0000-0000-0000-000000000004', 'Enfermagem'),
    ('20000000-0000-0000-0000-000000000005', 'Ortopedia'),
    ('20000000-0000-0000-0000-000000000006', 'Dermatologia');

INSERT INTO professional (id, full_name, cpf, council, registration_number, specialty_id, health_unit_id,
                          consultation_duration_minutes, shift_start, shift_end) VALUES
    ('30000000-0000-0000-0000-000000000000', 'Dra. Helena Costa', '00000000001', 'CRM', '184.290',
     '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 40, '08:00', '16:00'),
    ('30000000-0000-0000-0000-000000000001', 'Dr. Rafael Mendes', '00000000002', 'CRM', '205.114',
     '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 40, '08:00', '14:00'),
    ('30000000-0000-0000-0000-000000000002', 'Dr. André Tavares', '00000000003', 'CRM', '197.603',
     '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 40, '08:00', '14:00'),
    ('30000000-0000-0000-0000-000000000003', 'Camila Nogueira', '00000000004', 'COREN', '592.318',
     '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 40, '07:00', '13:00');

INSERT INTO patient (id, full_name, cpf, birth_date, phone) VALUES
    ('40000000-0000-0000-0000-000000000000', 'Mariana Alves', '11148291024', '1989-06-14', '11984521930'),
    ('40000000-0000-0000-0000-000000000001', 'Carlos Eduardo Lima', '22273165005', '2016-11-02', '11973214480'),
    ('40000000-0000-0000-0000-000000000002', 'Joana Martins', '33325614051', '1978-03-23', '11966120038'),
    ('40000000-0000-0000-0000-000000000003', 'Paulo Henrique Souza', '44491732019', '1963-08-09', '11954182274'),
    ('40000000-0000-0000-0000-000000000004', 'Ana Beatriz Nunes', '55560488003', '1995-01-30', '11989013376'),
    ('40000000-0000-0000-0000-000000000005', 'José Roberto Silva', '66631847095', '1971-05-17', '11977405512');

-- Histórico dos últimos 30 dias úteis e agenda dos próximos 7 dias.
INSERT INTO appointment (id, patient_id, professional_id, health_unit_id, appointment_at, appointment_type, status,
                         priority, checked_in_at, started_at, finished_at, created_at, updated_at)
SELECT gen_random_uuid(),
       ('40000000-0000-0000-0000-00000000000' || ((d + p.n + s + 60) % 6))::uuid,
       p.id, p.health_unit_id, t.at, 'CONSULTATION', t.status,
       CASE WHEN (d + s + 60) % 5 = 0 THEN 'PRIORITY' ELSE 'NORMAL' END,
       CASE WHEN t.status = 'FINISHED' THEN t.at - INTERVAL '10 minutes' END,
       CASE WHEN t.status = 'FINISHED' THEN t.at + ((d + s + 60) % 15) * INTERVAL '1 minute' END,
       CASE WHEN t.status = 'FINISHED' THEN t.at + INTERVAL '35 minutes' END,
       LEAST(t.at, NOW()) - INTERVAL '3 days',
       CASE WHEN d < 0 THEN t.at + INTERVAL '35 minutes' ELSE NOW() - INTERVAL '3 days' END
FROM generate_series(-30, 7) AS d
CROSS JOIN (SELECT *, (right(id::text, 1))::int AS n FROM professional) AS p
CROSS JOIN generate_series(0, 8) AS s
CROSS JOIN LATERAL (
    SELECT (CURRENT_DATE + d + p.shift_start)::timestamptz + s * INTERVAL '40 minutes' AS at,
           CASE WHEN d < 0 THEN CASE WHEN (d * 7 + s * 3 + p.n + 330) % 11 = 0 THEN 'CANCELLED' ELSE 'FINISHED' END
                ELSE CASE WHEN (d + s) % 2 = 0 THEN 'CONFIRMED' ELSE 'SCHEDULED' END END AS status
) AS t
WHERE d <> 0
  AND EXTRACT(ISODOW FROM CURRENT_DATE + d) <= 5
  AND (d + s * 2 + p.n + 60) % (CASE WHEN d < 0 THEN 3 ELSE 4 END) = 0;

-- Agenda de hoje, com pacientes em cada etapa do atendimento.
INSERT INTO appointment (id, patient_id, professional_id, health_unit_id, appointment_at, appointment_type, status,
                         priority, reason, checked_in_at, started_at, finished_at, created_at, updated_at)
SELECT gen_random_uuid(), ('40000000-0000-0000-0000-00000000000' || v.patient)::uuid,
       ('30000000-0000-0000-0000-00000000000' || v.professional)::uuid, '10000000-0000-0000-0000-000000000001',
       (CURRENT_DATE + v.at::time)::timestamptz, 'CONSULTATION', v.status, v.priority, v.reason,
       NOW() - v.checked_in * INTERVAL '1 minute', NOW() - v.started * INTERVAL '1 minute',
       NOW() - v.finished * INTERVAL '1 minute', NOW() - INTERVAL '2 days',
       NOW() - COALESCE(v.finished, v.started, v.checked_in, 180) * INTERVAL '1 minute'
FROM (VALUES
    (0, 0, '08:00', 'FINISHED',    'NORMAL',   'Consulta de rotina', 75, 60, 32),
    (3, 2, '08:00', 'IN_PROGRESS', 'NORMAL',   'Acompanhamento de pressão arterial', 40, 14, NULL),
    (1, 1, '08:40', 'WAITING',     'PRIORITY', 'Febre há dois dias', 18, NULL, NULL),
    (2, 0, '09:20', 'WAITING',     'NORMAL',   NULL, 26, NULL, NULL),
    (5, 0, '10:00', 'CONFIRMED',   'NORMAL',   NULL, NULL, NULL, NULL),
    (4, 2, '10:40', 'SCHEDULED',   'PRIORITY', 'Retorno com exames', NULL, NULL, NULL),
    (0, 3, '11:00', 'SCHEDULED',   'NORMAL',   'Curativo', NULL, NULL, NULL)
) AS v(patient, professional, at, status, priority, reason, checked_in, started, finished);

INSERT INTO referral (id, patient_id, from_specialty_id, to_specialty_id, priority, status, reason, created_at, updated_at) VALUES
    (gen_random_uuid(), '40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001',
     '20000000-0000-0000-0000-000000000003', 'PRIORITY', 'IN_REVIEW', 'Palpitações frequentes', NOW() - INTERVAL '2 days', NOW() - INTERVAL '50 minutes'),
    (gen_random_uuid(), '40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003',
     '20000000-0000-0000-0000-000000000005', 'NORMAL', 'AUTHORIZED', 'Dor no joelho', NOW() - INTERVAL '6 days', NOW() - INTERVAL '1 day'),
    (gen_random_uuid(), '40000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000001',
     '20000000-0000-0000-0000-000000000006', 'NORMAL', 'REQUESTED', 'Avaliação de manchas na pele', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');
