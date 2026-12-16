package br.com.saudeconecta.auth;

import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Confere usuário e senha no banco, com limite de tentativas. */
@Component
class LoginProvider implements AuthenticationProvider {
    private static final int MAX_USERNAME = 60;
    private final DaoAuthenticationProvider database;
    private final LoginAttempts attempts;

    LoginProvider(AppUserRepository users, PasswordEncoder encoder, LoginAttempts attempts) {
        UserDetailsService details = username -> users.findByUsername(AppUser.normalize(username))
                .map(LoggedUser::new)
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado."));
        this.database = new DaoAuthenticationProvider(details);
        this.database.setPasswordEncoder(encoder);
        this.attempts = attempts;
    }

    @Override
    public Authentication authenticate(Authentication login) {
        String username = AppUser.normalize(login.getName());
        if (username.length() > MAX_USERNAME) {
            throw new BadCredentialsException("Usuário inválido.");
        }
        // Vale também para usuários inexistentes, para não revelar quais existem.
        if (attempts.isBlocked(username)) {
            throw new LockedException("Muitas tentativas.");
        }
        try {
            Authentication result = database.authenticate(login);
            attempts.succeeded(username);
            return result;
        } catch (BadCredentialsException ex) {
            attempts.failed(username);
            throw ex;
        }
    }

    @Override
    public boolean supports(Class<?> type) {
        return UsernamePasswordAuthenticationToken.class.isAssignableFrom(type);
    }
}
