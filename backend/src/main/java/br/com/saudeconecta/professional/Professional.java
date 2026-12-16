package br.com.saudeconecta.professional;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
public class Professional {
    @Id
    private UUID id;
    private String fullName;
    private String council;
    private String registrationNumber;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Specialty specialty;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private HealthUnit healthUnit;
    private int consultationDurationMinutes;
    private LocalTime shiftStart;
    private LocalTime shiftEnd;
    private boolean active;

    protected Professional() {
    }

    /** Horários de início possíveis na jornada, considerando a duração da consulta. */
    public List<LocalTime> slots() {
        return slots(shiftStart, shiftEnd, consultationDurationMinutes);
    }

    static List<LocalTime> slots(LocalTime start, LocalTime end, int minutes) {
        List<LocalTime> slots = new ArrayList<>();
        int last = end.toSecondOfDay() / 60 - minutes;
        for (int minute = start.toSecondOfDay() / 60; minute <= last; minute += minutes) {
            slots.add(LocalTime.ofSecondOfDay(minute * 60L));
        }
        return slots;
    }

    public UUID getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getRegistration() {
        return council + " " + registrationNumber;
    }

    public Specialty getSpecialty() {
        return specialty;
    }

    public HealthUnit getHealthUnit() {
        return healthUnit;
    }

    public LocalTime getShiftStart() {
        return shiftStart;
    }

    public LocalTime getShiftEnd() {
        return shiftEnd;
    }

    public boolean isActive() {
        return active;
    }
}
