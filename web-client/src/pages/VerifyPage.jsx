import React, {useEffect, useState} from 'react';
import axiosInstance, {getApiErrorMessage} from '../api/auth.js';
import {useNavigate} from 'react-router';
import ToggleTheme from './ToggleThemeFragment.jsx';
import Info from './InfoFragment.jsx';
import Title from "./TitleFragment.jsx";
import {VERIFICATION_TIMEOUT_SECONDS} from "../api/constants.js";

const useCountDownTimer = (initialTime) => {
    const [countDown, setCountDown] = useState(initialTime);

    useEffect(() => {
        const storedTime = localStorage.getItem('verificationCountDown');
        if (storedTime) {
            setCountDown(Number(storedTime));
        }
    }, []);

    useEffect(() => {
        if (countDown > 0) {
            const interval = setInterval(() => {
                const newCountDown = countDown - 1;
                setCountDown(newCountDown);
                localStorage.setItem('verificationCountDown', newCountDown.toString());
            }, 1000);

            return () => clearInterval(interval);
        }
    }, [countDown]);

    const restartTimer = () => {
        setCountDown(VERIFICATION_TIMEOUT_SECONDS);
        localStorage.setItem('verificationCountDown', VERIFICATION_TIMEOUT_SECONDS.toString());
    }

    return {countDown, restartTimer};
}

export default function Verify() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');

    const [info, setInfo] = useState(null);
    const [infoKey, setInfoKey] = useState(0);
    const {countDown, restartTimer} = useCountDownTimer(VERIFICATION_TIMEOUT_SECONDS);

    useEffect(() => {
        setEmail(localStorage.getItem('email'));
    }, []);

    const showInfo = (info) => {
        setInfo(info);
        setInfoKey((prev) => prev + 1);
    }

    const handleChange = (e) => {
        e.preventDefault();
        const {name, value} = e.target;
        if (name === 'email') {
            setEmail(value);
        }
        else if (name === 'verificationCode') {
            setVerificationCode(value);
        }
    }

    const handleVerify = (e) => {
        e.preventDefault();

        if (email) {
            axiosInstance.post('/users/verify', {
                code: verificationCode,
                email: email,
                timeoutSeconds: VERIFICATION_TIMEOUT_SECONDS
            }).then(() => {
                showInfo({
                    success: true,
                    message: 'Verification code was successfully verified. You can log in now.',
                })
                setTimeout(() => navigate('/login'), 1000);

            }).catch((error) => {
                showInfo({
                    success: false,
                    message: getApiErrorMessage(error, "Verification failed."),
                })
                if (error?.response?.status === 410) {
                    restartTimer();
                }
            })
        }
    }

    return (
        <div className='page-shell'>
            <Title />
            <section className='card-panel auth-panel'>
                <h2 className='subtitle'>Verify Your Account</h2>
                <p className='page-subheading'>Enter the code sent to your email. The code expires in:</p>
                <h3 className='timer-value'>{`${Math.floor(countDown/60)}:${(countDown%60).toString().padStart(2, "0")}`}</h3>

                <form onSubmit={handleVerify} className='form-grid'>
                    <div className='form-row'>
                        <label htmlFor='email'>E-mail</label>
                        <input id='email'
                               type='text'
                               name='email'
                               value={email}
                               placeholder='Enter e-mail address'
                               autoComplete='email'
                               onChange={handleChange} />
                    </div>
                    <div className='form-row'>
                        <label htmlFor='verificationCode'>Verification code</label>
                            <input id='verificationCode'
                                   type='text'
                                   name='verificationCode'
                                   value={verificationCode}
                                   placeholder='Enter verification code'
                                   onChange={handleChange} />
                    </div>
                    <div className='form-actions'>
                        <input type='submit' className='btn' value='Verify' />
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
