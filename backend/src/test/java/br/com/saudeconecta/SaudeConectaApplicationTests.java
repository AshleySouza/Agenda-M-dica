package br.com.saudeconecta;

import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.SpringBootApplication;

class SaudeConectaApplicationTests {

    @Test
    void applicationIsConfiguredAsSpringBootApplication() {
        assertNotNull(SaudeConectaApplication.class.getAnnotation(SpringBootApplication.class));
    }
}