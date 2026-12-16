package br.com.saudeconecta.auth;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Locale;
import java.util.UUID;

/** Pessoa que pode entrar no sistema. */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id
    private UUID id;
    private String username;
    private String fullName;
    private String jobTitle;
    private String passwordHash;
    private boolean active;

    protected AppUser() {
    }

    AppUser(String username, String fullName, String jobTitle, String passwordHash) {
        this.id = UUID.randomUUID();
        this.username = normalize(username);
        this.fullName = fullName;
        this.jobTitle = jobTitle;
        this.passwordHash = passwordHash;
        this.active = true;
    }

    /** O nome de usuário não diferencia maiúsculas de minúsculas. */
    static String normalize(String username) {
        return username.strip().toLowerCase(Locale.ROOT);
    }

    void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    String getUsername() {
        return username;
    }

    String getFullName() {
        return fullName;
    }

    String getJobTitle() {
        return jobTitle;
    }

    String getPasswordHash() {
        return passwordHash;
    }

    boolean isActive() {
        return active;
    }
}
