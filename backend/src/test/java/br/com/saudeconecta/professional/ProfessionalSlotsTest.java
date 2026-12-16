package br.com.saudeconecta.professional;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalTime;
import org.junit.jupiter.api.Test;

class ProfessionalSlotsTest {
    @Test
    void lastSlotEndsWithinTheShift() {
        assertThat(Professional.slots(LocalTime.of(8, 0), LocalTime.of(10, 10), 40))
                .containsExactly(LocalTime.of(8, 0), LocalTime.of(8, 40), LocalTime.of(9, 20));
    }

    @Test
    void doesNotWrapPastMidnight() {
        assertThat(Professional.slots(LocalTime.of(22, 0), LocalTime.of(23, 59), 60))
                .containsExactly(LocalTime.of(22, 0));
    }
}
