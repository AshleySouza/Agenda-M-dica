package br.com.saudeconecta.patient;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class CpfTest {
    @Test
    void acceptsValidCheckDigits() {
        assertThat(Cpf.isValid("52998224725")).isTrue();
    }

    @Test
    void rejectsWrongDigitsRepeatedDigitsAndWrongLength() {
        assertThat(Cpf.isValid("52998224724")).isFalse();
        assertThat(Cpf.isValid("11111111111")).isFalse();
        assertThat(Cpf.isValid("5299822472")).isFalse();
        assertThat(Cpf.isValid(null)).isFalse();
    }

    @Test
    void masksTheBeginningAndTheEnd() {
        assertThat(Cpf.mask("52998224725")).isEqualTo("***.982.247-**");
    }
}
