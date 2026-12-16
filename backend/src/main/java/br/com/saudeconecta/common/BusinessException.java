package br.com.saudeconecta.common;

import org.springframework.http.HttpStatus;

/** Regra de negócio violada. A mensagem é exibida para a pessoa usuária. */
public class BusinessException extends RuntimeException {
    private final HttpStatus status;

    private BusinessException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public static BusinessException invalid(String message) {
        return new BusinessException(HttpStatus.UNPROCESSABLE_ENTITY, message);
    }

    public static BusinessException conflict(String message) {
        return new BusinessException(HttpStatus.CONFLICT, message);
    }

    public static BusinessException notFound(String message) {
        return new BusinessException(HttpStatus.NOT_FOUND, message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
