import { useState, useEffect } from "react";
import { AuthContext } from "./AuthCont";
import { checkSession, logoutUser } from "../api/authApi";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadSession() {
            try {
                const currentUser = await checkSession();
                setUser(currentUser);
            } catch (error) {
                console.error("Session check failed:", error);
            } finally {
                setLoading(false);
            }
        }

        loadSession();
    }, []);

    async function logout() {
        await logoutUser();
        setUser(null);
    }

    return (
        <AuthContext.Provider value={{ user, setUser, loading, logout }}>
            {children}
        </AuthContext.Provider>
    );
}