package br.com.saudeconecta.patient;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PatientRepository extends JpaRepository<Patient, UUID> {
    boolean existsByCpf(String cpf);

    interface WithLastVisit {
        Patient getPatient();

        Instant getLastVisit();
    }

    @Query("""
            SELECT p AS patient, (
                SELECT MAX(a.appointmentAt) FROM Appointment a
                WHERE a.patient = p
                  AND a.status = br.com.saudeconecta.appointment.AppointmentStatus.FINISHED
            ) AS lastVisit
            FROM Patient p
            WHERE p.active = true
            ORDER BY p.fullName
            """)
    List<WithLastVisit> findActiveWithLastVisit();
}
