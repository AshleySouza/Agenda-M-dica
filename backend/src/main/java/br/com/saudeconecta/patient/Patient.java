package br.com.saudeconecta.patient;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
public class Patient {
    @Id
    private UUID id;
    private String fullName;
    private String cpf;
    private LocalDate birthDate;
    private String phone;
    private boolean active;
    private Instant createdAt;
    private Instant updatedAt;

    protected Patient() {
    }

    public Patient(String fullName, String cpf, LocalDate birthDate, String phone, Instant now) {
        this.id = UUID.randomUUID();
        this.fullName = fullName;
        this.cpf = cpf;
        this.birthDate = birthDate;
        this.phone = phone;
        this.active = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getCpf() {
        return cpf;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public String getPhone() {
        return phone;
    }

    public boolean isActive() {
        return active;
    }
}
