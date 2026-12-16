package br.com.saudeconecta.appointment;

import br.com.saudeconecta.common.Priority;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Transactional
public class AppointmentController {
    private static final DateTimeFormatter HOUR_MINUTE = DateTimeFormatter.ofPattern("HH:mm");
    private final AppointmentService service;
    private final Clock clock;

    AppointmentController(AppointmentService service, Clock clock) {
        this.service = service;
        this.clock = clock;
    }

    public record AppointmentRequest(
            @NotNull(message = "Selecione o paciente.") UUID patientId,
            @NotNull(message = "Selecione o profissional.") UUID professionalId,
            @NotNull(message = "Informe a data.") LocalDate date,
            @NotNull(message = "Selecione o horário.") LocalTime time,
            @NotNull(message = "Informe a prioridade.") Priority priority,
            @Size(max = 500, message = "O motivo deve ter até 500 caracteres.") String reason) {
    }

    public record StatusRequest(@NotNull(message = "Informe o status.") AppointmentStatus status) {
    }

    public record AppointmentResponse(UUID id, LocalDate date, @JsonFormat(pattern = "HH:mm") LocalTime time,
            UUID patientId, String patient, UUID professionalId, String professional, String specialty,
            AppointmentStatus status, Priority priority, String reason, Instant checkedInAt, Instant startedAt,
            Instant finishedAt, Instant updatedAt) {
    }

    @GetMapping("/appointments")
    @Transactional(readOnly = true)
    public List<AppointmentResponse> list(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return toResponses(service.between(from, to));
    }

    @GetMapping("/patients/{id}/appointments")
    @Transactional(readOnly = true)
    public List<AppointmentResponse> history(@PathVariable UUID id) {
        return toResponses(service.history(id));
    }

    @GetMapping("/professionals/{id}/slots")
    @Transactional(readOnly = true)
    public List<String> slots(@PathVariable UUID id, @RequestParam LocalDate date) {
        return service.freeSlots(id, date).stream().map(HOUR_MINUTE::format).toList();
    }

    @PostMapping("/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse create(@Valid @RequestBody AppointmentRequest r) {
        return toResponse(service.schedule(r.patientId(), r.professionalId(), r.date(), r.time(), r.priority(),
                r.reason()));
    }

    @PatchMapping("/appointments/{id}/status")
    public AppointmentResponse changeStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
        return toResponse(service.changeStatus(id, request.status()));
    }

    @GetMapping("/queue")
    @Transactional(readOnly = true)
    public List<AppointmentResponse> queue() {
        return toResponses(service.queue());
    }

    @PostMapping("/queue/next")
    public AppointmentResponse callNext() {
        return toResponse(service.callNext());
    }

    private List<AppointmentResponse> toResponses(List<Appointment> list) {
        return list.stream().map(this::toResponse).toList();
    }

    private AppointmentResponse toResponse(Appointment a) {
        ZonedDateTime at = a.getAppointmentAt().atZone(clock.getZone());
        return new AppointmentResponse(a.getId(), at.toLocalDate(), at.toLocalTime(), a.getPatient().getId(),
                a.getPatient().getFullName(), a.getProfessional().getId(), a.getProfessional().getFullName(),
                a.getProfessional().getSpecialty().getName(), a.getStatus(), a.getPriority(), a.getReason(),
                a.getCheckedInAt(), a.getStartedAt(), a.getFinishedAt(), a.getUpdatedAt());
    }
}
