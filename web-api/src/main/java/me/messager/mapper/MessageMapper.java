package me.messager.mapper;

import me.messager.dto.MessageDto;
import me.messager.model.AppUser;
import me.messager.model.Message;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = DateTimeMapper.class)
public interface MessageMapper {

    @Mapping(target = "sender", source = "sender.username")
    @Mapping(target = "receiver", source = "receiver.username")
    MessageDto toDto(Message message);

    @Mapping(target = "messageId", ignore = true)
    @Mapping(target = "editedAt", ignore = true)
    @Mapping(target = "deliveredAt", ignore = true)
    @Mapping(target = "readAt", ignore = true)
    @Mapping(target = "sender", source = "sender")
    @Mapping(target = "receiver", source = "receiver")
    Message toEntityForCreate(MessageDto messageDto, AppUser sender, AppUser receiver);
}
