package me.messager.mapper;

import me.messager.dto.AppUserDto;
import me.messager.dto.UserInfo;
import me.messager.model.AppRole;
import me.messager.model.AppUser;
import me.messager.model.UserPrivacySettings;
import org.mapstruct.BeanMapping;
import org.mapstruct.BeforeMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;

import java.util.List;

@Mapper(componentModel = "spring")
public interface AppUserMapper {

    @Mapping(target = "allowReceiveMessage", source = "privacySettings.allowReceiveMessage")
    @Mapping(target = "showContactInformation", source = "privacySettings.showContactInformation")
    @Mapping(target = "showReadReceipt", source = "privacySettings.showReadReceipt")
    @Mapping(target = "showOnlineStatus", source = "privacySettings.showOnlineStatus")
    @Mapping(target = "roleList", source = "roleList")
    AppUserDto toDto(AppUser appUser);

    @Mapping(target = "username", source = "username")
    @Mapping(target = "email", source = "email")
    @Mapping(target = "phone", source = "phone")
    UserInfo toUserInfo(AppUser appUser);

    default List<String> mapRoles(List<AppRole> roles) {
        return roles == null ? List.of() : roles.stream().map(AppRole::getRoleId).toList();
    }

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "roleList", ignore = true)
    @Mapping(target = "verificationCode", ignore = true)
    @Mapping(target = "verificationCodeExpiryDate", ignore = true)
    @Mapping(target = "privacySettings.allowReceiveMessage", source = "allowReceiveMessage")
    @Mapping(target = "privacySettings.showContactInformation", source = "showContactInformation")
    @Mapping(target = "privacySettings.showReadReceipt", source = "showReadReceipt")
    @Mapping(target = "privacySettings.showOnlineStatus", source = "showOnlineStatus")
    void updateUserFromDto(AppUserDto dto, @MappingTarget AppUser user);

    @BeforeMapping
    default void ensurePrivacySettings(@MappingTarget AppUser user) {
        if (user.getPrivacySettings() == null) {
            user.setPrivacySettings(new UserPrivacySettings());
        }
    }
}
