const API_URL = "http://localhost:5000/api/order";

// Get logged-in customer's orders
async function getMyOrders() {
    const response = await fetch(`${API_URL}/my-orders`, {
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch orders");
    }

    return data;
}

// Get individual order details
async function getOrderDetails(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch order details");
    }

    return data;
}

// Create a new order
async function createOrder(orderData) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(orderData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to place order");
    }

    return data;
}

// Update an existing order
async function updateOrder(id, orderData) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(orderData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update order");
    }

    return data;
}

// Remove an item from an existing order
async function removeOrderItem(orderId, itemId) {
    const response = await fetch(
        `${API_URL}/${orderId}/items/${itemId}`,
        {
            method: "DELETE",
            credentials: "include"
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to remove order item");
    }

    return data;
}


export { getMyOrders, getOrderDetails ,createOrder ,updateOrder ,removeOrderItem };
