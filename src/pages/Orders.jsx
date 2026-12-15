import { useState, useEffect } from "react";
import "../styles/Order.css";
import { useCart } from "../context/UseCart";
import { getMyOrders, getOrderDetails, updateOrder } from "../api/orderApi";
import getMenu from "../api/menuApi";



function Orders() {

    const [selectedTab, setSelectedTab] = useState("All Orders");
    const [sortOrder, setSortOrder] = useState("Newest");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderId, setOrderId] = useState("");
    const [trackedOrder, setTrackedOrder] = useState(null);
    const [trackMessage, setTrackMessage] = useState("");
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingOrder, setEditingOrder] = useState(null);
    const [editedItems, setEditedItems] = useState([]);
    const [updating, setUpdating] = useState(false);
    const [orderMessage, setOrderMessage] = useState("");
    const [menuItems, setMenuItems] = useState([]);

    const { addToCart } = useCart();


    useEffect(() => {
        async function loadOrders() {
            try {
                const data = await getMyOrders();

                const detailedOrders = await Promise.all(
                    data.map((order) => getOrderDetails(order.order_id))
                );

                const formattedOrders = detailedOrders.map((order) => {
                    const subtotal = Number(order.total_amount);
                    const tax = subtotal * 0.05;

                    return {
                        id: String(order.order_id),
                        date: order.created_at,
                        status: order.order_status.charAt(0).toUpperCase() +
                            order.order_status.slice(1),
                        items: order.items.map((item) => ({
                            item_id: item.item_id,
                            name: item.name,
                            quantity: item.quantity,
                            price: Number(item.unit_price)
                        })),
                        subtotal: subtotal,
                        tax: tax,
                        total: subtotal + tax
                    };
                });

                setOrders(formattedOrders);
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        }

        loadOrders();
    }, []);



    // Filter orders according to selected tab
    const filteredOrders = orders.filter((order) => {
        if (selectedTab === "Ongoing") {
           return ["Pending", "Preparing", "Ready"].includes(order.status);
        }

        if (selectedTab === "Completed") {
            return order.status === "Delivered";
        }

        if (selectedTab === "Cancelled") {
            return order.status === "Cancelled";
        }

        return true;
    });


    // Sort orders by date
    const sortedOrders = [...filteredOrders].sort((a, b) => {

        if (sortOrder === "Newest") {
            return new Date(b.date) - new Date(a.date);
        }

        return new Date(a.date) - new Date(b.date);
    });


    // Calculate order summary
    const totalOrders = orders.length;

    const ongoingOrders = orders.filter(
        (order) => ["Pending", "Preparing"].includes(order.status)
    ).length;

    const completedOrders = orders.filter(
        (order) => order.status === "Delivered"
    ).length;

    const cancelledOrders = orders.filter(
        (order) => order.status === "Cancelled"
    ).length;


    // Format date and time
    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-CA", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function formatTime(date) {
        return new Date(date).toLocaleTimeString("en-CA", {
            hour: "2-digit",
            minute: "2-digit"
        });
    }


    // Show or hide order details
    function handleViewDetails(orderId) {

        if (selectedOrder === orderId) {
            setSelectedOrder(null);
        } else {
            setSelectedOrder(orderId);
        }
    }

    // Start editing an existing order
    async function handleEditOrder(order) {
        try {
            const availableMenu = await getMenu();

            setMenuItems(availableMenu);
            setEditingOrder(order.id);
            setEditedItems(order.items.map((item) => ({ ...item })));
            setOrderMessage("");
        } catch (error) {
            setOrderMessage("Unable to load menu items.");
        }
    }

    // Increase or decrease item quantity
    function handleEditQuantity(itemId, amount) {
        setEditedItems((previousItems) =>
            previousItems.map((item) =>
                item.item_id === itemId
                    ? {
                        ...item,
                        quantity: Math.max(1, item.quantity + amount)
                    }
                    : item
            )
        );
    }

    // Remove an item while editing
    function handleRemoveEditedItem(itemId) {
        setEditedItems((previousItems) =>
            previousItems.filter((item) => item.item_id !== itemId)
        );
    }

    function handleAddItem(itemId) {
        const selectedItem = menuItems.find(
            (item) => Number(item.id) === Number(itemId)
        );

        if (!selectedItem) return;

        setEditedItems((previousItems) => {
            const existingItem = previousItems.find(
                (item) => Number(item.item_id) === Number(selectedItem.id)
            );

            if (existingItem) {
                return previousItems.map((item) =>
                    Number(item.item_id) === Number(selectedItem.id)
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            return [
                ...previousItems,
                {
                    item_id: selectedItem.id,
                    name: selectedItem.name,
                    quantity: 1,
                    price: selectedItem.price
                }
            ];
        });
    }

    // Save changes to an existing order
    async function handleSaveOrder(order) {
        if (editedItems.length === 0) {
            setOrderMessage("An order must contain at least one item.");
            return;
        }

        try {
            setUpdating(true);
            setOrderMessage("");

            await updateOrder(order.id, {
                items: editedItems.map((item) => ({
                    item_id: item.item_id,
                    quantity: item.quantity
                }))
            });

            // Fetch the updated order from the backend
            const updatedOrder = await getOrderDetails(order.id);

            const subtotal = Number(updatedOrder.total_amount);
            const tax = subtotal * 0.05;

            const formattedOrder = {
                id: String(updatedOrder.order_id),
                date: updatedOrder.created_at,
                status: updatedOrder.order_status.charAt(0).toUpperCase() +
                    updatedOrder.order_status.slice(1),
                items: updatedOrder.items.map((item) => ({
                    item_id: item.item_id,
                    name: item.name,
                    quantity: item.quantity,
                    price: Number(item.unit_price)
                })),
                subtotal,
                tax,
                total: subtotal + tax
            };

            // Update the order displayed on the page
            setOrders((previousOrders) =>
                previousOrders.map((item) =>
                    item.id === order.id ? formattedOrder : item
                )
            );

            setEditingOrder(null);
            setOrderMessage(`Order #${order.id} updated successfully!`);

        } catch (error) {
            setOrderMessage(error.message);
        } finally {
            setUpdating(false);
        }
    }

    // Add previous order items to cart
async function handleOrderAgain(order) {
    try {
        const availableMenu = await getMenu();

        console.log("Available menu items:", availableMenu);
        console.log("Previous order items:", order.items);

        order.items.forEach((orderedItem) => {
            const dish = availableMenu.find(
                (menuItem) => Number(menuItem.id) === Number(orderedItem.item_id)
            );

            if (dish) {
                for (let i = 0; i < orderedItem.quantity; i++) {
                    addToCart(dish);
                }
            }
        });

    } catch (error) {
        alert("Unable to add previous order items to cart.");
    }
}



    // Search for an order
    function handleTrackOrder() {

        const foundOrder = orders.find(
            (order) => order.id.toLowerCase() === orderId.trim().toLowerCase()
        );

        if (foundOrder) {
            setTrackedOrder(foundOrder);
            setTrackMessage("");
        } else {
            setTrackedOrder(null);
            setTrackMessage("We couldn't find an order with that ID.");
        }
    }


    // Order status styling
    function getStatusClass(status) {
        return status.toLowerCase();
    }


    return (

        <main className="ordersPage">

            <div className="ordersLayout">

                {/* Main Orders Section */}
                <section className="ordersMain">

                    <div className="ordersHeading">
                        <span>YOUR ACCOUNT</span>
                        <h1>My Orders</h1>
                        <p>View and manage your previous orders.</p>
                    </div>


                    {/* Order Tabs */}
                    <div className="ordersToolbar">

                        <div className="orderTabs">

                            {["All Orders", "Ongoing", "Completed", "Cancelled"].map((tab) => (

                                <button
                                    key={tab}
                                    className={selectedTab === tab ? "activeTab" : ""}
                                    onClick={() => {
                                        setSelectedTab(tab);
                                        setSelectedOrder(null);
                                    }}
                                >
                                    {tab}
                                </button>

                            ))}

                        </div>


                        {/* Sort Orders */}
                        <div className="orderSort">

                            <label htmlFor="sortOrders">Sort by:</label>

                            <select
                                id="sortOrders"
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                            >
                                <option value="Newest">Newest</option>
                                <option value="Oldest">Oldest</option>
                            </select>

                        </div>

                    </div>


                    {/* Order Cards */}
                    <div className="ordersList">

                        {loading ? (
                            <p>Loading your orders...</p>
                        ) : error ? (
                            <p>{error}</p>
                        ) : sortedOrders.length > 0 ? (
                            sortedOrders.map((order) => (

                                <article className="orderCard" key={order.id}>

                                    <div className="orderCardContent">

                                        {/* Order Information */}
                                        <div className="orderInformation">

                                            <span className="orderNumber">
                                                ORDER #{order.id}
                                            </span>

                                            <div className="orderDate">
                                                <span>
                                                    <i className="bi bi-calendar3"></i>
                                                    {formatDate(order.date)}
                                                </span>

                                                <span>
                                                    <i className="bi bi-clock"></i>
                                                    {formatTime(order.date)}
                                                </span>
                                            </div>

                                        </div>


                                        {/* Ordered Dishes */}
                                        <div className="orderedDishes">

                                            {order.items.map((item, index) => (

                                                <div className="orderedDish" key={index}>
                                                    <span>{item.quantity} ×</span>
                                                    <span>{item.name}</span>
                                                </div>

                                            ))}

                                        </div>


                                        {/* Status Information */}
                                        <div className="orderStatusSection">

                                            <span className={`orderStatus ${getStatusClass(order.status)}`}>
                                                {order.status}
                                            </span>

                                            {order.status === "Delivered" && (
                                                <p>
                                                    Delivered on {formatDate(order.date)}
                                                </p>
                                            )}

                                            {order.estimatedDelivery && (
                                                <p>
                                                    Estimated delivery:
                                                    <br />
                                                    {formatDate(order.estimatedDelivery)}
                                                    {" at "}
                                                    {formatTime(order.estimatedDelivery)}
                                                </p>
                                            )}

                                            {order.status === "Cancelled" && (
                                                <p>Order cancelled</p>
                                            )}

                                            <p className="paymentStatus">
                                                Payment: {order.paymentStatus}
                                            </p>

                                        </div>


                                        {/* Order Price and Actions */}
                                        <div className="orderActions">

                                            <strong className="orderTotal">
                                                ${order.total.toFixed(2)}
                                            </strong>

                                            <button
                                                className="orderAgainButton"
                                                onClick={() => handleOrderAgain(order)}
                                            >
                                                Order Again
                                            </button>

                                            <button
                                                className="viewDetailsButton"
                                                onClick={() => handleViewDetails(order.id)}
                                            >
                                                {selectedOrder === order.id
                                                    ? "Hide Details"
                                                    : "View Details"
                                                }

                                                <i className={`bi ${selectedOrder === order.id
                                                    ? "bi-chevron-up"
                                                    : "bi-chevron-right"
                                                    }`}></i>
                                            </button>

                                        </div>

                                    </div>



                                    {/* Expanded Order Details */}
                                    {selectedOrder === order.id && (
                                        <div className="expandedOrderDetails">
                                            <h3>Order Details</h3>

                                            {editingOrder === order.id ? (
                                                <>
                                                    {/* Add a new dish */}
                                                    <div className="addItemControl">
                                                        <select
                                                            value=""
                                                            onChange={(event) => handleAddItem(event.target.value)}
                                                        >
                                                            <option value="" disabled>
                                                                Select a dish to add
                                                            </option>

                                                            {menuItems.map((item) => (
                                                                <option key={item.id} value={item.id}>
                                                                    {item.name} - ${Number(item.price).toFixed(2)}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    {editedItems.map((item) => (
                                                        <div className="detailItem" key={item.item_id}>
                                                            <span>{item.name}</span>

                                                            <div className="quantityControl">
                                                                <button onClick={() => handleEditQuantity(item.item_id, -1)}>
                                                                    -
                                                                </button>

                                                                <span>{item.quantity}</span>

                                                                <button onClick={() => handleEditQuantity(item.item_id, 1)}>
                                                                    +
                                                                </button>

                                                                <button onClick={() => handleRemoveEditedItem(item.item_id)}>
                                                                    Remove
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}

                                                    <button
                                                        onClick={() => handleSaveOrder(order)}
                                                        disabled={updating}
                                                    >
                                                        {updating ? "Saving..." : "Save Changes"}
                                                    </button>

                                                    <button
                                                        onClick={() => {
                                                            setEditingOrder(null);
                                                            setEditedItems([]);
                                                            setOrderMessage("");
                                                        }}
                                                        disabled={updating}
                                                    >
                                                        Cancel
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    {order.items.map((item) => (
                                                        <div className="detailItem" key={item.item_id}>
                                                            <span>{item.name} x {item.quantity}</span>
                                                            <span>${(item.price * item.quantity).toFixed(2)}</span>
                                                        </div>
                                                    ))}

                                                    <div className="detailItem">
                                                        <span>Subtotal</span>
                                                        <span>${order.subtotal.toFixed(2)}</span>
                                                    </div>

                                                    <div className="detailItem">
                                                        <span>GST (5%)</span>
                                                        <span>${order.tax.toFixed(2)}</span>
                                                    </div>

                                                    <div className="detailTotal">
                                                        <span>Total</span>
                                                        <strong>${order.total.toFixed(2)}</strong>
                                                    </div>

                                                    {order.status === "Pending" && (
                                                        <button onClick={() => handleEditOrder(order)}>
                                                            Edit Order
                                                        </button>
                                                    )}
                                                </>
                                            )}

                                            {orderMessage && <p>{orderMessage}</p>}
                                        </div>
                                    )}



                                </article>

                            ))

                        ) : (

                            <div className="noOrders">
                                <i className="bi bi-receipt"></i>
                                <h2>No orders found</h2>
                                <p>You don't have any orders in this category.</p>
                            </div>

                        )}

                    </div>

                </section>


                {/* Right Sidebar */}
                <aside className="ordersSidebar">


                    {/* Order Summary */}
                    <div className="sidebarCard orderSummaryCard">

                        <h2>Order Summary</h2>

                        <div className="summaryItem">
                            <i className="bi bi-receipt"></i>
                            <span>Total Orders</span>
                            <strong>{totalOrders}</strong>
                        </div>

                        <div className="summaryItem">
                            <i className="bi bi-arrow-repeat"></i>
                            <span>Ongoing Orders</span>
                            <strong>{ongoingOrders}</strong>
                        </div>

                        <div className="summaryItem">
                            <i className="bi bi-check-circle"></i>
                            <span>Completed Orders</span>
                            <strong>{completedOrders}</strong>
                        </div>

                        <div className="summaryItem">
                            <i className="bi bi-x-circle"></i>
                            <span>Cancelled Orders</span>
                            <strong>{cancelledOrders}</strong>
                        </div>

                    </div>


                    {/* Restaurant Message */}
                    <div className="sidebarCard restaurantMessage">

                        <div className="messageIcon">
                            <i className="bi bi-bag-heart"></i>
                        </div>

                        <div>
                            <h3>Good food, good moments.</h3>
                            <p>
                                Thank you for choosing us.
                                We appreciate your order!
                            </p>
                        </div>

                    </div>


                    {/* Track Order */}
                    <div className="sidebarCard trackOrderCard">

                        <h2>Track Your Order</h2>

                        <p>
                            Enter your order ID to check its current status.
                        </p>

                        <input
                            type="text"
                            placeholder="Enter Order ID"
                            value={orderId}
                            onChange={(e) => setOrderId(e.target.value)}
                        />

                        <button onClick={handleTrackOrder}>
                            Track Order
                            <i className="bi bi-arrow-right"></i>
                        </button>

                        {trackMessage && (
                            <p className="trackError">{trackMessage}</p>
                        )}

                        {trackedOrder && (

                            <div className="trackedOrderResult">

                                <span>{trackedOrder.id}</span>

                                <strong className={`orderStatus ${getStatusClass(trackedOrder.status)}`}>
                                    {trackedOrder.status}
                                </strong>

                                {trackedOrder.estimatedDelivery && (
                                    <p>
                                        Estimated delivery:{" "}
                                        {formatTime(trackedOrder.estimatedDelivery)}
                                    </p>
                                )}

                            </div>

                        )}

                    </div>


                    {/* Help Section */}
                    <div className="sidebarCard helpCard">

                        <h2>Need Help?</h2>

                        <p>We're here to help you.</p>

                        <a href="mailto:support@example.com">
                            <i className="bi bi-headset"></i>
                            Contact Support
                        </a>

                    </div>

                </aside>

            </div>

        </main>

    );
}

export default Orders;
