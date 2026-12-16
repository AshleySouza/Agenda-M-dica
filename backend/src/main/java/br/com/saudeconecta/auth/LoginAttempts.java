package br.com.saudeconecta.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/** Bloqueia um nome de usuário por alguns minutos após várias senhas erradas. */
@Component
class LoginAttempts {
    static final int MAX_FAILURES = 5;
    static final Duration BLOCK = Duration.ofMinutes(5);

    private record Failures(int count, Instant expiresAt) {
    }

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    LoginAttempts(Clock clock) {
        this.clock = clock;
    }

    boolean isBlocked(String username) {
        Failures current = failures.get(username);
        return current != null && current.count() >= MAX_FAILURES && clock.instant().isBefore(current.expiresAt());
    }

    void failed(String username) {
        Instant now = clock.instant();
        failures.values().removeIf(f -> !now.isBefore(f.expiresAt()));
        failures.merge(username, new Failures(1, now.plus(BLOCK)),
                (old, first) -> new Failures(old.count() + 1, first.expiresAt()));
    }

    void succeeded(String username) {
        failures.remove(username);
    }
}
