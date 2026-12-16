package br.com.saudeconecta.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** Usa os cookies de verdade, como o navegador. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AuthIntegrationTest {
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PlatformTransactionManager transactions;
    @Autowired
    private AppUserRepository users;
    @Autowired
    private PasswordEncoder encoder;

    @Test
    void everyEndpointRequiresLogin() throws Exception {
        for (String path : new String[] {"/api/auth/me", "/api/patients", "/api/queue", "/api/appointments",
            "/api/professionals", "/api/referrals", "/api/specialties"}) {
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        }
        Cookie csrf = csrf();
        mvc.perform(post("/api/queue/next").cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logsInAndOut() throws Exception {
        MockHttpSession session = (MockHttpSession) login(" ADMIN ", AdminUserLoader.DEMO_PASSWORD)
                .andExpect(status().isNoContent()).andExpect(cookie().exists("XSRF-TOKEN"))
                .andReturn().getRequest().getSession(false);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.name").value("Marina Costa"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/patients").session(session)).andExpect(status().isOk());

        Cookie csrf = csrf();
        mvc.perform(post("/api/auth/logout").session(session).cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue()))
                .andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void rejectsRequestsWithoutCsrfToken() throws Exception {
        mvc.perform(post("/api/auth/login").param("username", "admin").param("password", "x"))
                .andExpect(status().isForbidden());
    }

    @Test
    void blocksAfterRepeatedFailuresEvenForUnknownUsers() throws Exception {
        for (int i = 0; i < LoginAttempts.MAX_FAILURES; i++) {
            login("desconhecido", "errada").andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Usuário ou senha incorretos."));
        }
        login("Desconhecido", "errada").andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail", containsString("Muitas tentativas")));
        login("admin", AdminUserLoader.DEMO_PASSWORD).andExpect(status().isNoContent());
    }

    @Test
    void inactiveUserCannotLogIn() throws Exception {
        jdbc.update("UPDATE app_user SET active = FALSE");
        try {
            login("admin", AdminUserLoader.DEMO_PASSWORD).andExpect(status().isUnauthorized());
        } finally {
            jdbc.update("UPDATE app_user SET active = TRUE");
        }
    }

    @Test
    void showsDemoAccessOnlyWhileTheDemoPasswordIsValid() throws Exception {
        mvc.perform(get("/api/auth/demo")).andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.password").value(AdminUserLoader.DEMO_PASSWORD));

        String original = jdbc.queryForObject("SELECT password_hash FROM app_user", String.class);
        try {
            assertThat(loader("outra-senha", true).hasDemoAccess()).isFalse();
            assertThat(loader("", true).hasDemoAccess()).isFalse();
        } finally {
            jdbc.update("UPDATE app_user SET password_hash = ?", original);
        }
        assertThat(loader("", false).hasDemoAccess()).isFalse();
        assertThat(loader("", true).hasDemoAccess()).isTrue();
    }

    private AdminUserLoader loader(String password, boolean demo) {
        AdminUserLoader loader = new AdminUserLoader(users, encoder, "admin", "Marina Costa", password, demo);
        new TransactionTemplate(transactions).executeWithoutResult(status -> loader.run(null));
        return loader;
    }

    @Test
    void passwordIsStoredHashed() {
        assertThat(jdbc.queryForObject("SELECT password_hash FROM app_user", String.class)).startsWith("{bcrypt}");
    }

    private Cookie csrf() throws Exception {
        return mvc.perform(get("/api/auth/me")).andReturn().getResponse().getCookie("XSRF-TOKEN");
    }

    private ResultActions login(String username, String password) throws Exception {
        Cookie csrf = csrf();
        return mvc.perform(post("/api/auth/login").cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                .param("username", username).param("password", password));
    }
}
