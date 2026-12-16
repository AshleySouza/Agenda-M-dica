package br.com.saudeconecta.appointment;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {
    @EntityGraph(attributePaths = {"patient", "professional", "professional.specialty"})
    List<Appointment> findByAppointmentAtGreaterThanEqualAndAppointmentAtLessThanOrderByAppointmentAt(
            Instant start, Instant end);

    @EntityGraph(attributePaths = {"patient", "professional", "professional.specialty"})
    List<Appointment> findTop20ByPatientIdOrderByAppointmentAtDesc(UUID patientId);

    boolean existsByProfessionalIdAndAppointmentAtAndStatusNot(UUID professionalId, Instant at,
            AppointmentStatus status);

    boolean existsByPatientIdAndAppointmentAtAndStatusNot(UUID patientId, Instant at, AppointmentStatus status);
}
