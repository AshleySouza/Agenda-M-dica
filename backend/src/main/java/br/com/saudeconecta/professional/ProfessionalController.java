package br.com.saudeconecta.professional;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
public class ProfessionalController {
    private final ProfessionalRepository professionals;
    private final SpecialtyRepository specialties;

    ProfessionalController(ProfessionalRepository professionals, SpecialtyRepository specialties) {
        this.professionals = professionals;
        this.specialties = specialties;
    }

    public record SpecialtyResponse(UUID id, String name) {
    }

    public record ProfessionalResponse(UUID id, String name, String registration, String specialty, String unit,
            @JsonFormat(pattern = "HH:mm") LocalTime shiftStart,
            @JsonFormat(pattern = "HH:mm") LocalTime shiftEnd, int slotsPerDay) {
    }

    @GetMapping("/professionals")
    public List<ProfessionalResponse> professionals() {
        return professionals.findByActiveTrueOrderByFullName().stream()
                .map(p -> new ProfessionalResponse(p.getId(), p.getFullName(), p.getRegistration(),
                        p.getSpecialty().getName(), p.getHealthUnit().getName(), p.getShiftStart(),
                        p.getShiftEnd(), p.slots().size()))
                .toList();
    }

    @GetMapping("/specialties")
    public List<SpecialtyResponse> specialties() {
        return specialties.findByActiveTrueOrderByName().stream()
                .map(s -> new SpecialtyResponse(s.getId(), s.getName()))
                .toList();
    }
}
