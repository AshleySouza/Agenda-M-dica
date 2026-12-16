package br.com.saudeconecta.common;

import java.sql.Connection;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Insere dados fictícios quando o banco está vazio. Desative com APP_DEMO_DATA=false. */
@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoDataLoader implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);
    private final JdbcTemplate jdbc;
    private final Clock clock;

    DemoDataLoader(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Integer units = jdbc.queryForObject("SELECT COUNT(*) FROM health_unit", Integer.class);
        if (units != null && units > 0) {
            return;
        }
        // O script usa CURRENT_DATE; o fuso vale só para esta transação.
        jdbc.queryForObject("SELECT set_config('TimeZone', ?, true)", String.class, clock.getZone().getId());
        jdbc.execute((ConnectionCallback<Void>) (Connection connection) -> {
            ScriptUtils.executeSqlScript(connection,
                    new EncodedResource(new ClassPathResource("demo/dados.sql"), "UTF-8"));
            return null;
        });
        log.info("Dados de demonstração inseridos.");
    }
}
