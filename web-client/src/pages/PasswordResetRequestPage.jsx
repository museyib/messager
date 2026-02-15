import Title from "./TitleFragment.jsx";
import React, {useState} from "react";
import Info from "./InfoFragment.jsx";
import ToggleTheme from "./ToggleThemeFragment.jsx";
import axiosInstance, {getApiErrorMessage} from "../api/auth.js";

export default function SendPasswordResetRequest() {
    const [info, setInfo] = useState(null);
    const [infoKey, setInfoKey] = useState(0);
    const [email, setEmail] = useState("");

    const showInfo = (info) => {
        setInfo(info);
        setInfoKey((prev) => prev + 1);
    }

    const handleChange = (e) => {
        setEmail(e.target.value);
    }

    const handleReset = (e) => {
        e.preventDefault();

        if (email) {
            axiosInstance.post(`/users/send-password-reset-request?email=${email}`).then((res) => {
                showInfo({
                    success: true,
                    message: res.data.message,
                })
            }).catch((error) => {
                showInfo({
                    success: false,
                    message: getApiErrorMessage(error, "Failed to send password reset request."),
                })
            })
        }
    }

    return (
        <div className='page-shell'>
            <Title />
            <section className='card-panel auth-panel'>
                <h2 className='subtitle'>Reset Password</h2>
                <p className='page-subheading'>Enter your email and we will send a reset link.</p>

                <form onSubmit={handleReset} className='form-grid'>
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
                    <div className='form-actions'>
                        <input type='submit' className='btn' value='Send request' />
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
