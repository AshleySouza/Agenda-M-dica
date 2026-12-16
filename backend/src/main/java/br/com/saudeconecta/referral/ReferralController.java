package br.com.saudeconecta.referral;

import br.com.saudeconecta.common.BusinessException;
import br.com.saudeconecta.common.Priority;
import br.com.saudeconecta.patient.Patient;
import br.com.saudeconecta.patient.PatientRepository;
import br.com.saudeconecta.professional.Specialty;
import br.com.saudeconecta.professional.SpecialtyRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/referrals")
@Transactional
public class ReferralController {
    private final ReferralRepository referrals;
    private final PatientRepository patients;
    private final SpecialtyRepository specialties;
    private final Clock clock;

    ReferralController(ReferralRepository referrals, PatientRepository patients, SpecialtyRepository specialties,
            Clock clock) {
        this.referrals = referrals;
        this.patients = patients;
        this.specialties = specialties;
        this.clock = clock;
    }

    public record ReferralRequest(
            @NotNull(message = "Selecione o paciente.") UUID patientId,
            @NotNull(message = "Selecione a especialidade de origem.") UUID fromSpecialtyId,
            @NotNull(message = "Selecione a especialidade de destino.") UUID toSpecialtyId,
            @NotNull(message = "Informe a prioridade.") Priority priority,
            @Size(max = 500, message = "O motivo deve ter até 500 caracteres.") String reason) {
    }

    public record StatusRequest(@NotNull(message = "Informe o status.") ReferralStatus status) {
    }

    public record ReferralResponse(UUID id, String patient, String from, String to, Priority priority,
            ReferralStatus status, String reason, Instant createdAt, Instant updatedAt) {
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ReferralResponse> list() {
        return referrals.findAllByOrderByCreatedAtDesc().stream().map(this::toResponse).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReferralResponse create(@Valid @RequestBody ReferralRequest request) {
        if (request.fromSpecialtyId().equals(request.toSpecialtyId())) {
            throw BusinessException.invalid("A especialidade de destino deve ser diferente da origem.");
        }
        Patient patient = patients.findById(request.patientId()).filter(Patient::isActive)
                .orElseThrow(() -> BusinessException.notFound("Paciente não encontrado."));
        String reason = request.reason() == null || request.reason().isBlank() ? null : request.reason().strip();
        return toResponse(referrals.save(new Referral(patient, specialty(request.fromSpecialtyId()),
                specialty(request.toSpecialtyId()), request.priority(), reason, clock.instant())));
    }

    @PatchMapping("/{id}/status")
    public ReferralResponse changeStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
        Referral referral = referrals.findById(id)
                .orElseThrow(() -> BusinessException.notFound("Encaminhamento não encontrado."));
        referral.changeStatus(request.status(), clock.instant());
        return toResponse(referral);
    }

    private Specialty specialty(UUID id) {
        return specialties.findById(id)
                .orElseThrow(() -> BusinessException.notFound("Especialidade não encontrada."));
    }

    private ReferralResponse toResponse(Referral r) {
        return new ReferralResponse(r.getId(), r.getPatient().getFullName(), r.getFromSpecialty().getName(),
                r.getToSpecialty().getName(), r.getPriority(), r.getStatus(), r.getReason(), r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
