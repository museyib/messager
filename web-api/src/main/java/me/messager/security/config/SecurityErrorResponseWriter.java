package me.messager.security.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import jakarta.servlet.http.HttpServletResponse;
import me.messager.exception.ApiError;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

import static me.messager.config.RequestIdFilter.REQUEST_ID_HEADER;

@Component
public class SecurityErrorResponseWriter {

    private final ObjectMapper objectMapper = JsonMapper.builder()
            .findAndAddModules()
            .build();

    public void write(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        HttpStatus resolvedStatus = HttpStatus.resolve(status);
        ApiError body = ApiError.builder()
                .timestamp(Instant.now())
                .status(status)
                .error(resolvedStatus != null ? resolvedStatus.getReasonPhrase() : "Security Error")
                .message(message)
                .requestId(response.getHeader(REQUEST_ID_HEADER))
                .build();
        response.getWriter().write(objectMapper.writeValueAsString(body));
    }
}
