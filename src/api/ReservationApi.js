
const API_URL = "http://localhost:5000/api/reservations";

// Create a reservation
async function createReservation(reservationData) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(reservationData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to create reservation");
    }

    return data;
}

// Get logged-in customer's reservations
async function getMyReservations() {
    const response = await fetch(`${API_URL}/my-reservations`, {
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch reservations");
    }

    return data;
}

// Cancel a reservation
async function cancelReservation(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to cancel reservation");
    }

    return data;
}

export {createReservation,getMyReservations,cancelReservation};
