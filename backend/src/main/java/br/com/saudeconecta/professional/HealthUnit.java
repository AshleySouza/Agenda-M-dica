package br.com.saudeconecta.professional;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.util.UUID;

@Entity
public class HealthUnit {
    @Id
    private UUID id;
    private String name;

    protected HealthUnit() {
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }
}
