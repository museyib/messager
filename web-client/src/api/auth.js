import axios from 'axios';
import {BASE_API_URL} from "./constants.js";

const axiosInstance = axios.create({
    baseURL: `${BASE_API_URL}/api/v1`,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
    },
});

axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    const isAuthRequest = (config.url || "").includes("/auth/token");
    if (token && !isAuthRequest) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const requestUrl = error?.config?.url || "";
        const isAuthRequest = requestUrl.includes("/auth/token");
        if ((status === 401 || status === 403) && !isAuthRequest) {
            logout();
        }
        return Promise.reject(error);
    }
);

export const logout = () => {
    localStorage.removeItem('username');
    localStorage.removeItem('token');
    localStorage.removeItem('logStatus');
    setTimeout(() => window.location.href = "/login", 300);
};

export const getApiErrorMessage = (error, fallback = "Unexpected error") => {
    return error?.response?.data?.message || error?.message || fallback;
};

export default axiosInstance;
