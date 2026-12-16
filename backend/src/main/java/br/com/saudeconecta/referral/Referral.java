package br.com.saudeconecta.referral;

import br.com.saudeconecta.common.Priority;
import br.com.saudeconecta.patient.Patient;
import br.com.saudeconecta.professional.Specialty;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.time.Instant;
import java.util.UUID;

@Entity
public class Referral {
    @Id
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Patient patient;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Specialty fromSpecialty;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Specialty toSpecialty;
    @Enumerated(EnumType.STRING)
    private Priority priority;
    @Enumerated(EnumType.STRING)
    private ReferralStatus status;
    private String reason;
    private Instant createdAt;
    private Instant updatedAt;

    protected Referral() {
    }

    public Referral(Patient patient, Specialty from, Specialty to, Priority priority, String reason, Instant now) {
        this.id = UUID.randomUUID();
        this.patient = patient;
        this.fromSpecialty = from;
        this.toSpecialty = to;
        this.priority = priority;
        this.status = ReferralStatus.REQUESTED;
        this.reason = reason;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void changeStatus(ReferralStatus next, Instant now) {
        status = next;
        updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public Patient getPatient() {
        return patient;
    }

    public Specialty getFromSpecialty() {
        return fromSpecialty;
    }

    public Specialty getToSpecialty() {
        return toSpecialty;
    }

    public Priority getPriority() {
        return priority;
    }

    public ReferralStatus getStatus() {
        return status;
    }

    public String getReason() {
        return reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
