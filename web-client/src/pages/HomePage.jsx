import {useNavigate} from "react-router";
import "../../app/app.css";
import React, {useEffect} from "react";
import ToggleTheme from "./ToggleThemeFragment.jsx";
import Title from "./TitleFragment.jsx";

export default function Home() {
    const navigate = useNavigate();

    useEffect(() => {
        const logStatus = localStorage.getItem("logStatus");
        if (logStatus) {
            navigate("/chat");
        }
    }, [])

    return (
        <div className="page-shell">
            <Title />
            <section className="card-panel compact">
                <h1 className="page-heading">Real-time messaging that feels instant</h1>
                <p className="page-subheading">Sign in to continue your chats or create a fresh account.</p>
                <div className="button-group">
                    <button className="btn login" onClick={() => navigate("/login")}>Login</button>
                    <button className="btn register" onClick={() => navigate("/register")}>Register</button>
                </div>
            </section>

            <div className="page-floating-actions">
                <ToggleTheme />
            </div>
        </div>
    );
}
