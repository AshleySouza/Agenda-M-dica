package br.com.saudeconecta.auth;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O login e o logout são tratados pelo Spring Security, em SecurityConfig. */
@RestController
@RequestMapping("/api/auth")
class AuthController {
    record UserResponse(String username, String name, String jobTitle) {
    }

    record DemoAccess(String username, String password) {
    }

    private final AdminUserLoader admin;

    AuthController(AdminUserLoader admin) {
        this.admin = admin;
    }

    /** Dados exibidos na tela de login. Responde 204 quando a senha de demonstração não vale mais. */
    @GetMapping("/demo")
    ResponseEntity<DemoAccess> demo() {
        return admin.hasDemoAccess()
                ? ResponseEntity.ok(new DemoAccess(admin.getUsername(), AdminUserLoader.DEMO_PASSWORD))
                : ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    UserResponse me(@AuthenticationPrincipal LoggedUser user) {
        return new UserResponse(user.getUsername(), user.getFullName(), user.getJobTitle());
    }
}
