
import { useEffect, useState } from "react";
import "../styles/Events.css";

const API_URL = "http://localhost:5000/api/events";

function Events() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [editingEvent, setEditingEvent] = useState(null);

    const emptyForm = {
        event_type: "birthday",
        event_date: "",
        event_time: "",
        guest_count: "",
        additional_requirements: ""
    };

    const [form, setForm] = useState(emptyForm);

    async function getEvents() {
        try {
            const response = await fetch(`${API_URL}/my-events`, {
                credentials: "include"
            });

            if (!response.ok) {
                throw new Error("Unable to load your events.");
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

    function handleChange(event) {
        setForm({
            ...form,
            [event.target.name]: event.target.value
        });
    }

    function handleEdit(event) {
        if (event.status !== "pending") {
            return;
        }

        setEditingEvent(event.event_id);

        setForm({
            event_type: event.event_type,
            event_date: String(event.event_date).slice(0, 10),
            event_time: String(event.event_time).slice(0, 5),
            guest_count: event.guest_count,
            additional_requirements: event.additional_requirements || ""
        });

        setMessage("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            const url = editingEvent
                ? `${API_URL}/${editingEvent}`
                : API_URL;

            const response = await fetch(url, {
                method: editingEvent ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    ...form,
                    guest_count: Number(form.guest_count)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to submit event request.");
            }

            setMessage(data.message);
            setForm(emptyForm);
            setEditingEvent(null);
            await getEvents();

        } catch (error) {
            setMessage(error.message);
        }
    }

    async function handleCancel(eventId) {
        if (!window.confirm("Are you sure you want to cancel this event?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${eventId}`, {
                method: "DELETE",
                credentials: "include"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to cancel event.");
            }

            setMessage(data.message);
            await getEvents();

        } catch (error) {
            setMessage(error.message);
        }
    }

    if (loading) {
        return <p className="eventsLoading">Loading events...</p>;
    }

    return (
        <div className="eventsPage">

            <div className="eventsHeader">
                <span>CELEBRATE WITH BIRCH</span>
                <h1>Private Events</h1>
                <p>
                    Make your special occasions memorable with us.
                    Submit your event details and our team will review your request.
                </p>
            </div>

            <div className="eventsLayout">

                <section className="eventFormSection">
                    <h2>{editingEvent ? "Edit Event Request" : "Plan Your Event"}</h2>
                    <p>Tell us a little about your upcoming celebration.</p>

                    {message && (
                        <p className="eventMessage">{message}</p>
                    )}

                    <form onSubmit={handleSubmit}>

                        <label>Event Type</label>
                        <select
                            name="event_type"
                            value={form.event_type}
                            onChange={handleChange}
                            required
                        >
                            <option value="birthday">Birthday</option>
                            <option value="corporate">Corporate</option>
                            <option value="other">Other</option>
                        </select>

                        <label>Event Date</label>
                        <input
                            type="date"
                            name="event_date"
                            value={form.event_date}
                            min={new Date().toLocaleDateString("en-CA")}
                            onChange={handleChange}
                            required
                        />

                        <label>Event Time</label>
                        <input
                            type="time"
                            name="event_time"
                            value={form.event_time}
                            onChange={handleChange}
                            required
                        />

                        <label>Number of Guests</label>
                        <input
                            type="number"
                            name="guest_count"
                            min="1"
                            value={form.guest_count}
                            onChange={handleChange}
                            placeholder="Enter guest count"
                            required
                        />

                        <label>Additional Requirements</label>
                        <textarea
                            name="additional_requirements"
                            value={form.additional_requirements}
                            onChange={handleChange}
                            placeholder="Tell us about any special requests..."
                            rows="4"
                        />

                        <div className="eventFormActions">
                            <button type="submit">
                                {editingEvent ? "Save Changes" : "Submit Request"}
                            </button>

                            {editingEvent && (
                                <button
                                    type="button"
                                    className="eventCancelEdit"
                                    onClick={() => {
                                        setEditingEvent(null);
                                        setForm(emptyForm);
                                        setMessage("");
                                    }}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>

                    </form>
                </section>

                <section className="myEventsSection">
                    <h2>My Event Requests</h2>

                    {events.length === 0 ? (
                        <p className="noEvents">
                            You haven't submitted any event requests yet.
                        </p>
                    ) : (
                        <div className="myEventsList">

                            {events.map((event) => (
                                <div className="myEventCard" key={event.event_id}>

                                    <div className="myEventTop">
                                        <h3>
                                            {event.event_type.charAt(0).toUpperCase() +
                                                event.event_type.slice(1)}
                                        </h3>

                                        <span className={`eventStatus ${event.status}`}>
                                            {event.status}
                                        </span>
                                    </div>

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

                                    {event.additional_requirements && (
                                        <p>
                                            <strong>Requirements:</strong>{" "}
                                            {event.additional_requirements}
                                        </p>
                                    )}

                                    {event.status === "pending" && (
                                        <div className="myEventActions">
                                            <button onClick={() => handleEdit(event)}>
                                                Edit
                                            </button>

                                            <button
                                                className="eventDeleteButton"
                                                onClick={() => handleCancel(event.event_id)}
                                            >
                                                Cancel Event
                                            </button>
                                        </div>
                                    )}

                                </div>
                            ))}

                        </div>
                    )}
                </section>

            </div>
        </div>
    );
}

export default Events;
