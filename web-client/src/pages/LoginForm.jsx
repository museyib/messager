import React, {useEffect, useState} from 'react';
import {useNavigate} from 'react-router';
import axiosInstance, {getApiErrorMessage} from '../api/auth.js';
import ToggleTheme from './ToggleThemeFragment.jsx';
import Info from './InfoFragment.jsx';
import Title from "./TitleFragment.jsx";

export default function Login() {
    const [info, setInfo] = useState(null);
    const [fieldRequirePrompted, setFieldRequirePrompted] = useState(false);
    const [infoKey, setInfoKey] = useState(0);

    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });

    const navigate = useNavigate();

    useEffect(() => {
        setFormData({
            username: '',
            password: '',
        })
    }, []);

    const showInfo = (info) => {
        setInfo(info);
        setInfoKey((prev) => prev + 1);
        setFieldRequirePrompted(!info.success)
    }

    const handleChange = (e) => {
        const {name, value} = e.target;
        setFormData((prev) => ({...prev, [name]: value}));
    };

    const handleLogin = (e) => {
        e.preventDefault();

        if (!formData.username || !formData.password) {
            showInfo({
                success: false,
                message: 'All fields are required!'
            });
            return;
        }

        axiosInstance.post('/auth/token', formData).then((response) => {
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('username', formData.username);
            localStorage.setItem("logStatus", true);
            showInfo({
                success: true,
                message: 'Login is successful. You will be redirected to chat page now.'
            });
            setTimeout(() => navigate('/chat'), 1000);
        }).catch((error) => {
            showInfo({
                success: false,
                message: 'Login failed: ' + getApiErrorMessage(error, "Invalid credentials")
            })
        });
    };

    const handleRegister = (e) => {
        e.preventDefault();
        navigate('/register');
    }

    const handleResetPassword = (e) => {
        e.preventDefault();
        navigate('/send-password-reset-request');
    }

    return (
        <div className='page-shell'>
            <Title/>
            <section className='card-panel auth-panel'>
                <h2 className='subtitle'>Welcome Back</h2>
                <p className='page-subheading'>Sign in to open your message inbox.</p>

                <form onSubmit={handleLogin} className='form-grid'>
                    <div className='form-row'>
                        <label htmlFor='username'>Username</label>
                        <input
                            id='username'
                            type='text'
                            name='username'
                            value={formData.username}
                            autoComplete='username'
                            onChange={handleChange}
                            className={(fieldRequirePrompted && !formData.username) ? 'input-invalid' : ''}
                        />
                    </div>
                    <div className='form-row'>
                        <label htmlFor='password'>Password</label>
                        <input
                            id='password'
                            type='password'
                            name='password'
                            value={formData.password}
                            onChange={handleChange}
                            className={(fieldRequirePrompted && !formData.password) ? 'input-invalid' : ''}
                        />
                    </div>
                    <div className='form-actions'>
                        <input type='submit' className='btn' value='Login'/>
                    </div>
                    <div className='form-helper'>
                        <h6>Or create new account: <span onClick={handleRegister} className='link-btn'>Register</span></h6>
                        <h6><span onClick={handleResetPassword} className='link-btn'>Forgot password?</span></h6>
                    </div>
                </form>
            </section>

            <Info info={info} key={infoKey}/>

            <div className="page-floating-actions">
                <ToggleTheme/>
            </div>
        </div>
    );
}
