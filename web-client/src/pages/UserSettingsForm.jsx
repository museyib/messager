import React, {useEffect, useMemo, useRef, useState} from "react";
import {checkForExistence, getByUsername} from "../api/users.js";
import Title from "./TitleFragment.jsx";
import Info from "./InfoFragment.jsx";
import ToggleTheme from "./ToggleThemeFragment.jsx";
import axiosInstance, {getApiErrorMessage} from "../api/auth.js";
import {useNavigate} from "react-router";

export default function UserSettings() {
    const navigate = useNavigate();
    const debounceTimer = useRef(null);
    const [showChangePasswordForm, setShowChangePasswordForm] = useState(false);
    const [info, setInfo] = useState(null);
    const [infoKey, setInfoKey] = useState(0);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
    const [formData, setFormData] = useState({
        id: null,
        username: '',
        email: '',
        phone: '',
        allowReceiveMessage: false,
        showContactInformation: false,
        showReadReceipt: false,
        showOnlineStatus: false,

    });
    const [initialFormData, setInitialFormData] = useState(null);
    const [fieldRequirePrompted, setFieldRequirePrompted] = useState(false);
    const [invalidFields, setInvalidFields] = useState({
        username: false,
        email: false,
        phone: false,
    });

    const formReady = useMemo(() => {
        return !invalidFields.username && !invalidFields.email && !invalidFields.phone;
    }, [invalidFields]);

    useEffect(() => {
        const username = localStorage.getItem('username');

        getByUsername(username).then(response => {
            if (response.success && response.data) {
                const userData = response.data;
                setFormData({
                    id: userData.id,
                    username: userData.username || '',
                    email: userData.email || '',
                    phone: userData.phone || '',
                    allowReceiveMessage: userData.allowReceiveMessage || false,
                    showContactInformation: userData.showContactInformation || false,
                    showReadReceipt: userData.showReadReceipt || false,
                    showOnlineStatus: userData.showOnlineStatus || false,
                });
                setInitialFormData({
                    username: userData.username || '',
                    email: userData.email || '',
                    phone: userData.phone || '',
                });
            }
            else {
                showInfo({
                    success: false,
                    message: 'Not found any user for this phone.'
                })
            }
        })

        return () => {
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }
        };
    }, []);

    const showInfo = (info) => {
        setInfo(info);
        setInfoKey((prev) => prev + 1);
        setFieldRequirePrompted(!info.success)
    }

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        if (name === "currentPassword") {
            setCurrentPassword(value);
        }
        if (name === "newPassword") {
            setNewPassword(value);
        }
        else if (name === "newPasswordConfirm") {
            setNewPasswordConfirm(value);
        }
    }

    const handleChange = (e) => {
        const { name, type, checked, value } = e.target;
        if (type === 'checkbox')
            setFormData((prev) => ({...prev, [name]: checked}));
        else
            setFormData((prev) => ({ ...prev, [name]: value }));

        if (name === 'username' || name === 'phone' || name === 'email') {
            if (initialFormData && initialFormData[name] === value) {
                setInvalidFields((prev) => ({...prev, [name]: false}));
            }
            clearTimeout(debounceTimer.current);
            debounceTimer.current = setTimeout(() => {
                if (initialFormData && initialFormData[name] === value) {
                    return;
                }
                checkForExistence(name, value).then((response) => {
                    if (response.data) {
                        setInvalidFields((prev) => ({...prev, [name]: true}));
                        showInfo({
                            success: false,
                            message: response.message,
                        });
                    } else {
                        setInvalidFields((prev) => ({...prev, [name]: false}));
                    }
                }).catch((error) => {
                    setInvalidFields((prev) => ({...prev, [name]: true}));
                    showInfo( {
                        success: false,
                        message: error.message,
                    })
                })
            }, 1000);
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!formData.username || !formData.email || !formData.phone) {
            showInfo({
                success: false,
                message: 'All fields are required'
            });
            return;
        }

        if (!formReady) {
            showInfo( {
                success: false,
                message: 'Check your input data and retry.'
            });
            return;
        }
        axiosInstance.patch('/users/update', formData).then(() => {
            localStorage.setItem('username', formData.username);
            showInfo({
                success: true,
                message: 'Changes saved successfully.',
            });
        }).catch(error => {
            showInfo({
                success: false,
                message: getApiErrorMessage(error, "Failed to save changes."),
            });
        });
    }

    const handleSavePassword = (e) => {
        e.preventDefault();
        if (newPassword !== newPasswordConfirm) {
            showInfo({
                success: false,
                message: 'Passwords do not match!',
            })
        } else if (newPassword === currentPassword) {
            showInfo({
                success: false,
                message: 'New password must differ than current password!',
            })
        } else {
            const username = localStorage.getItem('username');
            axiosInstance.post('/users/change-password', {
                username: username,
                currentPassword: currentPassword,
                newPassword: newPassword
            }).then((response) => {
                showInfo({
                    success: true,
                    message: response.data.message,
                })
            }).catch(error => {
                showInfo({
                    success: false,
                    message: getApiErrorMessage(error, "Failed to change password."),
                })
            })
        }
    }

    const handleBack = () => {
        navigate('/chat');
    }

    return (
        <div className='page-shell'>
            <link rel='stylesheet' href={'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'}/>
            <Title />
            <section className='card-panel settings-panel'>
                <div className='section-header'>
                    <span id='back' onClick={handleBack} className='fas fa-arrow-left'></span>
                    <h2 className='subtitle'>User Settings</h2>
                </div>
                <p className='link-btn' onClick={() => setShowChangePasswordForm(!showChangePasswordForm)}>
                    {!showChangePasswordForm ? 'Change Password' : 'Edit User Settings'}
                </p>
                <div className={showChangePasswordForm ? '' : 'hidden'}>
                    <form onSubmit={handleSavePassword} className='form-grid'>
                        <div className='form-row'>
                            <label htmlFor='currentPassword'>Current Password</label>
                            <input
                                id='currentPassword'
                                type='password'
                                name='currentPassword'
                                value={currentPassword}
                                onChange={handlePasswordChange}
                                required
                            />
                        </div>
                        <div className='form-row'>
                            <label htmlFor='newPassword'>New Password</label>
                            <input
                                id='newPassword'
                                type='password'
                                name='newPassword'
                                value={newPassword}
                                onChange={handlePasswordChange}
                                required
                            />
                        </div>
                        <div className='form-row'>
                            <label htmlFor='newPasswordConfirm'>New Password (Repeat)</label>
                            <input
                                id='newPasswordConfirm'
                                type='password'
                                name='newPasswordConfirm'
                                value={newPasswordConfirm}
                                onChange={handlePasswordChange}
                                required
                            />
                        </div>
                        <div className='form-actions'>
                            <input type='submit' className='btn' value='Change password' />
                        </div>
                    </form>
                </div>
                <form onSubmit={handleSave} className={`form-grid ${!showChangePasswordForm? '' : 'hidden'}`}>
                    <div className='form-row'>
                        <label htmlFor='email'>Email</label>
                        <input
                            id='email'
                            type='email'
                            name='email'
                            value={formData.email}
                            onChange={handleChange}
                            className={(fieldRequirePrompted && !formData.email) || invalidFields.email ? 'input-invalid' : ''}
                        />
                    </div>
                    <div className='form-row'>
                        <label htmlFor='username'>Username</label>
                        <input
                            id='username'
                            type='text'
                            name='username'
                            value={formData.username}
                            onChange={handleChange}
                            className={(fieldRequirePrompted && !formData.username) || invalidFields.username ? 'input-invalid' : ''}
                        />
                    </div>
                    <div className='form-row'>
                        <label htmlFor='phone'>Phone</label>
                        <input
                            id='phone'
                            type='text'
                            name='phone'
                            value={formData.phone}
                            onChange={handleChange}
                            className={(fieldRequirePrompted && !formData.phone) || invalidFields.phone ? 'input-invalid' : ''}
                        />
                    </div>
                    <div className='form-switch-grid'>
                        <label className='switch-row' htmlFor='allowReceiveMessage'>Allow Receive Message
                            <input id='allowReceiveMessage'
                                   type='checkbox'
                                   name='allowReceiveMessage'
                                   checked={formData.allowReceiveMessage}
                                   onChange={handleChange}
                            />
                        </label>
                        <label className='switch-row' htmlFor='showContactInformation'>Show Contact Information
                            <input id='showContactInformation'
                                   type='checkbox'
                                   name='showContactInformation'
                                   checked={formData.showContactInformation}
                                   onChange={handleChange}
                            />
                        </label>
                        <label className='switch-row' htmlFor='showReadReceipt'>Show Read Receipt
                            <input id='showReadReceipt'
                                   type='checkbox'
                                   name='showReadReceipt'
                                   checked={formData.showReadReceipt}
                                   onChange={handleChange}
                            />
                        </label>
                        <label className='switch-row' htmlFor='showOnlineStatus'>Show Online Status
                            <input id='showOnlineStatus'
                                   type='checkbox'
                                   name='showOnlineStatus'
                                   checked={formData.showOnlineStatus}
                                   onChange={handleChange}
                            />
                        </label>
                    </div>
                    <div className='form-actions'>
                        <input type='submit' className='btn' value='Save'/>
                    </div>
                </form>
            </section>

            <Info info={info} key={infoKey}/>

            <div className="page-floating-actions">
                <ToggleTheme />
            </div>
        </div>
    )
}
