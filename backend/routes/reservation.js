import express from "express";
import pool from "../config/db.js";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";

const reservationRouter = express.Router();


// Create reservation - Customer
reservationRouter.post("/", isAuthenticated, async (req, res) => {
    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const {
            reservation_date,
            reservation_time,
            guest_count,
            duration_minutes,
            reservation_type
        } = req.body;

        if (!reservation_date || !reservation_time || !guest_count || !duration_minutes) {
            await connection.rollback();
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (!Number.isInteger(guest_count) || guest_count < 1) {
            await connection.rollback();
            return res.status(400).json({
                message: "Invalid number of guests"
            });
        }

        if (![60, 90, 120, 150, 180].includes(duration_minutes)) {
            await connection.rollback();
            return res.status(400).json({
                message: "Invalid reservation duration"
            });
        }

        // Calculate the ending time
        const [hours, minutes] = reservation_time.split(":").map(Number);
        const startTime = hours * 60 + minutes;
        const endTime = startTime + duration_minutes;

        if (endTime > 1440) {
            await connection.rollback();
            return res.status(400).json({
                message: "Reservation cannot go past midnight"
            });
        }

        const endHours = Math.floor(endTime / 60);
        const endMinutes = endTime % 60;

        const end_time =
            String(endHours).padStart(2, "0") + ":" +
            String(endMinutes).padStart(2, "0") + ":00";

        // Find and lock suitable tables
        const [tables] = await connection.query(
            `SELECT * FROM restaurant_tables
             WHERE is_available = TRUE
             AND seating_capacity >= ?
             ORDER BY seating_capacity
             FOR UPDATE`,
            [guest_count]
        );

        let selectedTable = null;

        // Check whether each table is already reserved
        for (const table of tables) {
            const [existingReservations] = await connection.query(
                `SELECT * FROM reservations
                 WHERE table_id = ?
                 AND reservation_date = ?
                 AND status != 'cancelled'
                 AND reservation_time < ?
                 AND end_time > ?`,
                [
                    table.table_id,
                    reservation_date,
                    end_time,
                    reservation_time
                ]
            );

            if (existingReservations.length === 0) {
                selectedTable = table;
                break;
            }
        }

        if (!selectedTable) {
            await connection.rollback();
            return res.status(409).json({
                message: "No table is available for this time"
            });
        }

        // Save the reservation
        const [result] = await connection.query(
            `INSERT INTO reservations
            (user_id, table_id, reservation_date, reservation_time,
             end_time, guest_count, reservation_type)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                req.session.user.user_id,
                selectedTable.table_id,
                reservation_date,
                reservation_time,
                end_time,
                guest_count,
                reservation_type || "Regular"
            ]
        );

        await connection.commit();

        res.status(201).json({
            message: "Reservation created successfully",
            reservation_id: result.insertId,
            table_number: selectedTable.table_number,
            end_time
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        res.status(500).json({
            message: "Error creating reservation",
            error: error.message
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// Get my reservations - Customer
reservationRouter.get("/my-reservations", isAuthenticated, async (req, res) => {
    try {
        const [reservations] = await pool.query(
            `SELECT r.*, t.table_number
             FROM reservations r
             LEFT JOIN restaurant_tables t ON r.table_id = t.table_id
             WHERE r.user_id = ?`,
            [req.session.user.user_id]
        );

        res.json(reservations);

    } catch (error) {
        res.status(500).json({
            message: "Error getting reservations"
        });
    }
});


// Get all reservations - Admin
reservationRouter.get("/", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const [reservations] = await pool.query(
            `SELECT r.*, t.table_number, u.first_name, u.last_name
             FROM reservations r
             JOIN users u ON r.user_id = u.user_id
             LEFT JOIN restaurant_tables t ON r.table_id = t.table_id`
        );

        res.json(reservations);

    } catch (error) {
        res.status(500).json({
            message: "Error getting reservations"
        });
    }
});


// Get reservation by ID - Owner or Admin
reservationRouter.get("/:id", isAuthenticated, async (req, res) => {
    try {
        const [reservations] = await pool.query(
            `SELECT r.*, t.table_number
             FROM reservations r
             LEFT JOIN restaurant_tables t ON r.table_id = t.table_id
             WHERE r.reservation_id = ?`,
            [req.params.id]
        );

        if (reservations.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        const reservation = reservations[0];

        if (
            req.session.user.role !== "admin" &&
            reservation.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.json(reservation);

    } catch (error) {
        res.status(500).json({
            message: "Error getting reservation"
        });
    }
});


// Update reservation - Owner or Admin
reservationRouter.put("/:id", isAuthenticated, async (req, res) => {
    try {
        const {
            reservation_date,
            reservation_time,
            guest_count,
            duration_minutes
        } = req.body;

        if (!reservation_date || !reservation_time || !guest_count || !duration_minutes) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (
            !Number.isInteger(guest_count) ||
            guest_count < 1 ||
            ![60, 90, 120, 150, 180].includes(duration_minutes)
        ) {
            return res.status(400).json({
                message: "Invalid reservation details"
            });
        }

        const [hours, minutes] = reservation_time.split(":").map(Number);
        const endTime = hours * 60 + minutes + duration_minutes;

        if (endTime > 1440) {
            return res.status(400).json({
                message: "Reservation cannot go past midnight"
            });
        }

        const end_time =
            String(Math.floor(endTime / 60)).padStart(2, "0") + ":" +
            String(endTime % 60).padStart(2, "0") + ":00";

        // Check whether the reservation exists
        const [reservations] = await pool.query(
            "SELECT * FROM reservations WHERE reservation_id = ?",
            [req.params.id]
        );

        if (reservations.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        const reservation = reservations[0];

        if (
            req.session.user.role !== "admin" &&
            reservation.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        if (reservation.status === "cancelled") {
            return res.status(400).json({
                message: "Cancelled reservation cannot be updated"
            });
        }

        // Find a suitable available table
        const [tables] = await pool.query(
            `SELECT * FROM restaurant_tables
             WHERE is_available = TRUE
             AND seating_capacity >= ?
             ORDER BY seating_capacity`,
            [guest_count]
        );

        let selectedTable = null;

        for (const table of tables) {
            const [conflicts] = await pool.query(
                `SELECT * FROM reservations
                 WHERE table_id = ?
                 AND reservation_date = ?
                 AND reservation_id != ?
                 AND status != 'cancelled'
                 AND reservation_time < ?
                 AND end_time > ?`,
                [
                    table.table_id,
                    reservation_date,
                    req.params.id,
                    end_time,
                    reservation_time
                ]
            );

            if (conflicts.length === 0) {
                selectedTable = table;
                break;
            }
        }

        if (!selectedTable) {
            return res.status(409).json({
                message: "No table is available for this time"
            });
        }

        await pool.query(
            `UPDATE reservations
             SET table_id = ?, reservation_date = ?,
                 reservation_time = ?, end_time = ?, guest_count = ?
             WHERE reservation_id = ?`,
            [
                selectedTable.table_id,
                reservation_date,
                reservation_time,
                end_time,
                guest_count,
                req.params.id
            ]
        );

        res.json({
            message: "Reservation updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating reservation",
            error: error.message
        });
    }
});


// Cancel reservation - Owner or Admin
reservationRouter.delete("/:id", isAuthenticated, async (req, res) => {
    try {
        const [reservations] = await pool.query(
            "SELECT * FROM reservations WHERE reservation_id = ?",
            [req.params.id]
        );

        if (reservations.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        const reservation = reservations[0];

        if (
            req.session.user.role !== "admin" &&
            reservation.user_id !== req.session.user.user_id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        await pool.query(
            `UPDATE reservations
             SET status = 'cancelled'
             WHERE reservation_id = ?`,
            [req.params.id]
        );

        res.json({
            message: "Reservation cancelled successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error cancelling reservation"
        });
    }
});


// Update reservation status - Admin
reservationRouter.put("/:id/status", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["pending", "confirmed", "cancelled"].includes(status)) {
            return res.status(400).json({
                message: "Invalid reservation status"
            });
        }

        const [result] = await pool.query(
            `UPDATE reservations
             SET status = ?
             WHERE reservation_id = ?`,
            [status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        res.json({
            message: "Reservation status updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating reservation status"
        });
    }
});


export default reservationRouter;
