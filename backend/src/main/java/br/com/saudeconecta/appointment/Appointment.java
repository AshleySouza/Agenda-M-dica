package br.com.saudeconecta.appointment;

import br.com.saudeconecta.common.BusinessException;
import br.com.saudeconecta.common.Priority;
import br.com.saudeconecta.patient.Patient;
import br.com.saudeconecta.professional.HealthUnit;
import br.com.saudeconecta.professional.Professional;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
public class Appointment {
    @Id
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Patient patient;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Professional professional;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private HealthUnit healthUnit;
    private Instant appointmentAt;
    private String appointmentType;
    @Enumerated(EnumType.STRING)
    private AppointmentStatus status;
    @Enumerated(EnumType.STRING)
    private Priority priority;
    private String reason;
    private Instant checkedInAt;
    private Instant startedAt;
    private Instant finishedAt;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private Long version;

    protected Appointment() {
    }

    public Appointment(Patient patient, Professional professional, Instant appointmentAt, Priority priority,
            String reason, Instant now) {
        this.id = UUID.randomUUID();
        this.patient = patient;
        this.professional = professional;
        this.healthUnit = professional.getHealthUnit();
        this.appointmentAt = appointmentAt;
        this.appointmentType = "CONSULTATION";
        this.status = AppointmentStatus.SCHEDULED;
        this.priority = priority;
        this.reason = reason;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void changeStatus(AppointmentStatus next, Instant now) {
        if (!status.canChangeTo(next)) {
            throw BusinessException.conflict("Essa mudança não é permitida na situação atual da consulta.");
        }
        status = next;
        updatedAt = now;
        switch (next) {
            case WAITING -> checkedInAt = now;
            case IN_PROGRESS -> startedAt = now;
            case FINISHED -> finishedAt = now;
            default -> { }
        }
    }

    public UUID getId() {
        return id;
    }

    public Patient getPatient() {
        return patient;
    }

    public Professional getProfessional() {
        return professional;
    }

    public Instant getAppointmentAt() {
        return appointmentAt;
    }

    public AppointmentStatus getStatus() {
        return status;
    }

    public Priority getPriority() {
        return priority;
    }

    public String getReason() {
        return reason;
    }

    public Instant getCheckedInAt() {
        return checkedInAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
