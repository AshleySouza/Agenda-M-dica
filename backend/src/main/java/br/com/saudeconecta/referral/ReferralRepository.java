package br.com.saudeconecta.referral;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReferralRepository extends JpaRepository<Referral, UUID> {
    @EntityGraph(attributePaths = {"patient", "fromSpecialty", "toSpecialty"})
    List<Referral> findAllByOrderByCreatedAtDesc();
}
