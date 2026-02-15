package me.messager.service;

import me.messager.dto.MessageDto;
import me.messager.mapper.MessageMapper;
import me.messager.model.AppUser;
import me.messager.model.Message;
import me.messager.repository.MessageRepository;
import me.messager.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class MessageService {
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final DateTimeFormatter formatter;
    private final MessageMapper messageMapper;

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public void create(MessageDto messageDto) {
        AppUser sender = userRepository.findByUsername(messageDto.getSender())
                .orElseThrow(() -> new NoSuchElementException("Sender not found: " + messageDto.getSender()));
        AppUser receiver = userRepository.findByUsername(messageDto.getReceiver())
                .orElseThrow(() -> new NoSuchElementException("Receiver not found: " + messageDto.getReceiver()));
        Message message = messageMapper.toEntityForCreate(messageDto, sender, receiver);
        messageRepository.save(message);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public void edit(MessageDto messageDto) {
        Message message = messageRepository.findByClientId(messageDto.getClientId());
        if (message == null) {
            throw new NoSuchElementException("Message not found for clientId: " + messageDto.getClientId());
        }
        if (messageDto.getSender() == null || !messageDto.getSender().equals(message.getSender().getUsername())) {
            throw new AccessDeniedException("You are not allowed to edit this message.");
        }
        message.setMessage(messageDto.getMessage());
        message.setEditedAt(LocalDateTime.now());
        messageRepository.save(message);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public void delete(Long messageId) {
        messageRepository.deleteById(messageId);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public String setDeliveredMessages(String sender, String receiver) {
        LocalDateTime now = LocalDateTime.now();
        messageRepository.setDeliveredMessages(sender, receiver, now);
        return formatter.format(now);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public MessageDto setDeliveredMessage(String clientId) {
        Message message = messageRepository.findByClientId(clientId);
        if (message == null) {
            throw new NoSuchElementException("Message not found for clientId: " + clientId);
        }
        message.setDeliveredAt(LocalDateTime.now());
        Message saved = messageRepository.save(message);
        return messageMapper.toDto(saved);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public MessageDto readMessage(String clientId) {
        Message message = messageRepository.findByClientId(clientId);
        if (message == null) {
            throw new NoSuchElementException("Message not found for clientId: " + clientId);
        }
        message.setReadAt(LocalDateTime.now());
        Message saved = messageRepository.save(message);
        return messageMapper.toDto(saved);
    }

    @CacheEvict(cacheNames = {"messagesConversation", "messagesLatest", "messagesUnread", "activeChats"}, allEntries = true)
    public void readMessages(String sender, String receiver, LocalDateTime readAt) {
        messageRepository.readMessages(sender, receiver, readAt);
    }

    @Cacheable(cacheNames = "messagesUnread", key = "#username")
    public List<MessageDto> findUnreadMessagesByUsername(String username) {
        List<Message> messages = messageRepository.findUnreadMessagesByUsername(username);
        return messages.stream().map(messageMapper::toDto).toList();
    }

    @Cacheable(cacheNames = "messagesLatest", key = "#sender + ':' + #receiver")
    public List<MessageDto> getLatestMessages(String sender, String receiver) {
        Pageable pageable = PageRequest.of(0, 50);
        List<Message> readMessages = messageRepository.getReadMessages(sender, receiver, pageable);
        List<Message> unreadMessages = messageRepository.getUnreadMessages(receiver, sender);
        List<MessageDto> messageDtoList = new java.util.ArrayList<>(unreadMessages.stream().map(messageMapper::toDto).toList());
        messageDtoList.addAll(readMessages.stream().map(messageMapper::toDto).toList());
        return messageDtoList;
    }

    @Cacheable(cacheNames = "messagesConversation", key = "#sender + ':' + #receiver + ':' + #page + ':' + #size")
    public List<MessageDto> findBySenderAndReceiver(String sender, String receiver, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        List<Message> messages = messageRepository.findConversation(sender, receiver, pageable);
        return messages.stream().map(messageMapper::toDto).toList();
    }

    public MessageDto findByClientId(String clientId) {
        Message message = messageRepository.findByClientId(clientId);
        if (message == null) {
            throw new NoSuchElementException("Message not found for clientId: " + clientId);
        }
        return messageMapper.toDto(message);
    }
}
