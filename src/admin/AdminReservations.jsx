import { useEffect, useState } from "react";
import "../styles/AdminReservations.css";

const API_URL = "http://localhost:5000/api/reservations";

function AdminReservations() {
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const [editingReservation, setEditingReservation] = useState(null);
    const [editForm, setEditForm] = useState({
        reservation_date: "",
        reservation_time: "",
        guest_count: "",
        duration_minutes: 120
    });

    async function getReservations() {
        try {
            const response = await fetch(API_URL, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Unable to load reservations.");
            }

            const data = await response.json();
            setReservations(data);

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        async function loadReservations() {
            await getReservations();
        }

        loadReservations();
    }, []);

    async function handleStatusChange(reservationId, status) {
        try {
            const response = await fetch(
                `${API_URL}/${reservationId}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ status })
                }
            );

            if (!response.ok) {
                throw new Error("Unable to update reservation status.");
            }

            setMessage(`Reservation #${reservationId} updated successfully!`);
            await getReservations();

        } catch (error) {
            setMessage(error.message);
        }
    }

    async function handleCancel(reservationId) {
        const confirmCancel = window.confirm(
            "Are you sure you want to cancel this reservation?"
        );

        if (!confirmCancel) return;

        try {
            const response = await fetch(`${API_URL}/${reservationId}`, {
                method: "DELETE",
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Unable to cancel reservation.");
            }

            setMessage(`Reservation #${reservationId} cancelled.`);
            await getReservations();

        } catch (error) {
            setMessage(error.message);
        }
    }

    function handleEdit(reservation) {
        setEditingReservation(reservation.reservation_id);

        setEditForm({
            reservation_date: String(reservation.reservation_date).slice(0, 10),
            reservation_time: String(reservation.reservation_time).slice(0, 5),
            guest_count: reservation.guest_count,
            duration_minutes: reservation.duration_minutes
        });

        setMessage("");
    }

    async function handleSaveEdit(reservationId) {
        try {
            const response = await fetch(`${API_URL}/${reservationId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    ...editForm,
                    guest_count: Number(editForm.guest_count),
                    duration_minutes: Number(editForm.duration_minutes)
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || "Unable to update reservation.");
            }

            setMessage(`Reservation #${reservationId} updated successfully!`);
            setEditingReservation(null);
            await getReservations();

        } catch (error) {
            setMessage(error.message);
        }
    }

    if (loading) {
        return <p>Loading reservations...</p>;
    }

    return (
        <div className="adminReservationsPage">

            <div className="adminReservationsHeader">
                <h1>Manage Reservations</h1>

                <button onClick={getReservations}>
                    Refresh
                </button>
            </div>

            {message && (
                <p className="reservationMessage">{message}</p>
            )}

            {reservations.length === 0 ? (
                <p>No reservations found.</p>
            ) : (
                <div className="adminReservationsList">

                    {reservations.map((reservation) => (
                        
                        
                        <div
                        
                            className="adminReservationCard"
                            key={reservation.reservation_id}
                            
                        >

                            <div className="adminReservationTop">
                                <h2>
                                    Reservation #{reservation.reservation_id}
                                </h2>

                                <span className={`reservationStatus ${reservation.status}`}>
                                    {reservation.status}
                                </span>
                            </div>

                            <div className="adminReservationDetails">

                                <p>
                                    <strong>Customer:</strong>{" "}
                                    {reservation.first_name} {reservation.last_name}
                                </p>

                                <p>
                                    <strong>Date:</strong>{" "}
                                    {String(reservation.reservation_date).slice(0, 10)}
                                </p>

                                <p>
                                    <strong>Time:</strong>{" "}
                                    {String(reservation.reservation_time).slice(0, 5)}
                                </p>

                                <p>
                                    <strong>Guests:</strong>{" "}
                                    {reservation.guest_count}
                                </p>

                                <p>
                                    <strong>Table:</strong>{" "}
                                    {reservation.table_number ?? "Not assigned"}
                                </p>

                                <p>
                                    <strong>Duration:</strong>{" "}
                                    {reservation.duration_minutes} minutes
                                </p>

                                <p>
                                    <strong>Type:</strong>{" "}
                                    {reservation.reservation_type}
                                </p>

                            </div>

                            <div className="adminReservationActions">

                                <label>
                                    Update Status:

                                    <select
                                        value={reservation.status}
                                        onChange={(event) =>
                                            handleStatusChange(
                                                reservation.reservation_id,
                                                event.target.value
                                            )
                                        }
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="confirmed">Confirmed</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </label>

                                {reservation.status !== "cancelled" && (
                                    <button
                                        onClick={() => handleEdit(reservation)}
                                    >
                                        Edit Reservation
                                    </button>
                                )}

                                {reservation.status !== "cancelled" && (
                                    <button
                                        className="cancelReservationButton"
                                        onClick={() =>
                                            handleCancel(reservation.reservation_id)
                                        }
                                    >
                                        Cancel Reservation
                                    </button>
                                )}

                            </div>

                        </div>
                    ))}

                </div>
            )}

            {editingReservation !== null && (
                <div
                    className="editReservationOverlay"
                    onClick={() => setEditingReservation(null)}
                >
                    <div
                        className="editReservationModal"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div className="editReservationHeader">
                            <div>
                                <span>RESERVATION MANAGEMENT</span>
                                <h2>Edit Reservation</h2>
                                <p>
                                    Reservation #{editingReservation}
                                </p>
                            </div>

                            <button
                                className="closeEditModal"
                                onClick={() => setEditingReservation(null)}
                            >
                                &times;
                            </button>
                        </div>

                        <div className="editReservationBody">

                            <div className="editReservationField">
                                <label>Reservation Date</label>
                                <input
                                    type="date"
                                    value={editForm.reservation_date}
                                    onChange={(event) =>
                                        setEditForm({
                                            ...editForm,
                                            reservation_date: event.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="editReservationField">
                                <label>Reservation Time</label>
                                <input
                                    type="time"
                                    value={editForm.reservation_time}
                                    onChange={(event) =>
                                        setEditForm({
                                            ...editForm,
                                            reservation_time: event.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="editReservationField">
                                <label>Number of Guests</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={editForm.guest_count}
                                    onChange={(event) =>
                                        setEditForm({
                                            ...editForm,
                                            guest_count: event.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="editReservationField">
                                <label>Reservation Duration</label>
                                <select
                                    value={editForm.duration_minutes}
                                    onChange={(event) =>
                                        setEditForm({
                                            ...editForm,
                                            duration_minutes: event.target.value
                                        })
                                    }
                                >
                                    <option value={60}>60 minutes</option>
                                    <option value={90}>90 minutes</option>
                                    <option value={120}>120 minutes</option>
                                    <option value={150}>150 minutes</option>
                                    <option value={180}>180 minutes</option>
                                </select>
                            </div>

                        </div>

                        <div className="editReservationFooter">
                            <button
                                className="editModalCancel"
                                onClick={() => setEditingReservation(null)}
                            >
                                Cancel
                            </button>

                            <button
                                className="editModalSave"
                                onClick={() =>
                                    handleSaveEdit(editingReservation)
                                }
                            >
                                Save Changes
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminReservations;
