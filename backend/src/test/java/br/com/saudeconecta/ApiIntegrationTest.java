package br.com.saudeconecta;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** Percorre a API com um PostgreSQL real. É ignorado quando o Docker não está disponível. */
@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser
@Testcontainers(disabledWithoutDocker = true)
class ApiIntegrationTest {
    private static final String HELENA = "30000000-0000-0000-0000-000000000000";
    private static final String RAFAEL = "30000000-0000-0000-0000-000000000001";
    private static final String MARIANA = "40000000-0000-0000-0000-000000000000";
    private static final String CARLOS = "40000000-0000-0000-0000-000000000001";
    private static final String TODAY = "2040-03-14";

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** 14/03/2040, 09:00 em São Paulo. */
    @TestConfiguration
    static class FixedClock {
        @Bean
        @Primary
        Clock testClock() {
            return Clock.fixed(Instant.parse("2040-03-14T12:00:00Z"), ZoneId.of("America/Sao_Paulo"));
        }
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void clean() {
        jdbc.update("DELETE FROM appointment WHERE appointment_at > '2040-01-01'");
        jdbc.update("DELETE FROM patient WHERE cpf = '52998224725'");
    }

    @Test
    void demoDataIsLoaded() throws Exception {
        mvc.perform(get("/api/patients")).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].cpf").value("***.604.880-**"));
        mvc.perform(get("/api/professionals")).andExpect(jsonPath("$", hasSize(4)));
        mvc.perform(get("/api/referrals")).andExpect(jsonPath("$", hasSize(greaterThan(2))));
    }

    @Test
    void createsPatientAndRejectsInvalidOrDuplicateCpf() throws Exception {
        patient("529.982.247-25", "1990-01-01").andExpect(status().isCreated())
                .andExpect(jsonPath("$.cpf").value("***.982.247-**"));
        patient("52998224725", "1990-01-01").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("CPF")));
        patient("529.982.247-24", "1990-01-01").andExpect(status().isUnprocessableEntity());
        patient("529.982.247-25", "2041-01-01").andExpect(status().isUnprocessableEntity());
        send(post("/api/patients"), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("Informe o nome completo.")));
    }

    @Test
    void rejectsConflictsAndFreesTheSlotAfterCancelling() throws Exception {
        String id = id(schedule(MARIANA, HELENA, TODAY, "10:00", "NORMAL").andExpect(status().isCreated())
                .andExpect(jsonPath("$.time").value("10:00"))
                .andExpect(jsonPath("$.date").value(TODAY)));
        schedule(CARLOS, HELENA, TODAY, "10:00", "NORMAL").andExpect(status().isConflict());
        schedule(MARIANA, RAFAEL, TODAY, "10:00", "NORMAL").andExpect(status().isConflict());
        slots().andExpect(jsonPath("$", not(hasItem("10:00"))));

        change(id, "CANCELLED").andExpect(status().isOk());
        slots().andExpect(jsonPath("$", hasItem("10:00")));
        schedule(CARLOS, HELENA, TODAY, "10:00", "NORMAL").andExpect(status().isCreated());
    }

    @Test
    void rejectsPastTimesAndTimesOutsideTheShift() throws Exception {
        schedule(MARIANA, HELENA, TODAY, "08:40", "NORMAL").andExpect(status().isUnprocessableEntity());
        schedule(MARIANA, HELENA, TODAY, "10:05", "NORMAL").andExpect(status().isUnprocessableEntity());
        schedule(MARIANA, HELENA, TODAY, "16:00", "NORMAL").andExpect(status().isUnprocessableEntity());
        slots().andExpect(jsonPath("$[0]").value("09:20"));
    }

    @Test
    void queueRespectsPriorityAndFollowsTheStatusFlow() throws Exception {
        String normal = id(schedule(MARIANA, HELENA, TODAY, "10:00", "NORMAL"));
        String priority = id(schedule(CARLOS, HELENA, TODAY, "10:40", "PRIORITY"));
        change(normal, "FINISHED").andExpect(status().isConflict());
        change(normal, "WAITING").andExpect(status().isOk());
        change(priority, "WAITING").andExpect(status().isOk());

        mvc.perform(get("/api/queue")).andExpect(jsonPath("$[*].id", contains(priority, normal)));
        mvc.perform(post("/api/queue/next").with(csrf())).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(priority));
        mvc.perform(post("/api/queue/next").with(csrf())).andExpect(jsonPath("$.id").value(normal));
        mvc.perform(post("/api/queue/next").with(csrf())).andExpect(status().isNotFound());

        change(priority, "FINISHED").andExpect(status().isOk());
        change(priority, "IN_PROGRESS").andExpect(status().isConflict());
        mvc.perform(get("/api/queue")).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void checkInOnlyOnTheDayOfTheAppointment() throws Exception {
        String id = id(schedule(MARIANA, HELENA, "2040-03-15", "08:00", "NORMAL"));
        change(id, "CONFIRMED").andExpect(status().isOk());
        change(id, "WAITING").andExpect(status().isUnprocessableEntity());
    }

    @Test
    void createsAndUpdatesReferrals() throws Exception {
        String body = """
                {"patientId":"%s","fromSpecialtyId":"20000000-0000-0000-0000-00000000000%d",
                 "toSpecialtyId":"20000000-0000-0000-0000-000000000003","priority":"NORMAL"}""";
        send(post("/api/referrals"), body.formatted(MARIANA, 3)).andExpect(status().isUnprocessableEntity());
        String id = id(send(post("/api/referrals"), body.formatted(MARIANA, 1)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REQUESTED")));
        send(patch("/api/referrals/" + id + "/status"), "{\"status\":\"AUTHORIZED\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("AUTHORIZED"));
    }

    @Test
    void validatesTheRequestedPeriod() throws Exception {
        mvc.perform(get("/api/appointments?from=2040-03-14&to=2040-03-13"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(get("/api/appointments?from=abc&to=2040-03-13")).andExpect(status().isBadRequest());
    }

    private ResultActions slots() throws Exception {
        return mvc.perform(get("/api/professionals/" + HELENA + "/slots?date=" + TODAY)).andExpect(status().isOk());
    }

    private ResultActions patient(String cpf, String birth) throws Exception {
        return send(post("/api/patients"), """
                {"name":"Paciente Teste","cpf":"%s","birthDate":"%s","phone":"(11) 90000-0000"}"""
                .formatted(cpf, birth));
    }

    private ResultActions schedule(String patient, String professional, String date, String time, String priority)
            throws Exception {
        return send(post("/api/appointments"), """
                {"patientId":"%s","professionalId":"%s","date":"%s","time":"%s","priority":"%s"}"""
                .formatted(patient, professional, date, time, priority));
    }

    private ResultActions change(String id, String status) throws Exception {
        return send(patch("/api/appointments/" + id + "/status"), "{\"status\":\"" + status + "\"}");
    }

    private ResultActions send(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String body)
            throws Exception {
        return mvc.perform(request.with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String id(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }
}
