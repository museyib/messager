package me.messager.service;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import me.messager.dto.*;
import me.messager.mapper.AppUserMapper;
import me.messager.model.AppUser;
import me.messager.model.UserPrivacySettings;
import me.messager.repository.PasswordResetTokenRepository;
import me.messager.repository.UserRepository;
import me.messager.security.model.PasswordResetToken;
import org.passay.CharacterRule;
import org.passay.EnglishCharacterData;
import org.passay.PasswordGenerator;
import org.passay.Rule;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppUserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AppUserMapper appUserMapper;

    public List<AppUserDto> getUsers() {
        return userRepository.findAll().stream().map(appUserMapper::toDto).toList();
    }

    @Cacheable(cacheNames = "activeChats", key = "#username")
    public List<AppUserDto> getActiveChats(String username) {
        return userRepository.getActiveChats(username).stream().map(appUserMapper::toDto).toList();
    }

    @Cacheable(cacheNames = "usersByUsername", key = "#username")
    public AppUserDto getByUsername(String username) {
        AppUser appUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("User not found."));
        return appUserMapper.toDto(appUser);
    }

    @Cacheable(cacheNames = "userOverview", key = "#username")
    public UserInfo getOverview(String username) {
        AppUser appUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("User not found."));
        if (appUser.getPrivacySettings() != null && !appUser.getPrivacySettings().getShowContactInformation()) {
            throw new ResponseStatusException(HttpStatus.GONE, "User has disabled contact information.");
        }
        return appUserMapper.toUserInfo(appUser);
    }

    public boolean checkByUsername(String username) {
        return userRepository.findByUsername(username).isPresent();
    }

    public boolean checkByEmail(String email) {
        return userRepository.findByEmail(email).isPresent();
    }

    @Cacheable(cacheNames = "usersByPhone", key = "#phone")
    public AppUserDto getByPhone(String phone) {
        AppUser appUser = userRepository.findByPhone(phone)
                .orElseThrow(() -> new NoSuchElementException("User not found."));
        return appUserMapper.toDto(appUser);
    }

    public boolean checkByPhone(String phone) {
        return userRepository.findByPhone(phone).isPresent();
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public AppUserDto create(RegisterRequest request) {
        AppUser user = new AppUser();
        String verificationCode = generateVerificationCode();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setVerificationCode(verificationCode);
        int timeout = request.getVerificationTimeoutSeconds() != null ? request.getVerificationTimeoutSeconds() : 3600;
        user.setVerificationCodeExpiryDate(LocalDateTime.now().plusSeconds(timeout));
        user.setPrivacySettings(new UserPrivacySettings());
        AppUser savedUser = userRepository.save(user);
        mailService.sendVerificationCode(verificationCode, savedUser.getEmail());
        return appUserMapper.toDto(savedUser);
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public AppUserDto update(AppUserDto userDto) {
        AppUser user = userRepository.findById(userDto.getId())
                .orElseThrow(() -> new NoSuchElementException("User not found."));
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String authenticatedUsername = authentication != null ? authentication.getName() : null;
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
        if (!isAdmin && (authenticatedUsername == null || !authenticatedUsername.equals(user.getUsername()))) {
            throw new AccessDeniedException("Access denied.");
        }
        appUserMapper.updateUserFromDto(userDto, user);
        AppUser savedUser = userRepository.save(user);
        return appUserMapper.toDto(savedUser);
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public void verify(VerificationRequest verificationRequest) {
        AppUser user = userRepository.findByEmail(verificationRequest.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email"));
        if (user.getVerified()) {
            throw new IllegalArgumentException("This account is already verified.");
        }
        if (user.getVerificationCodeExpiryDate().isBefore(LocalDateTime.now())) {
            String newCode = generateVerificationCode();
            user.setVerificationCode(newCode);
            int timeoutSeconds = verificationRequest.getTimeoutSeconds() > 0 ? verificationRequest.getTimeoutSeconds() : 3600;
            user.setVerificationCodeExpiryDate(LocalDateTime.now().plusSeconds(timeoutSeconds));
            userRepository.save(user);
            mailService.sendVerificationCode(newCode, verificationRequest.getEmail());
            throw new ResponseStatusException(HttpStatus.GONE, "Verification timeout expired. New verification code was sent!");
        }
        if (!user.getVerificationCode().equals(verificationRequest.getCode())) {
            throw new IllegalArgumentException("Invalid verification code");
        }
        user.setVerificationCodeExpiryDate(null);
        user.setVerificationCode(null);
        user.setVerified(true);
        userRepository.save(user);
    }

    public void sendPasswordResetRequest(String email) {
        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email"));
        String token = generateToken();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setToken(token);
        resetToken.setExpiryDate(LocalDateTime.now().plusDays(1));
        resetToken.setUser(user);
        passwordResetTokenRepository.save(resetToken);
        mailService.sendPasswordResetRequest(resetToken, email);
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public void resetPassword(PasswordResetRequest request) {
        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(request.getToken());
        if (resetToken == null) {
            throw new IllegalArgumentException("Invalid token");
        } else if (resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Token expired");
        } else if (resetToken.isUsed()) {
            throw new IllegalArgumentException("Token already used");
        }
        AppUser user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public void changePassword(PasswordChangeRequest request) {
        AppUser user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("Invalid username"));
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is not correct");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public void delete(String username) {
        userRepository.findByUsername(username).ifPresent(userRepository::delete);
    }

    @Transactional
    @CacheEvict(cacheNames = {"usersByUsername", "usersByPhone", "userOverview", "activeChats"}, allEntries = true)
    public void updateStatus(StatusInfo statusInfo) {
        userRepository.updateStatus(statusInfo.getUsername(), statusInfo.getStatus());
    }

    private String generateVerificationCode() {
        SecureRandom random = new SecureRandom();
        int code = random.nextInt(999999);
        return String.format("%06d", code);
    }

    private String generateToken() {
        PasswordGenerator passwordGenerator = new PasswordGenerator();
        CharacterRule lowerCharacterRule = new CharacterRule(EnglishCharacterData.LowerCase);
        lowerCharacterRule.setNumberOfCharacters(2);
        CharacterRule upperCharacterRule = new CharacterRule(EnglishCharacterData.UpperCase);
        upperCharacterRule.setNumberOfCharacters(2);
        CharacterRule digitCharacterRule = new CharacterRule(EnglishCharacterData.Digit);
        digitCharacterRule.setNumberOfCharacters(2);
        Rule[] rules = new CharacterRule[]{lowerCharacterRule, upperCharacterRule, digitCharacterRule};
        return passwordGenerator.generatePassword(10, rules);
    }
}
