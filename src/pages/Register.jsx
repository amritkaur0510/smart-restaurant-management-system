import "../styles/Auth.css"
import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router";
import { registerUser } from "../api/authApi";
import { AuthContext } from "../context/AuthCont";

function Register() {

    const navigate = useNavigate();
    const { setUser } = useContext(AuthContext);

    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        password: ""
    });

    const [confirmPassword, setConfirmPassword] = useState("");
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

        if (formData.password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        try {
            setLoading(true);

            const data = await registerUser(formData);

            setUser(data.user);
            navigate("/");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="authPage">
            <div className="authContainer">
                <span className="authEyebrow">WELCOME TO BIRCH</span>

                <h1>Create Your Account</h1>

                <p className="authDescription">
                    Join us and make every dining experience special.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="authNameFields">
                        <input
                            type="text"
                            name="first_name"
                            placeholder="First Name"
                            value={formData.first_name}
                            onChange={handleChange}
                            required
                        />

                        <input
                            type="text"
                            name="last_name"
                            placeholder="Last Name"
                            value={formData.last_name}
                            onChange={handleChange}
                            required
                        />
                    </div>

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

                    <input
                        type="password"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(event) =>
                            setConfirmPassword(event.target.value)
                        }
                        required
                    />

                    {error && <p className="authError">{error}</p>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>
                </form>

                <p className="authSwitch">
                    Already have an account? <Link to="/login">Log In</Link>
                </p>
            </div>
        </main>
    );
}

export default Register;
