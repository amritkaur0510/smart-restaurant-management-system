import "../styles/Navbar.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { NavLink, useLocation, useNavigate } from "react-router";
import { useContext } from "react";
import { AuthContext } from "../context/AuthCont";

function Navbar() {
    const location = useLocation();
    const { user, logout, loading } = useContext(AuthContext);
    const navigate = useNavigate();

    const isHome = location.pathname === "/";
    const isAdmin = user?.role === "admin";

    async function handleLogout() {
        try {
            await logout();
            navigate("/");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    }

    return (
        <nav className={`myNavBar ${isHome ? "homeNavBar" : ""}`}>

            <div className="brand">
                <NavLink to="/">
                    Birch - Beyond Ordinary
                </NavLink>
            </div>

            <div className="navLinks">

                {isAdmin ? (
                    <>
                        <NavLink to="/admin">Dashboard</NavLink>
                        <NavLink to="/admin/orders">Orders</NavLink>
                        <NavLink to="/admin/menu">Menu</NavLink>
                        <NavLink to="/admin/reservations">Reservations</NavLink>
                        <NavLink to="/admin/events">Events</NavLink>
                    </>
                ) : (
                    <>
                        <NavLink to="/">Home</NavLink>
                        <NavLink to="/menu">Menu</NavLink>
                        <NavLink to="/orders">Orders</NavLink>
                        <NavLink to="/reservation">Reservations</NavLink>
                        <NavLink to="/events">Events</NavLink>
                    </>
                )}

            </div>

            <div className="navIcons">

                {!loading && (
                    user ? (
                        <>
                            {!isAdmin && (
                                <NavLink to="/cart" aria-label="Shopping cart">
                                    <i className="bi bi-cart3"></i>
                                </NavLink>
                            )}

                            <span className="welcomeUser">
                                {isAdmin ? "Admin" : `Welcome, ${user.first_name}`}
                            </span>

                            <button
                                onClick={handleLogout}
                                className="logoutButton"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <NavLink to="/cart" aria-label="Shopping cart">
                                <i className="bi bi-cart3"></i>
                            </NavLink>

                            <NavLink to="/login" aria-label="User profile">
                                <i className="bi bi-person-circle"></i>
                            </NavLink>
                        </>
                    )
                )}

            </div>

        </nav>
    );
}

export default Navbar;
