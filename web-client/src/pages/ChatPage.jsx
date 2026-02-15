import React, {Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {getMessagesByRecipient, getUnreadMessagesByUsername} from '../api/messages.js';
import {getActiveChats, getByPhone} from '../api/users.js';
import ToggleTheme from './ToggleThemeFragment.jsx';
import Info from './InfoFragment.jsx';
import Title from './TitleFragment.jsx';
import {logout} from '../api/auth.js';
import EmojiPicker, {Theme} from 'emoji-picker-react';
import {Link, useNavigate} from 'react-router';
import PhoneInput from 'react-phone-number-input/mobile';
import 'react-phone-number-input/style.css';
import {BASE_API_URL} from '../api/constants.js';
import useChatSocket from '../features/chat/useChatSocket.js';

export default function Chat() {
    const navigate = useNavigate();
    const [isClient, setIsClient] = useState(false);
    const [windowWidth, setWindowWidth] = useState(0);
    const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);
    const [darkMode, setDarkMode] = useState(false);
    const [username, setUsername] = useState('');
    const [recipient, setRecipient] = useState({});
    const [messageText, setMessageText] = useState('');
    const [phoneToSearch, setPhoneToSearch] = useState('');
    const [userStatus, setUserStatus] = useState('');
    const [emojiPickerPosition, setEmojiPickerPosition] = useState({});
    const [now, setNow] = useState(Date.now());
    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [info, setInfo] = useState(null);
    const [infoKey, setInfoKey] = useState(0);
    const [unreadMessages, setUnreadMessages] = useState({});

    const messageListRef = useRef(null);
    const messageEndRef = useRef(null);
    const observerRef = useRef(null);
    const inputRef = useRef(null);
    const publishRef = useRef(() => false);
    const usersRef = useRef([]);
    const lastErrorRef = useRef('');

    const showInfo = useCallback((nextInfo) => {
        setInfo(nextInfo);
        setInfoKey((prev) => prev + 1);
    }, []);

    const pushErrorOnce = useCallback((message, fallbackMessage) => {
        const nextMessage = message || fallbackMessage;
        if (lastErrorRef.current !== nextMessage) {
            lastErrorRef.current = nextMessage;
            showInfo({
                success: false,
                message: nextMessage,
            });
        }
    }, [showInfo]);

    const isUserAtBottom = useCallback(() => {
        const messageContainer = messageListRef.current;
        if (!messageContainer) return true;
        return messageContainer.scrollHeight - messageContainer.scrollTop <= messageContainer.clientHeight + 5;
    }, []);

    const scrollToBottom = useCallback(() => {
        messageEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }, []);

    const focusOnLastMessage = useCallback(() => {
        if (messageListRef.current) {
            messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
        }
    }, []);

    const processUnreadMessage = useCallback((newMessage) => {
        const newRecipient = {username: newMessage.sender};

        setUsers((prevUsers) => {
            const isInActiveChats = prevUsers.some((user) => user.username === newRecipient.username);
            return isInActiveChats ? prevUsers : [...prevUsers, newRecipient];
        });

        setUnreadMessages((prevUnreadMessages) => ({
            ...prevUnreadMessages,
            [newMessage.sender]: (prevUnreadMessages[newMessage.sender] || 0) + 1,
        }));

        const userItem = document.getElementById(`user-${newMessage.sender}`);
        if (userItem) {
            userItem.classList.add('new-message-highlight');
            setTimeout(() => userItem.classList.remove('new-message-highlight'), 2000);
        }
    }, []);

    const handleStatusUpdate = useCallback((statusInfo) => {
        if (!statusInfo) return;
        setUsers((prevUsers = []) => {
            let changed = false;
            const nextUsers = prevUsers.map((user) => {
                if (user.username !== statusInfo.username) {
                    return user;
                }
                if (user.status === statusInfo.status) {
                    return user;
                }
                changed = true;
                return {...user, status: statusInfo.status};
            });
            return changed ? nextUsers : prevUsers;
        });

        if (statusInfo.username === recipient.username && userStatus !== statusInfo.status) {
            setUserStatus(statusInfo.status);
        }
    }, [recipient.username, userStatus]);

    const handleDeliveredMessage = useCallback((deliveredMessage) => {
        setMessages((prevMessages) => prevMessages.map((msg) => (
            msg.clientId === deliveredMessage.clientId ? {...msg, deliveredAt: deliveredMessage.deliveredAt} : msg
        )));
    }, []);

    const handleDeliveredMessages = useCallback((deliveredAt) => {
        setMessages((prevMessages) => {
            let changed = false;
            const next = prevMessages.map((msg) => {
                if (msg.deliveredAt) {
                    return msg;
                }
                changed = true;
                return {...msg, deliveredAt};
            });
            return changed ? next : prevMessages;
        });
    }, []);

    const handleReadMessage = useCallback((readMessage) => {
        setMessages((prevMessages) => prevMessages.map((msg) => (
            msg.clientId === readMessage.clientId ? {...msg, readAt: readMessage.readAt} : msg
        )));
    }, []);

    const handleIncomingMessage = useCallback((newMessage) => {
        const sendDeliveredWithRetry = (clientId, retries = 5, delay = 500) => {
            if (publishRef.current('/app/set-delivered/message', clientId)) {
                return;
            }
            if (retries > 0) {
                setTimeout(() => sendDeliveredWithRetry(clientId, retries - 1, delay), delay);
            }
        };

        if (recipient.username === newMessage.sender) {
            setMessages((prev) => [...prev, newMessage]);
            if (isUserAtBottom()) setTimeout(scrollToBottom, 50);
        } else {
            processUnreadMessage(newMessage);
            sendDeliveredWithRetry(newMessage.clientId);
        }
    }, [recipient.username, processUnreadMessage, isUserAtBottom, scrollToBottom]);

    const {
        connected,
        publish,
        disconnect,
    } = useChatSocket({
        baseApiUrl: BASE_API_URL,
        username,
        onIncomingMessage: handleIncomingMessage,
        onDeliveredMessage: handleDeliveredMessage,
        onDeliveredMessages: handleDeliveredMessages,
        onReadMessage: handleReadMessage,
        onStatus: handleStatusUpdate,
        onConnectionIssue: (message) => showInfo({success: false, message}),
    });

    const sendStatus = useCallback((status, isOnline) => {
        const storedUsername = localStorage.getItem('username');
        if (!storedUsername) return;
        publish('/app/send-status', JSON.stringify({
            username: storedUsername,
            status,
            isOnline,
        }));
    }, [publish]);

    const sendReadReceipt = useCallback((clientId) => {
        publish('/app/read/message', clientId);
    }, [publish]);

    const sendDeliveredReceiptBulk = useCallback((targetRecipient) => {
        const storedUsername = localStorage.getItem('username');
        if (!storedUsername || storedUsername === targetRecipient) return;
        publish('/app/set-delivered/messages', JSON.stringify({
            sender: targetRecipient,
            receiver: storedUsername,
        }));
    }, [publish]);

    const markMessagesAsRead = useCallback(() => {
        if (!recipient.username) return;
        const unreadDomMessages = document.querySelectorAll('.message-item.unread');

        if (!observerRef.current) {
            observerRef.current = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.remove('unread');
                        observerRef.current.unobserve(entry.target);
                        sendReadReceipt(entry.target.id);
                    }
                });
            }, {
                threshold: 0.8,
                root: messageListRef.current,
            });
        }

        unreadDomMessages.forEach((message) => observerRef.current.observe(message));
        setUnreadMessages((prev) => ({...prev, [recipient.username]: 0}));
    }, [recipient.username, sendReadReceipt]);

    const fetchUsers = useCallback(() => {
        getActiveChats().then((response) => {
            if (response.success) {
                lastErrorRef.current = '';
                setUsers(response.data || []);
            } else {
                pushErrorOnce(response.message, 'Failed to load active chats.');
            }
        }).catch((error) => {
            const message = error?.message || 'Failed to fetch users. Check your connection and try refreshing the page.';
            pushErrorOnce(message, 'Failed to fetch users. Check your connection and try refreshing the page.');
        });
    }, [pushErrorOnce]);

    const fetchMessages = useCallback((selectedRecipient) => {
        if (!username || !selectedRecipient) {
            setMessages([]);
            return;
        }

        getMessagesByRecipient(username, selectedRecipient).then((response) => {
            if (response.success) {
                setMessages((response.data || []).reverse());
            } else {
                pushErrorOnce(response.message, 'Failed to fetch messages.');
            }
        }).catch((error) => {
            const message = error?.message || 'Failed to fetch messages. Check your connection.';
            pushErrorOnce(message, 'Failed to fetch messages. Check your connection.');
        });
    }, [username, pushErrorOnce]);

    const fetchUnreadMessages = useCallback(() => {
        const storedUsername = localStorage.getItem('username');
        if (!storedUsername) return;

        getUnreadMessagesByUsername(storedUsername).then((response) => {
            if (response.success) {
                (response.data || []).forEach((message) => processUnreadMessage(message));
            } else {
                pushErrorOnce(response.message, 'Failed to fetch unread messages.');
            }
        }).catch((error) => {
            const message = error?.message || 'Failed to fetch messages. Check your connection.';
            pushErrorOnce(message, 'Failed to fetch messages. Check your connection.');
        });
    }, [processUnreadMessage, pushErrorOnce]);

    useEffect(() => {
        publishRef.current = publish;
    }, [publish]);

    useEffect(() => {
        usersRef.current = users;
    }, [users]);

    useEffect(() => {
        setIsClient(true);
        const storedUsername = localStorage.getItem('username');
        if (storedUsername) setUsername(storedUsername);
        else logout();

        setWindowWidth(window.innerWidth);
        const handleResize = () => setWindowWidth(window.innerWidth);

        fetchUsers();
        fetchUnreadMessages();

        window.addEventListener('resize', handleResize);

        const interval = setInterval(() => {
            setNow(Date.now());
        }, 5000);

        return () => {
            window.removeEventListener('resize', handleResize);
            clearInterval(interval);
        };
    }, [fetchUnreadMessages, fetchUsers]);

    useEffect(() => {
        setDarkMode(localStorage.getItem('theme') === 'dark');
    }, []);

    useEffect(() => {
        const scrollNode = messageListRef.current;
        if (!scrollNode) return undefined;
        const onScroll = () => markMessagesAsRead();
        scrollNode.addEventListener('scroll', onScroll);
        return () => scrollNode.removeEventListener('scroll', onScroll);
    }, [markMessagesAsRead]);

    useEffect(() => {
        let offlineTimeout = null;

        const handleFocus = () => {
            if (offlineTimeout) {
                clearTimeout(offlineTimeout);
                offlineTimeout = null;
            }
            sendStatus('online', true);
        };

        const handleBlur = () => {
            offlineTimeout = setTimeout(() => {
                sendStatus('offline', false);
            }, 3000);
        };

        window.addEventListener('keydown', handleEscapePress);
        window.addEventListener('focus', handleFocus);
        window.addEventListener('blur', handleBlur);

        return () => {
            window.removeEventListener('keydown', handleEscapePress);
            window.removeEventListener('focus', handleFocus);
            window.removeEventListener('blur', handleBlur);
            if (offlineTimeout) clearTimeout(offlineTimeout);
        };
    }, [emojiPickerVisible, sendStatus, username]);

    useEffect(() => {
        if (!connected) return;
        sendStatus('online', true);
        usersRef.current.forEach((user) => sendDeliveredReceiptBulk(user.username));
    }, [connected, sendDeliveredReceiptBulk, sendStatus]);

    useEffect(() => {
        if (!recipient.username) {
            setMessages([]);
            return;
        }

        setEmojiPickerVisible(false);
        setMessageText('');
        fetchMessages(recipient.username);

        setTimeout(() => {
            const firstUnread = document.querySelector('.message-item.unread');
            if (firstUnread) {
                firstUnread.scrollIntoView({behavior: 'smooth', block: 'center'});
                setTimeout(() => markMessagesAsRead(), 200);
            } else {
                focusOnLastMessage();
            }
        }, 500);

        inputRef.current?.focus({preventScroll: true});
    }, [recipient, fetchMessages, focusOnLastMessage, markMessagesAsRead]);

    useEffect(() => {
        if (isUserAtBottom()) scrollToBottom();
    }, [messages, isUserAtBottom, scrollToBottom]);

    useEffect(() => () => {
        observerRef.current?.disconnect();
    }, []);

    const toggleEmojiPicker = (e) => {
        e.preventDefault();
        if (!emojiPickerVisible) {
            setEmojiPickerPosition({left: e.clientX});
        }
        setEmojiPickerVisible((prev) => !prev);
    };

    const handleEmojiSelected = (emoji) => {
        const inputElement = inputRef.current;
        const caretPosition = inputElement.selectionStart;
        setMessageText((prev) => {
            const head = prev.substring(0, caretPosition);
            const tail = prev.substring(caretPosition);
            return head + emoji.emoji + tail;
        });

        requestAnimationFrame(() => {
            inputElement.setSelectionRange(caretPosition + emoji.emoji.length, caretPosition + emoji.emoji.length);
        });
    };

    const formatTimeAgo = (timeString) => {
        const sentTime = new Date(timeString.replace(' ', 'T'));
        const diffInSeconds = Math.floor((now - sentTime) / 1000);

        if (diffInSeconds < 5) return 'just now';
        if (diffInSeconds < 60) return `${diffInSeconds} second${diffInSeconds === 1 ? '' : 's'} ago`;

        if (diffInSeconds < 3600) {
            const dif = Math.floor(diffInSeconds / 60);
            return `${dif} minute${dif === 1 ? '' : 's'} ago`;
        }

        if (diffInSeconds < 86400) {
            const dif = Math.floor(diffInSeconds / 3600);
            return `${dif} hour${dif === 1 ? '' : 's'} ago`;
        }

        const dif = Math.floor(diffInSeconds / 86400);
        return `${dif} day${dif === 1 ? '' : 's'} ago`;
    };

    const handleMessageChange = (e) => {
        setMessageText(e.target.value);
    };

    const handleRecipientChange = (user) => {
        setRecipient(user);
        setUserStatus(user.status);
    };

    const handleRecipientChangeFromSelect = (e) => {
        e.preventDefault();
        const selectedUser = users.find((user) => user.username === e.target.value);
        setRecipient(selectedUser || {username: '', status: ''});
    };

    const handleBack = () => {
        setRecipient({username: '', status: ''});
    };

    const handleSendMessage = (e) => {
        e.preventDefault();

        const currentDate = new Date();
        const timeStamp = `_${currentDate.getUTCFullYear()}${currentDate.getMonth()}${currentDate.getDate()}${currentDate.getHours()}${currentDate.getMinutes()}${currentDate.getSeconds()}${currentDate.getMilliseconds()}`;
        const offset = currentDate.getTimezoneOffset();
        const sentAt = new Date(currentDate.getTime() - offset * 60000).toISOString().slice(0, 19);

        const messageData = {
            clientId: `${username}_${recipient.username}${timeStamp}`,
            sender: username,
            receiver: recipient.username,
            message: messageText,
            sentAt,
        };

        if (!recipient.username) {
            alert('Please select a recipient');
            document.getElementById('phone-to-search')?.focus();
            return;
        }

        if (!messageText.trim()) {
            alert('Please enter a message');
            document.getElementById('message')?.focus();
            return;
        }

        if (!publish('/app/send', JSON.stringify(messageData))) {
            showInfo({success: false, message: 'Connection is offline. Please wait for reconnect.'});
            return;
        }

        setMessages((prev) => [...prev, messageData]);
        setMessageText('');
        setTimeout(scrollToBottom, 50);
    };

    const handleSearchPhoneChange = (value) => {
        setPhoneToSearch(value);
    };

    const handleSearchByPhone = (e) => {
        e.preventDefault();

        getByPhone(phoneToSearch).then((response) => {
            if (response.success && response.data) {
                const newRecipient = response.data;
                if (!newRecipient.allowReceiveMessage) {
                    showInfo({success: false, message: 'This user does not receive any message currently.'});
                    return;
                }
                const isInActiveChats = users.some((user) => user.username === newRecipient.username);
                setRecipient(newRecipient);
                setUserStatus(newRecipient.status);
                setPhoneToSearch('');
                if (!isInActiveChats) {
                    setUsers((prev) => [...prev, newRecipient]);
                }
            } else {
                showInfo({success: false, message: 'Not found any user for this phone.'});
            }
        });
    };

    const handleLogOut = () => {
        sendStatus('offline', false);
        disconnect();
        logout();
    };

    function handleEscapePress(e) {
        if (e.key === 'Escape') {
            if (emojiPickerVisible) setEmojiPickerVisible(false);
            else setRecipient({username: '', status: ''});
        }
    }

    const handleUserSettings = (e) => {
        e.preventDefault();
        navigate('/settings');
    };

    return (
        <div className='chat-page-shell'>
            <link rel='stylesheet' href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'/>

            <Title/>
            <section className='chat-shell'>
                <aside className='chat-sidebar'>
                    <h2 className='subtitle chat-user-subtitle'>
                        <i className='fas fa-user-circle'></i>
                        You are logged in as <span className='user-title' onClick={handleUserSettings}><u><strong>{username}</strong></u></span>
                        <p onClick={handleLogOut} className='link-btn'>Log out</p>
                    </h2>

                    <div className='search-container'>
                        <form onSubmit={handleSearchByPhone} className='form-grid compact'>
                            <label htmlFor='phone-to-search'>Search by phone</label>
                            <PhoneInput id='phone-to-search'
                                        onFocus={() => setEmojiPickerVisible(false)}
                                        title='Search by phone'
                                        onChange={handleSearchPhoneChange}
                                        value={phoneToSearch}
                                        international={true}
                                        defaultCountry='AZ'
                                        withCountryCallingCode={true}
                                        countryCallingCodeEditable={false}
                                        className='react-phone-number-input'
                            />
                        </form>
                    </div>

                    <div className='user-list'>
                        {windowWidth <= 768 ? (
                            <select value={recipient.username}
                                    onChange={handleRecipientChangeFromSelect}
                                    className={`dropdown ${recipient.username ? '' : 'not-selected'}`}>
                                <option value=''>--not selected--</option>
                                {users.map((user, index) => (
                                    <option key={index} id={`user-${user.username}`} value={user.username}>
                                        {unreadMessages[user.username] > 0
                                            ? `${user.username} (${unreadMessages[user.username]})`
                                            : user.username}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            users.map((user, index) => (
                                <div key={index}
                                     id={`user-${user.username}`}
                                     className={`user-item ${recipient.username === user.username ? 'selected' : ''}`}
                                     onClick={() => handleRecipientChange(user)}>
                                    {user.username}
                                    {unreadMessages[user.username] > 0 && <span className='unread-badge'>{unreadMessages[user.username]}</span>}
                                </div>
                            ))
                        )}
                    </div>
                </aside>

                <section className='chat-main'>
                    <div className={`selected-recipient-title ${recipient.username ? '' : 'hidden'}`}>
                        <span id='back' onClick={handleBack} className='fas fa-arrow-left'></span>
                        <Link to={`/user-info?username=${recipient.username}`}>
                            {recipient.username} <span className={`status-indicator ${userStatus}`}>{userStatus}</span>
                        </Link>
                    </div>

                    <div id='main-content-container' className='main-content-container' ref={messageListRef}>
                        <ul id='message-list' className='message-list'>
                            {messages.map((message, index) => (
                                <li key={index}>
                                    <div id={message.clientId}
                                         className={`message-item ${message.sender === username ? 'message-item-right' : 'message-item-left'} ${(!message.readAt && message.sender === recipient.username) ? 'unread' : ''}`}>
                                        <span className={`message-item-menu ${message.sender === username ? 'message-item-menu-right' : 'message-item-menu-left'}`}>...</span>
                                        <div id={`menu_${index}`} className='message-item-menu-list'>
                                            <ul>
                                                <li>Delete</li>
                                                <li>Edit</li>
                                            </ul>
                                        </div>
                                        {message.message}
                                        <span className='message-item-footer' title={`Sent at: ${message.sentAt}`}>
                                            {formatTimeAgo(message.sentAt)}
                                            <p className={`message-item-indicator ${message.readAt ? 'read' : (message.deliveredAt ? 'delivered' : '')}`}
                                               title={`Delivered at: ${message.deliveredAt}; Read at: ${message.readAt}`}>
                                                <i className={`fa ${(message.sender === username) ? ((message.readAt || message.deliveredAt) ? 'fa-check-double' : 'fa-check') : ''}`}></i>
                                            </p>
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <div ref={messageEndRef}></div>
                    </div>

                    <form onSubmit={handleSendMessage} className={`message-input-form ${recipient.username ? '' : 'hidden'}`}>
                        <p className='fas fa-smile link-btn' onClick={toggleEmojiPicker}></p>
                        <input id='message'
                               name='message'
                               value={messageText}
                               onChange={handleMessageChange}
                               type='text'
                               placeholder='Type your message'
                               autoComplete='off'
                               ref={inputRef}
                        />
                        <button type='submit' className='btn fas fa-paper-plane'></button>
                    </form>
                </section>
            </section>

            {isClient && (
                <div style={emojiPickerPosition} className={`emoji-picker ${emojiPickerVisible ? '' : 'hidden'}`}>
                    <Suspense fallback={<div>Loading...</div>}>
                        <EmojiPicker theme={darkMode ? Theme.DARK : Theme.LIGHT} onEmojiClick={handleEmojiSelected}/>
                    </Suspense>
                </div>
            )}

            <Info info={info} key={infoKey}/>
            <div className='page-floating-actions'>
                <ToggleTheme/>
            </div>
        </div>
    );
}
