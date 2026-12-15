import { useEffect, useState } from "react";
import { Link } from "react-router";
import "../styles/AdminDashboard.css";

const API_URL = "http://localhost:5000/api";

function AdminDashboard() {
    const [orders, setOrders] = useState([]);
    const [reservations, setReservations] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        async function getDashboardData() {
            try {
                const [ordersResponse, reservationsResponse, menuResponse] =
                    await Promise.all([
                        fetch(`${API_URL}/order`, {
                            credentials: "include"
                        }),
                        fetch(`${API_URL}/reservations`, {
                            credentials: "include"
                        }),
                        fetch(`${API_URL}/menu`)
                    ]);

                if (!ordersResponse.ok || !reservationsResponse.ok || !menuResponse.ok) {
                    throw new Error("Unable to load dashboard data.");
                }

                const ordersData = await ordersResponse.json();
                const reservationsData = await reservationsResponse.json();
                const menuData = await menuResponse.json();

                setOrders(ordersData);
                setReservations(reservationsData);
                setMenuItems(menuData);

            } catch (error) {
                setMessage(error.message);
            } finally {
                setLoading(false);
            }
        }

        getDashboardData();
    }, []);

    if (loading) {
        return <p className="dashboardLoading">Loading dashboard...</p>;
    }

    const recentOrders = [...orders]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5);

    const recentReservations = [...reservations]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5);

    return (
        <div className="adminDashboardPage">

            <div className="adminDashboardHeader">
                <div>
                    <span>ADMINISTRATION</span>
                    <h1>Dashboard</h1>
                    <p>Overview of your restaurant activity.</p>
                </div>
            </div>

            {message && (
                <p className="dashboardMessage">{message}</p>
            )}

            <div className="dashboardStats">

                <div className="dashboardStatCard">
                    <span>Total Orders</span>
                    <h2>{orders.length}</h2>
                    <p>All customer orders</p>
                </div>

                <div className="dashboardStatCard">
                    <span>Total Reservations</span>
                    <h2>{reservations.length}</h2>
                    <p>All reservations</p>
                </div>

                <div className="dashboardStatCard">
                    <span>Menu Items</span>
                    <h2>{menuItems.length}</h2>
                    <p>Items in your menu</p>
                </div>

            </div>

            <div className="dashboardSections">

                <section className="dashboardSection">
                    <div className="dashboardSectionHeader">
                        <h2>Recent Orders</h2>
                        <Link to="/admin/orders">View All</Link>
                    </div>

                    {recentOrders.length === 0 ? (
                        <p className="dashboardEmpty">No orders found.</p>
                    ) : (
                        <div className="dashboardTable">

                            {recentOrders.map((order) => (
                                <div className="dashboardTableRow" key={order.order_id}>
                                    <div>
                                        <strong>Order #{order.order_id}</strong>
                                        <span>
                                            {order.first_name} {order.last_name}
                                        </span>
                                    </div>

                                    <span className={`dashboardStatus ${order.order_status}`}>
                                        {order.order_status}
                                    </span>
                                </div>
                            ))}

                        </div>
                    )}
                </section>

                <section className="dashboardSection">
                    <div className="dashboardSectionHeader">
                        <h2>Recent Reservations</h2>
                        <Link to="/admin/reservations">View All</Link>
                    </div>

                    {recentReservations.length === 0 ? (
                        <p className="dashboardEmpty">No reservations found.</p>
                    ) : (
                        <div className="dashboardTable">

                            {recentReservations.map((reservation) => (
                                <div
                                    className="dashboardTableRow"
                                    key={reservation.reservation_id}
                                >
                                    <div>
                                        <strong>
                                            Reservation #{reservation.reservation_id}
                                        </strong>
                                        <span>
                                            {reservation.first_name} {reservation.last_name}
                                        </span>
                                    </div>

                                    <span className={`dashboardStatus ${reservation.status}`}>
                                        {reservation.status}
                                    </span>
                                </div>
                            ))}

                        </div>
                    )}
                </section>

            </div>

        </div>
    );
}

export default AdminDashboard;
