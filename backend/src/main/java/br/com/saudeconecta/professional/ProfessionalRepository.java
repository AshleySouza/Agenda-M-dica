package br.com.saudeconecta.professional;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProfessionalRepository extends JpaRepository<Professional, UUID> {
    @EntityGraph(attributePaths = {"specialty", "healthUnit"})
    List<Professional> findByActiveTrueOrderByFullName();
}
