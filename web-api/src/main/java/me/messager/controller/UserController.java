package me.messager.controller;

import me.messager.dto.*;
import me.messager.service.AppUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/users")
public class UserController {
    private final AppUserService userService;

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AppUserDto>> getAll() {
        return ResponseEntity.ok(userService.getUsers());
    }

    @GetMapping("/active-chats")
    @PreAuthorize("hasRole('ADMIN') or #username == authentication.name")
    public ResponseEntity<List<AppUserDto>> getActiveChats(@RequestParam("username") String username) {
        return ResponseEntity.ok(userService.getActiveChats(username));
    }

    @GetMapping("/by-username")
    @PreAuthorize("hasRole('ADMIN') or #username == authentication.name")
    public ResponseEntity<AppUserDto> getByUsername(@RequestParam("username") String username) {
        return ResponseEntity.ok(userService.getByUsername(username));
    }

    @GetMapping("/overview")
    @PreAuthorize("hasRole('ADMIN') or #username == authentication.name")
    public ResponseEntity<UserInfo> getOverview(@RequestParam("username") String username) {
        return ResponseEntity.ok(userService.getOverview(username));
    }

    @GetMapping("/check/by-username/{username}")
    public ResponseEntity<Boolean> checkByUsername(@PathVariable("username") String username) {
        return ResponseEntity.ok(userService.checkByUsername(username));
    }

    @GetMapping("/check/by-email/{email}")
    public ResponseEntity<Boolean> checkByEmail(@PathVariable("email") String email) {
        return ResponseEntity.ok(userService.checkByEmail(email));
    }

    @GetMapping("/check/by-phone/{phone}")
    public ResponseEntity<Boolean> checkByPhone(@PathVariable("phone") String phone) {
        return ResponseEntity.ok(userService.checkByPhone(phone));
    }

    @PostMapping("/verify")
    public ResponseEntity<ApiMessageResponse> verify(@RequestBody VerificationRequest verificationRequest) {
        userService.verify(verificationRequest);
        return ResponseEntity.ok(new ApiMessageResponse("User successfully verified"));
    }

    @PostMapping("/send-password-reset-request")
    public ResponseEntity<ApiMessageResponse> sendPasswordResetRequest(@RequestParam("email") String email) {
        userService.sendPasswordResetRequest(email);
        return ResponseEntity.ok(new ApiMessageResponse("Request link was sent."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiMessageResponse> resetPassword(@RequestBody PasswordResetRequest request) {
        userService.resetPassword(request);
        return ResponseEntity.ok(new ApiMessageResponse("Password was reset successfully"));
    }

    @PostMapping("/change-password")
    @PreAuthorize("hasRole('ADMIN') or #request.username == authentication.name")
    public ResponseEntity<ApiMessageResponse> changePassword(@RequestBody PasswordChangeRequest request) {
        userService.changePassword(request);
        return ResponseEntity.ok(new ApiMessageResponse("Password changed successfully"));
    }

    @GetMapping("/by-phone")
    public ResponseEntity<AppUserDto> getByPhone(@RequestParam("phone") String phone) {
        return ResponseEntity.ok(userService.getByPhone(phone));
    }

    @PostMapping("/create")
    public ResponseEntity<AppUserDto> create(@RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(request));
    }

    @PatchMapping("/update")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AppUserDto> update(@RequestBody AppUserDto user) {
        return ResponseEntity.ok(userService.update(user));
    }

    @DeleteMapping("/delete/{username}")
    @PreAuthorize("hasRole('ADMIN') or #username == authentication.name")
    public ResponseEntity<Void> delete(@PathVariable("username") String username) {
        userService.delete(username);
        return ResponseEntity.noContent().build();
    }
}
