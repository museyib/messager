package me.messager.validator;

import lombok.RequiredArgsConstructor;
import me.messager.dto.MessageDto;
import me.messager.model.AppUser;
import me.messager.repository.UserRepository;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class MessageReceiveValidator implements MessageValidator {

    private final UserRepository userRepository;

    @Override
    public boolean validate(MessageDto message) {
        AppUser recipient = userRepository.findByUsername(message.getReceiver()).orElse(null);
        if (recipient == null) {
            return false;
        }
        if (recipient.getPrivacySettings() == null) {
            return true;
        }
        return Boolean.TRUE.equals(recipient.getPrivacySettings().getAllowReceiveMessage());
    }
}
