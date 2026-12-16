package br.com.saudeconecta.auth;

import java.util.List;
import org.springframework.security.core.userdetails.User;

/** Usuário guardado na sessão, com os dados exibidos na tela. */
class LoggedUser extends User {
    private static final long serialVersionUID = 1L;
    private final String fullName;
    private final String jobTitle;

    LoggedUser(AppUser user) {
        super(user.getUsername(), user.getPasswordHash(), user.isActive(), true, true, true, List.of());
        this.fullName = user.getFullName();
        this.jobTitle = user.getJobTitle();
    }

    String getFullName() {
        return fullName;
    }

    String getJobTitle() {
        return jobTitle;
    }
}
