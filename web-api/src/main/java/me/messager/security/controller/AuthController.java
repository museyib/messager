package me.messager.security.controller;

import me.messager.security.model.AuthRequest;
import me.messager.security.model.TokenData;
import me.messager.security.service.AuthenticationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthenticationService authenticationService;

    @PostMapping("/token")
    public ResponseEntity<TokenData> authenticate(@RequestBody AuthRequest authRequest) {
        return ResponseEntity.ok(authenticationService.getTokenData(authRequest));
    }
}
