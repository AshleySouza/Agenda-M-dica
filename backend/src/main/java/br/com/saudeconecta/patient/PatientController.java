package br.com.saudeconecta.patient;

import br.com.saudeconecta.common.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/patients")
public class PatientController {
    private static final LocalDate OLDEST_BIRTH = LocalDate.of(1900, 1, 1);
    private final PatientRepository patients;
    private final Clock clock;

    PatientController(PatientRepository patients, Clock clock) {
        this.patients = patients;
        this.clock = clock;
    }

    public record PatientRequest(
            @NotBlank(message = "Informe o nome completo.")
            @Size(max = 160, message = "O nome deve ter até 160 caracteres.") String name,
            @NotBlank(message = "Informe o CPF.") String cpf,
            @NotNull(message = "Informe a data de nascimento.") LocalDate birthDate,
            @NotBlank(message = "Informe o telefone.") String phone) {
    }

    /** O CPF completo nunca sai da API. */
    public record PatientResponse(UUID id, String name, String cpf, LocalDate birthDate, String phone,
            LocalDate lastVisit) {
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<PatientResponse> list() {
        return patients.findActiveWithLastVisit().stream()
                .map(row -> toResponse(row.getPatient(), row.getLastVisit()))
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PatientResponse create(@Valid @RequestBody PatientRequest request) {
        String cpf = Cpf.digits(request.cpf());
        String phone = Cpf.digits(request.phone());
        if (!Cpf.isValid(cpf)) {
            throw BusinessException.invalid("CPF inválido. Confira os números digitados.");
        }
        if (request.birthDate().isAfter(LocalDate.now(clock)) || request.birthDate().isBefore(OLDEST_BIRTH)) {
            throw BusinessException.invalid("Data de nascimento inválida.");
        }
        if (phone.length() != 10 && phone.length() != 11) {
            throw BusinessException.invalid("Informe o telefone com DDD.");
        }
        if (patients.existsByCpf(cpf)) {
            throw BusinessException.conflict("Já existe um paciente cadastrado com esse CPF.");
        }
        Patient patient = new Patient(request.name().strip(), cpf, request.birthDate(), phone, clock.instant());
        return toResponse(patients.save(patient), null);
    }

    private PatientResponse toResponse(Patient p, Instant lastVisit) {
        return new PatientResponse(p.getId(), p.getFullName(), Cpf.mask(p.getCpf()), p.getBirthDate(), p.getPhone(),
                lastVisit == null ? null : LocalDate.ofInstant(lastVisit, clock.getZone()));
    }
}
