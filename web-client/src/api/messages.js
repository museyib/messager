import axiosInstance, {getApiErrorMessage} from "./auth.js";


export const getMessagesByRecipient = (username, recipient) => {
    return axiosInstance.get('/messages/latest', {
        params: {
            sender: username,
            receiver: recipient,
        }
    }).then((response) => {
        return {
            success: true,
            data: response.data,
        }
    }).catch((error) => {
        return {
            success: false,
            message: getApiErrorMessage(error, "Failed to fetch messages."),
        }
    });
};

export const getUnreadMessagesByUsername = (username) => {
    return axiosInstance.get('/messages/unread', {
        params: {
            username,
        }
    }).then((response) => {
        return {
            success: true,
            data: response.data,
        }
    }).catch((error) => {
        return {
            success: false,
            message: getApiErrorMessage(error, "Failed to fetch unread messages."),
        }
    });
};
