package br.com.saudeconecta.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cria o primeiro usuário. Quando APP_ADMIN_PASSWORD é informada, ela também redefine a senha de um
 * usuário que já existe.
 */
@Component
class AdminUserLoader implements ApplicationRunner {
    static final String DEMO_PASSWORD = "saude123";
    private static final Logger log = LoggerFactory.getLogger(AdminUserLoader.class);
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final String username;
    private final String name;
    private final String password;
    private final boolean demo;
    private volatile boolean demoAccess;

    AdminUserLoader(AppUserRepository users, PasswordEncoder encoder,
            @Value("${app.admin.username}") String username, @Value("${app.admin.name}") String name,
            @Value("${app.admin.password}") String password, @Value("${app.demo-data}") boolean demo) {
        this.users = users;
        this.encoder = encoder;
        this.username = AppUser.normalize(username);
        this.name = name;
        this.password = password;
        this.demo = demo;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        prepareUser();
        demoAccess = demo && users.findByUsername(username)
                .filter(user -> user.isActive() && encoder.matches(DEMO_PASSWORD, user.getPasswordHash()))
                .isPresent();
    }

    /** Verdadeiro só enquanto a senha de demonstração, que é pública, estiver valendo. */
    boolean hasDemoAccess() {
        return demoAccess;
    }

    String getUsername() {
        return username;
    }

    private void prepareUser() {
        if (password.isBlank()) {
            if (users.count() > 0) {
                return;
            }
            if (!demo) {
                throw new IllegalStateException("Defina APP_ADMIN_PASSWORD para criar o primeiro usuário.");
            }
            create(DEMO_PASSWORD);
            log.warn("Usuário '{}' criado com a senha de demonstração. Defina APP_ADMIN_PASSWORD para trocá-la.",
                    username);
            return;
        }
        users.findByUsername(username).ifPresentOrElse(user -> {
            if (!encoder.matches(password, user.getPasswordHash())) {
                user.changePassword(encoder.encode(password));
                log.info("Senha do usuário '{}' redefinida.", username);
            }
        }, () -> create(password));
    }

    private void create(String rawPassword) {
        users.save(new AppUser(username, name, "Administração", encoder.encode(rawPassword)));
    }
}
