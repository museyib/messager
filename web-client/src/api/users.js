import axiosInstance, {getApiErrorMessage} from "./auth.js";

export const getActiveChats = () => {
    const username = localStorage.getItem('username');
    return axiosInstance.get('/users/active-chats', {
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
            message: getApiErrorMessage(error, "Failed to load active chats."),
        }
    });
}

export const getByUsername = (username) => {
    return axiosInstance.get('/users/by-username', {
        params: {
            username,
        }
    }).then((response) => {
        return {
            success: true,
            data: response.data
        }
    }).catch((error) => {
        return {
            success: false,
            message: getApiErrorMessage(error, "Failed to load user by username."),
        }
    })
}

export const getByPhone = (phone) => {
    return axiosInstance.get('/users/by-phone', {
        params: {
            phone,
        }
    }).then((response) => {
        return {
            success: true,
            data: response.data
        }
    }).catch((error) => {
        return {
            success: false,
            message: getApiErrorMessage(error, "Failed to load user by phone."),
        }
    })
}

export const checkForExistence = (name, value) => {
    return axiosInstance.get('/users/check/by-'+ name + '/' + encodeURIComponent(value)).then((response) => {
        const exists = Boolean(response.data);
        return {
            success: true,
            data: exists,
            message: exists ? `${name} is already in use.` : null,
        }
    }).catch((error) => {
        return {
            success: false,
            message: getApiErrorMessage(error, "Failed to validate field value."),
        }
    })
}
