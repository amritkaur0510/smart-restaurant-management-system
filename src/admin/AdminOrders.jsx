import "../styles/AdminOrders.css"
import { useState, useEffect } from "react";
import "../styles/AdminOrders.css";

const API_URL = "http://localhost:5000/api/order";

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    async function getOrders() {
        try {
            setLoading(true);

            const response = await fetch(API_URL, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Unable to load orders.");
            }

            const data = await response.json();

            const orderDetails = await Promise.all(
                data.map(async (order) => {
                    const detailsResponse = await fetch(
                        `${API_URL}/${order.order_id}`,
                        { credentials: "include" }
                    );

                    if (!detailsResponse.ok) {
                        throw new Error("Unable to load order details.");
                    }

                    return await detailsResponse.json();
                })
            );

            setOrders(orderDetails);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        getOrders();
    }, []);

    async function handleStatusChange(orderId, status) {
        try {
            const response = await fetch(`${API_URL}/${orderId}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    order_status: status
                })
            });

            if (!response.ok) {
                throw new Error("Unable to update order status.");
            }

            setMessage(`Order #${orderId} updated successfully!`);
            getOrders();

        } catch (error) {
            setMessage(error.message);
        }
    }

    if (loading) {
        return <p className="adminOrdersMessage">Loading orders...</p>;
    }

    return (
        <div className="adminOrdersPage">

            <div className="adminOrdersHeader">
                <div>
                    <h1>Customer Orders</h1>
                    <p>View and manage incoming restaurant orders.</p>
                </div>

                <button onClick={getOrders} className="refreshOrdersButton">
                    Refresh Orders
                </button>
            </div>

            {message && (
                <p className="adminOrdersMessage">{message}</p>
            )}

            {orders.length === 0 ? (
                <p className="adminOrdersMessage">No orders found.</p>
            ) : (
                <div className="adminOrdersList">

                    {orders.map((order) => (
                        <div className="adminOrderCard" key={order.order_id}>

                            <div className="adminOrderTop">
                                <div>
                                    <h3>Order #{order.order_id}</h3>
                                    <p>
                                        {new Date(order.created_at).toLocaleString()}
                                    </p>
                                </div>

                                <span className={`adminOrderStatus ${order.order_status}`}>
                                    {order.order_status}
                                </span>
                            </div>

                            <div className="adminOrderInfo">
                                <p>
                                    <strong>Customer:</strong>{" "}
                                    {order.first_name} {order.last_name}
                                </p>

                                <p>
                                    <strong>Customer ID:</strong> {order.user_id}
                                </p>

                                <p>
                                    <strong>Order Type:</strong> {order.order_type}
                                </p>

                                <p>
                                    <strong>Total:</strong> $
                                    {Number(order.total_amount).toFixed(2)}
                                </p>
                            </div>

                            <div className="adminOrderItems">
                                <h4>Ordered Items</h4>

                                {order.items?.map((item, index) => (
                                    <p key={index}>
                                        {item.name} × {item.quantity}
                                    </p>
                                ))}
                            </div>

                            <div className="adminOrderActions">
                                <label htmlFor={`status-${order.order_id}`}>
                                    Update Status
                                </label>

                                <select
                                    id={`status-${order.order_id}`}
                                    value={order.order_status}
                                    onChange={(event) =>
                                        handleStatusChange(
                                            order.order_id,
                                            event.target.value
                                        )
                                    }
                                >
                                    <option value="pending">Pending</option>
                                    <option value="preparing">Preparing</option>
                                    <option value="ready">Ready</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default AdminOrders;
