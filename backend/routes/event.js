
import express from "express";
import pool from "../config/db.js";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";

const eventRouter = express.Router();


// Create event - Customer
eventRouter.post("/", isAuthenticated, async (req, res) => {
    try {
        const {
            event_type,
            event_date,
            event_time,
            guest_count,
            additional_requirements
        } = req.body;

        if (!event_type || !event_date || !event_time || !guest_count) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (!["birthday", "corporate", "other"].includes(event_type)) {
            return res.status(400).json({
                message: "Invalid event type"
            });
        }

        if (!Number.isInteger(guest_count) || guest_count < 1) {
            return res.status(400).json({
                message: "Invalid guest count"
            });
        }

        const [result] = await pool.query(
            `INSERT INTO events
            (user_id, event_type, event_date, event_time,
             guest_count, additional_requirements)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.session.user.user_id,
                event_type,
                event_date,
                event_time,
                guest_count,
                additional_requirements || null
            ]
        );

        res.status(201).json({
            message: "Event request submitted successfully",
            event_id: result.insertId
        });

    } catch (error) {
        res.status(500).json({
            message: "Error creating event",
            error: error.message
        });
    }
});


// Get my events - Customer
eventRouter.get("/my-events", isAuthenticated, async (req, res) => {
    try {
        const [events] = await pool.query(
            "SELECT * FROM events WHERE user_id = ?",
            [req.session.user.user_id]
        );

        res.json(events);

    } catch (error) {
        res.status(500).json({
            message: "Error getting events"
        });
    }
});


// Get all events - Admin
eventRouter.get("/", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const [events] = await pool.query(
            `SELECT events.*, users.first_name, users.last_name, users.email
             FROM events
             JOIN users ON events.user_id = users.user_id`
        );

        res.json(events);

    } catch (error) {
        res.status(500).json({
            message: "Error getting events"
        });
    }
});


// Get event by ID - Owner or Admin
eventRouter.get("/:id", isAuthenticated, async (req, res) => {
    try {
        const [events] = await pool.query(
            "SELECT * FROM events WHERE event_id = ?",
            [req.params.id]
        );

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const event = events[0];

        if (
            req.session.user.role !== "admin" &&
            event.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.json(event);

    } catch (error) {
        res.status(500).json({
            message: "Error getting event"
        });
    }
});


// Update event - Owner or Admin
eventRouter.put("/:id", isAuthenticated, async (req, res) => {
    try {
        const {
            event_type,
            event_date,
            event_time,
            guest_count,
            additional_requirements
        } = req.body;

        if (!event_type || !event_date || !event_time || !guest_count) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (
            !["birthday", "corporate", "other"].includes(event_type) ||
            !Number.isInteger(guest_count) ||
            guest_count < 1
        ) {
            return res.status(400).json({
                message: "Invalid event details"
            });
        }

        const [events] = await pool.query(
            "SELECT * FROM events WHERE event_id = ?",
            [req.params.id]
        );

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const event = events[0];

        if (
            req.session.user.role !== "admin" &&
            event.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        await pool.query(
            `UPDATE events
             SET event_type = ?, event_date = ?, event_time = ?,
                 guest_count = ?, additional_requirements = ?
             WHERE event_id = ?`,
            [
                event_type,
                event_date,
                event_time,
                guest_count,
                additional_requirements || null,
                req.params.id
            ]
        );

        res.json({
            message: "Event updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating event"
        });
    }
});


// Cancel event - Owner or Admin
eventRouter.delete("/:id", isAuthenticated, async (req, res) => {
    try {
        const [events] = await pool.query(
            "SELECT * FROM events WHERE event_id = ?",
            [req.params.id]
        );

        if (events.length === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const event = events[0];

        if (
            req.session.user.role !== "admin" &&
            event.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        await pool.query(
            `UPDATE events
             SET status = 'cancelled'
             WHERE event_id = ?`,
            [req.params.id]
        );

        res.json({
            message: "Event cancelled successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error cancelling event"
        });
    }
});


// Update event status - Admin
eventRouter.put("/:id/status", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["pending", "approved", "cancelled"].includes(status)) {
            return res.status(400).json({
                message: "Invalid event status"
            });
        }

        const [result] = await pool.query(
            `UPDATE events
             SET status = ?
             WHERE event_id = ?`,
            [status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.json({
            message: "Event status updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating event status"
        });
    }
});


export default eventRouter;
