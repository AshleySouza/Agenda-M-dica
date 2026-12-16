package br.com.saudeconecta.appointment;

import br.com.saudeconecta.common.BusinessException;
import br.com.saudeconecta.common.Priority;
import br.com.saudeconecta.patient.Patient;
import br.com.saudeconecta.patient.PatientRepository;
import br.com.saudeconecta.professional.Professional;
import br.com.saudeconecta.professional.ProfessionalRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AppointmentService {
    private static final int MAX_RANGE_DAYS = 366;
    private static final Comparator<Appointment> QUEUE_ORDER = Comparator
            .comparing((Appointment a) -> a.getStatus() != AppointmentStatus.IN_PROGRESS)
            .thenComparing(a -> a.getPriority() != Priority.PRIORITY)
            .thenComparing(Appointment::getCheckedInAt);

    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final ProfessionalRepository professionals;
    private final Clock clock;

    AppointmentService(AppointmentRepository appointments, PatientRepository patients,
            ProfessionalRepository professionals, Clock clock) {
        this.appointments = appointments;
        this.patients = patients;
        this.professionals = professionals;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Appointment> between(LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            throw BusinessException.invalid("A data final deve ser igual ou posterior à inicial.");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw BusinessException.invalid("Selecione um período de até um ano.");
        }
        return appointments.findByAppointmentAtGreaterThanEqualAndAppointmentAtLessThanOrderByAppointmentAt(
                startOf(from), startOf(to.plusDays(1)));
    }

    @Transactional(readOnly = true)
    public List<Appointment> history(UUID patientId) {
        return appointments.findTop20ByPatientIdOrderByAppointmentAtDesc(patientId);
    }

    /** Em atendimento primeiro; depois prioridade clínica e ordem de chegada. */
    @Transactional(readOnly = true)
    public List<Appointment> queue() {
        LocalDate today = LocalDate.now(clock);
        return between(today, today).stream()
                .filter(a -> a.getStatus() == AppointmentStatus.WAITING
                        || a.getStatus() == AppointmentStatus.IN_PROGRESS)
                .sorted(QUEUE_ORDER)
                .toList();
    }

    public Appointment callNext() {
        Appointment next = queue().stream()
                .filter(a -> a.getStatus() == AppointmentStatus.WAITING)
                .findFirst()
                .orElseThrow(() -> BusinessException.notFound("Não há pacientes aguardando."));
        next.changeStatus(AppointmentStatus.IN_PROGRESS, clock.instant());
        return next;
    }

    @Transactional(readOnly = true)
    public List<LocalTime> freeSlots(UUID professionalId, LocalDate date) {
        Professional professional = professional(professionalId);
        Set<Instant> busy = between(date, date).stream()
                .filter(a -> a.getProfessional().getId().equals(professionalId))
                .filter(a -> a.getStatus() != AppointmentStatus.CANCELLED)
                .map(Appointment::getAppointmentAt)
                .collect(Collectors.toSet());
        Instant now = clock.instant();
        return professional.slots().stream()
                .filter(time -> at(date, time).isAfter(now) && !busy.contains(at(date, time)))
                .toList();
    }

    public Appointment schedule(UUID patientId, UUID professionalId, LocalDate date, LocalTime time,
            Priority priority, String reason) {
        Patient patient = patients.findById(patientId).filter(Patient::isActive)
                .orElseThrow(() -> BusinessException.notFound("Paciente não encontrado."));
        Professional professional = professional(professionalId);
        Instant at = at(date, time);
        if (!at.isAfter(clock.instant())) {
            throw BusinessException.invalid("Escolha um horário que ainda não passou.");
        }
        if (!professional.slots().contains(time)) {
            throw BusinessException.invalid("Horário fora da agenda do profissional.");
        }
        if (appointments.existsByProfessionalIdAndAppointmentAtAndStatusNot(professionalId, at,
                AppointmentStatus.CANCELLED)) {
            throw BusinessException.conflict("Esse profissional já possui uma consulta nesse horário.");
        }
        if (appointments.existsByPatientIdAndAppointmentAtAndStatusNot(patientId, at, AppointmentStatus.CANCELLED)) {
            throw BusinessException.conflict("Esse paciente já possui uma consulta nesse horário.");
        }
        String cleanReason = reason == null || reason.isBlank() ? null : reason.strip();
        return appointments.save(new Appointment(patient, professional, at, priority, cleanReason, clock.instant()));
    }

    public Appointment changeStatus(UUID id, AppointmentStatus status) {
        Appointment appointment = appointments.findById(id)
                .orElseThrow(() -> BusinessException.notFound("Consulta não encontrada."));
        LocalDate date = LocalDate.ofInstant(appointment.getAppointmentAt(), clock.getZone());
        if (status == AppointmentStatus.WAITING && !date.equals(LocalDate.now(clock))) {
            throw BusinessException.invalid("A chegada só pode ser registrada no dia da consulta.");
        }
        appointment.changeStatus(status, clock.instant());
        return appointment;
    }

    private Professional professional(UUID id) {
        return professionals.findById(id).filter(Professional::isActive)
                .orElseThrow(() -> BusinessException.notFound("Profissional não encontrado."));
    }

    private Instant startOf(LocalDate date) {
        return date.atStartOfDay(clock.getZone()).toInstant();
    }

    private Instant at(LocalDate date, LocalTime time) {
        return date.atTime(time).atZone(clock.getZone()).toInstant();
    }
}
