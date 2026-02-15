import Title from "./TitleFragment.jsx";
import React, {useEffect, useState} from "react";
import ToggleTheme from "./ToggleThemeFragment.jsx";
import axiosInstance, {getApiErrorMessage} from "../api/auth.js";
import Info from "./InfoFragment.jsx";
import {useNavigate, useSearchParams} from "react-router";

export default function UserInfo() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [info, setInfo] = useState(null);
    const [infoKey, setInfoKey] = useState(0);
    const [user, setUser] = useState({
        id: '',
        username: '',
        email: '',
        phone: ''
    })

    useEffect(() => {
        const username = searchParams.get('username');
        axiosInstance.get('/users/overview', {
            params: { username }
        }).then((response) => {
            setUser(response.data || {});
        }).catch((error) => {
            showInfo({
                success: false,
                message: getApiErrorMessage(error, "Failed to fetch user overview."),
            })
        })
    }, [])


    const showInfo = (info) => {
        setInfo(info);
        setInfoKey((prev) => prev + 1);
    }

    const handleBack = () => {
        navigate('/chat');
    }

    return (

        <div className='page-shell'>
            <link rel='stylesheet' href={'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'}/>
            <Title />
            <section className='card-panel info-panel'>
                <div className='section-header'>
                    <span id='back' onClick={handleBack} className='fas fa-arrow-left'></span>
                    <h2 className='subtitle'>Contact Overview</h2>
                </div>
                <div className='info-grid'>
                    <div className='info-row'><strong>Username</strong><span>{user.username || "-"}</span></div>
                    <div className='info-row'><strong>Email</strong><span>{user.email || "-"}</span></div>
                    <div className='info-row'><strong>Phone</strong><span>{user.phone || "-"}</span></div>
                </div>
            </section>

            <div className="page-floating-actions">
                <ToggleTheme />
            </div>
            <Info info={info} key={infoKey}/>
        </div>
    )
}
