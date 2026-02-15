import {useCallback, useEffect, useRef, useState} from "react";
import {Client} from "@stomp/stompjs";
import SockJS from "sockjs-client";

export default function useChatSocket({
    baseApiUrl,
    username,
    onIncomingMessage,
    onDeliveredMessage,
    onDeliveredMessages,
    onReadMessage,
    onStatus,
    onConnectionIssue,
}) {
    const clientRef = useRef(null);
    const subscriptionsRef = useRef([]);
    const [connected, setConnected] = useState(false);
    const incomingRef = useRef(onIncomingMessage);
    const deliveredOneRef = useRef(onDeliveredMessage);
    const deliveredBulkRef = useRef(onDeliveredMessages);
    const readRef = useRef(onReadMessage);
    const statusRef = useRef(onStatus);
    const issueRef = useRef(onConnectionIssue);

    useEffect(() => {
        incomingRef.current = onIncomingMessage;
        deliveredOneRef.current = onDeliveredMessage;
        deliveredBulkRef.current = onDeliveredMessages;
        readRef.current = onReadMessage;
        statusRef.current = onStatus;
        issueRef.current = onConnectionIssue;
    }, [onIncomingMessage, onDeliveredMessage, onDeliveredMessages, onReadMessage, onStatus, onConnectionIssue]);

    useEffect(() => {
        if (!username || clientRef.current) {
            return;
        }
        const token = localStorage.getItem("token");
        const stompClient = new Client({
            reconnectDelay: 3000,
            heartbeatIncoming: 10000,
            heartbeatOutgoing: 10000,
            webSocketFactory: () => new SockJS(`${baseApiUrl}/ws?token=${encodeURIComponent(token || "")}`),
            onConnect: () => {
                setConnected(true);
                subscriptionsRef.current.push(
                    stompClient.subscribe(`/chat/${username}/queue/messages`, (message) => {
                        incomingRef.current?.(JSON.parse(message.body));
                    })
                );
                subscriptionsRef.current.push(
                    stompClient.subscribe(`/chat/${username}/deliver/message`, (message) => {
                        deliveredOneRef.current?.(JSON.parse(message.body));
                    })
                );
                subscriptionsRef.current.push(
                    stompClient.subscribe(`/chat/${username}/deliver/messages`, (message) => {
                        deliveredBulkRef.current?.(message.body);
                    })
                );
                subscriptionsRef.current.push(
                    stompClient.subscribe(`/chat/${username}/read/messages`, (message) => {
                        readRef.current?.(JSON.parse(message.body));
                    })
                );
                subscriptionsRef.current.push(
                    stompClient.subscribe(`/status`, (message) => {
                        statusRef.current?.(JSON.parse(message.body));
                    })
                );
            },
            onStompError: () => {
                issueRef.current?.("Connection interrupted. Reconnecting...");
            },
            onWebSocketClose: () => {
                setConnected(false);
                issueRef.current?.("WebSocket disconnected. Reconnecting...");
            }
        });
        clientRef.current = stompClient;
        stompClient.activate();

        return () => {
            subscriptionsRef.current.forEach((sub) => sub.unsubscribe());
            subscriptionsRef.current = [];
            if (clientRef.current) {
                clientRef.current.deactivate();
                clientRef.current = null;
            }
            setConnected(false);
        };
    }, [baseApiUrl, username]);

    const publish = useCallback((destination, body) => {
        if (!clientRef.current?.connected) {
            return false;
        }
        clientRef.current.publish({destination, body});
        return true;
    }, []);

    const disconnect = useCallback(() => {
        clientRef.current?.deactivate({force: true});
    }, []);

    return {
        connected,
        publish,
        disconnect,
    };
}
