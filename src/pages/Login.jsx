import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router";
import { loginUser } from "../api/authApi";
import "../styles/Auth.css";
import { AuthContext } from "../context/AuthCont";


function Login() {
    const navigate = useNavigate();
    const { setUser } = useContext(AuthContext);

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData({
            ...formData,
            [name]: value
        });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        try {
            setLoading(true);

            const data = await loginUser(formData);

            setUser(data.user);

            if (data.user.role === "admin") {
                navigate("/admin");
            } else {
                navigate("/");
            }
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="authPage">
            <div className="authContainer">
                <span className="authEyebrow">WELCOME BACK TO BIRCH</span>

                <h1>Welcome Back</h1>

                <p className="authDescription">
                    Log in to continue your dining experience.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        name="email"
                        placeholder="Email Address"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />

                    {error && <p className="authError">{error}</p>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging In..." : "Log In"}
                    </button>
                </form>

                <p className="authSwitch">
                    Don't have an account? <Link to="/register">Create Account</Link>
                </p>
            </div>
        </main>
    );
}

export default Login;
