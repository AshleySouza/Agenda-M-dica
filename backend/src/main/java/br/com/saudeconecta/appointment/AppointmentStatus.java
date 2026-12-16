package br.com.saudeconecta.appointment;

import java.util.Set;

public enum AppointmentStatus {
    SCHEDULED, CONFIRMED, WAITING, IN_PROGRESS, FINISHED, CANCELLED;

    public boolean canChangeTo(AppointmentStatus next) {
        return allowed().contains(next);
    }

    private Set<AppointmentStatus> allowed() {
        return switch (this) {
            case SCHEDULED -> Set.of(CONFIRMED, WAITING, CANCELLED);
            case CONFIRMED -> Set.of(WAITING, CANCELLED);
            case WAITING -> Set.of(IN_PROGRESS, CANCELLED);
            case IN_PROGRESS -> Set.of(FINISHED);
            case FINISHED, CANCELLED -> Set.of();
        };
    }
}
