package br.com.saudeconecta.professional;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.util.UUID;

@Entity
public class Specialty {
    @Id
    private UUID id;
    private String name;
    private boolean active;

    protected Specialty() {
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }
}
