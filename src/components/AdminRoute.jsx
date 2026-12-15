import { useContext } from "react";
import { Navigate } from "react-router";
import { AuthContext } from "../context/AuthCont";

function AdminRoute({ children }) {
    const { user, loading } = useContext(AuthContext);

    if (loading) {
        return <p>Checking authentication...</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default AdminRoute;