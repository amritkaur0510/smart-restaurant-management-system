
import { useEffect, useState } from "react";
import "../styles/AdminEvents.css";

const API_URL = "http://localhost:5000/api/events";

function AdminEvents() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [editingEvent, setEditingEvent] = useState(null);

    const [editForm, setEditForm] = useState({
        event_type: "birthday",
        event_date: "",
        event_time: "",
        guest_count: "",
        additional_requirements: ""
    });

    async function getEvents() {
        try {
            const response = await fetch(API_URL, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Unable to load events.");
            }

            const data = await response.json();
            setEvents(data);

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

   useEffect(() => {
    async function loadEvents() {
        await getEvents();
    }

    loadEvents();
}, []);

    async function handleStatusChange(eventId, status) {
        try {
            const response = await fetch(`${API_URL}/${eventId}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({ status })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update status.");
            }

            setMessage(`Event #${eventId} status updated successfully.`);
            await getEvents();

        } catch (error) {
            setMessage(error.message);
        }
    }

    function handleEdit(event) {
        setEditingEvent(event.event_id);

        setEditForm({
            event_type: event.event_type,
            event_date: String(event.event_date).slice(0, 10),
            event_time: String(event.event_time).slice(0, 5),
            guest_count: event.guest_count,
            additional_requirements: event.additional_requirements || ""
        });

        setMessage("");
    }

    async function handleSaveEdit(eventId) {
        try {
            const response = await fetch(`${API_URL}/${eventId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    ...editForm,
                    guest_count: Number(editForm.guest_count)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update event.");
            }

            setMessage(`Event #${eventId} updated successfully.`);
            setEditingEvent(null);
            await getEvents();

        } catch (error) {
            setMessage(error.message);
        }
    }

    async function handleCancel(eventId) {
        const confirmCancel = window.confirm(
            "Are you sure you want to cancel this event?"
        );

        if (!confirmCancel) return;

        try {
            const response = await fetch(`${API_URL}/${eventId}`, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to cancel event.");
            }

            setMessage(`Event #${eventId} cancelled.`);
            await getEvents();

        } catch (error) {
            setMessage(error.message);
        }
    }

    if (loading) {
        return <p className="adminEventsLoading">Loading events...</p>;
    }

    return (
        <div className="adminEventsPage">

            <div className="adminEventsHeader">
                <h1>Manage Events</h1>

                <button onClick={getEvents}>
                    Refresh
                </button>
            </div>

            {message && (
                <p className="adminEventMessage">{message}</p>
            )}

            {events.length === 0 ? (
                <p>No event requests found.</p>
            ) : (
                <div className="adminEventsList">

                    {events.map((event) => (
                        <div className="adminEventCard" key={event.event_id}>

                            <div className="adminEventTop">
                                <h2>Event #{event.event_id}</h2>

                                <span className={`adminEventStatus ${event.status}`}>
                                    {event.status}
                                </span>
                            </div>

                            <div className="adminEventDetails">

                                <p>
                                    <strong>Customer:</strong>{" "}
                                    {event.first_name} {event.last_name}
                                </p>

                                <p>
                                    <strong>Email:</strong> {event.email}
                                </p>

                                <p>
                                    <strong>Event Type:</strong>{" "}
                                    {event.event_type}
                                </p>

                                <p>
                                    <strong>Date:</strong>{" "}
                                    {String(event.event_date).slice(0, 10)}
                                </p>

                                <p>
                                    <strong>Time:</strong>{" "}
                                    {String(event.event_time).slice(0, 5)}
                                </p>

                                <p>
                                    <strong>Guests:</strong> {event.guest_count}
                                </p>

                                <p>
                                    <strong>Additional Requirements:</strong>{" "}
                                    {event.additional_requirements || "None"}
                                </p>

                            </div>

                            <div className="adminEventActions">

                                <label>
                                    Update Status:

                                    <select
                                        value={event.status}
                                        onChange={(e) =>
                                            handleStatusChange(
                                                event.event_id,
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </label>

                                {event.status !== "cancelled" && (
                                    <>
                                        <button onClick={() => handleEdit(event)}>
                                            Edit Event
                                        </button>

                                        <button
                                            className="adminEventCancelButton"
                                            onClick={() => handleCancel(event.event_id)}
                                        >
                                            Cancel Event
                                        </button>
                                    </>
                                )}

                            </div>

                        </div>
                    ))}

                </div>
            )}

            {editingEvent !== null && (
                <div
                    className="adminEventOverlay"
                    onClick={() => setEditingEvent(null)}
                >
                    <div
                        className="adminEventModal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="adminEventModalHeader">
                            <div>
                                <span>EVENT MANAGEMENT</span>
                                <h2>Edit Event</h2>
                                <p>Event #{editingEvent}</p>
                            </div>

                            <button
                                className="adminEventClose"
                                onClick={() => setEditingEvent(null)}
                            >
                                &times;
                            </button>
                        </div>

                        <div className="adminEventModalBody">

                            <label>Event Type</label>
                            <select
                                value={editForm.event_type}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        event_type: e.target.value
                                    })
                                }
                            >
                                <option value="birthday">Birthday</option>
                                <option value="corporate">Corporate</option>
                                <option value="other">Other</option>
                            </select>

                            <label>Event Date</label>
                            <input
                                type="date"
                                value={editForm.event_date}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        event_date: e.target.value
                                    })
                                }
                            />

                            <label>Event Time</label>
                            <input
                                type="time"
                                value={editForm.event_time}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        event_time: e.target.value
                                    })
                                }
                            />

                            <label>Number of Guests</label>
                            <input
                                type="number"
                                min="1"
                                value={editForm.guest_count}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        guest_count: e.target.value
                                    })
                                }
                            />

                            <label>Additional Requirements</label>
                            <textarea
                                rows="3"
                                value={editForm.additional_requirements}
                                onChange={(e) =>
                                    setEditForm({
                                        ...editForm,
                                        additional_requirements: e.target.value
                                    })
                                }
                            />

                        </div>

                        <div className="adminEventModalFooter">
                            <button
                                className="adminEventModalCancel"
                                onClick={() => setEditingEvent(null)}
                            >
                                Cancel
                            </button>

                            <button
                                className="adminEventModalSave"
                                onClick={() => handleSaveEdit(editingEvent)}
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

export default AdminEvents;
