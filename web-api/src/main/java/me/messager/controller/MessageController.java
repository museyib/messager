package me.messager.controller;

import me.messager.dto.MessageDto;
import me.messager.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/messages")
public class MessageController {

    private final MessageService messageService;

    @GetMapping("/unread")
    @PreAuthorize("hasRole('ADMIN') or #username == authentication.name")
    public ResponseEntity<List<MessageDto>> getUnreadMessagesByUsername(@RequestParam("username") String username) {
        return ResponseEntity.ok(messageService.findUnreadMessagesByUsername(username));
    }

    @GetMapping("")
    @PreAuthorize("hasRole('ADMIN') or #sender == authentication.name or #receiver == authentication.name")
    public ResponseEntity<List<MessageDto>> getAllMessagesBySenderAndReceiver(@RequestParam("sender") String sender,
                                                                              @RequestParam("receiver") String receiver,
                                                                              @RequestParam("page") int page,
                                                                              @RequestParam("size") int size) {
        return ResponseEntity.ok(messageService.findBySenderAndReceiver(sender, receiver, page, size));
    }

    @GetMapping("/latest")
    @PreAuthorize("hasRole('ADMIN') or #sender == authentication.name or #receiver == authentication.name")
    public ResponseEntity<List<MessageDto>> getLatestMessages(@RequestParam("sender") String sender,
                                                              @RequestParam("receiver") String receiver) {
        return ResponseEntity.ok(messageService.getLatestMessages(sender, receiver));
    }

    @PostMapping("/create")
    @PreAuthorize("hasRole('ADMIN') or #messageDto.sender == authentication.name")
    public ResponseEntity<Void> create(@RequestBody MessageDto messageDto) {
        messageService.create(messageDto);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/edit")
    @PreAuthorize("hasRole('ADMIN') or #messageDto.sender == authentication.name")
    public ResponseEntity<Void> edit(@RequestBody MessageDto messageDto) {
        messageService.edit(messageDto);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/delete/{messageId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable("messageId") Long messageId) {
        messageService.delete(messageId);
        return ResponseEntity.noContent().build();
    }
}
