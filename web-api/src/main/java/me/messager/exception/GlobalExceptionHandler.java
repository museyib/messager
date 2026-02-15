package me.messager.exception;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.NoSuchElementException;

import static me.messager.AppUtils.getMessage;
import static me.messager.config.RequestIdFilter.REQUEST_ID_ATTR;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidationException(final MethodArgumentNotValidException exception,
                                                              HttpServletRequest request) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .orElse("Validation failed.");
        log.warn(message);
        return buildError(HttpStatus.BAD_REQUEST, message, request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleBadPayloadException(final HttpMessageNotReadableException exception,
                                                              HttpServletRequest request) {
        String message = "Malformed request body.";
        log.warn(message, exception);
        return buildError(HttpStatus.BAD_REQUEST, message, request);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ApiError> handleNotFoundException(final NoSuchElementException exception,
                                                            HttpServletRequest request) {
        String message = getMessage(exception);
        log.warn(message);
        return buildError(HttpStatus.NOT_FOUND, message, request);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleIllegalArgumentException(final IllegalArgumentException exception,
                                                                   HttpServletRequest request) {
        String message = getMessage(exception);
        log.warn(message);
        return buildError(HttpStatus.BAD_REQUEST, message, request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> handleAccessDeniedException(final AccessDeniedException exception,
                                                                HttpServletRequest request) {
        String message = "Access denied.";
        log.warn(message, exception);
        return buildError(HttpStatus.FORBIDDEN, message, request);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> handleAuthenticationException(final AuthenticationException exception,
                                                                  HttpServletRequest request) {
        String message = "Unauthorized.";
        log.warn(message, exception);
        return buildError(HttpStatus.UNAUTHORIZED, message, request);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiError> handleResponseStatusException(final ResponseStatusException exception,
                                                                  HttpServletRequest request) {
        HttpStatus status = HttpStatus.valueOf(exception.getStatusCode().value());
        String message = exception.getReason() != null ? exception.getReason() : status.getReasonPhrase();
        log.warn(message, exception);
        return buildError(status, message, request);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiError> handleRuntimeException(final RuntimeException exception,
                                                           HttpServletRequest request) {
        String message = getMessage(exception);
        log.error(message, exception);
        return buildError(HttpStatus.BAD_REQUEST, "Request could not be processed.", request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleException(final Exception exception,
                                                    HttpServletRequest request) {
        String message = getMessage(exception);
        log.error(message, exception);
        return buildError(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected server error.", request);
    }

    private ResponseEntity<ApiError> buildError(HttpStatus status, String message, HttpServletRequest request) {
        String requestId = null;
        Object requestIdAttr = request.getAttribute(REQUEST_ID_ATTR);
        if (requestIdAttr != null) {
            requestId = requestIdAttr.toString();
        }
        ApiError body = ApiError.builder()
                .timestamp(Instant.now())
                .status(status.value())
                .error(status.getReasonPhrase())
                .message(message)
                .path(request.getRequestURI())
                .requestId(requestId)
                .build();
        return ResponseEntity.status(status).body(body);
    }
}
