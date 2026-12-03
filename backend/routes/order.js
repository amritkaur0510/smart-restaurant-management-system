
import express from "express";
import pool from "../config/db.js";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";

const orderRouter = express.Router();


// Create a new order - Logged-in customers
orderRouter.post("/", isAuthenticated, async (req, res) => {
    let connection;

    try {
        const { order_type, items } = req.body;
        const user_id = req.session.user.user_id;

        if (!order_type || !items || items.length === 0) {
            return res.status(400).json({
                message: "Order type and items are required"
            });
        }

        if (!["delivery", "pickup"].includes(order_type)) {
            return res.status(400).json({
                message: "Order type must be delivery or pickup"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        let total_amount = 0;
        const orderItems = [];

        for (const item of items) {
            if (!item.item_id || !Number.isInteger(item.quantity) || item.quantity <= 0) {
                throw new Error("Each item must have a valid item ID and quantity");
            }

            const [menuItems] = await connection.execute(
                "SELECT * FROM menu_items WHERE item_id = ? AND is_available = TRUE",
                [item.item_id]
            );

            if (menuItems.length === 0) {
                throw new Error(`Menu item ${item.item_id} is unavailable`);
            }

            const price = Number(menuItems[0].price);
            total_amount += price * item.quantity;

            orderItems.push({
                item_id: item.item_id,
                quantity: item.quantity,
                unit_price: price
            });
        }

        const [orderResult] = await connection.execute(
            `INSERT INTO orders (user_id, order_type, total_amount)
             VALUES (?, ?, ?)`,
            [user_id, order_type, total_amount]
        );

        const order_id = orderResult.insertId;

        for (const item of orderItems) {
            await connection.execute(
                `INSERT INTO order_items
                 (order_id, item_id, quantity, unit_price)
                 VALUES (?, ?, ?, ?)`,
                [order_id, item.item_id, item.quantity, item.unit_price]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Order created successfully",
            order_id,
            total_amount
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(error);
        res.status(400).json({ message: error.message });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// Get all orders - Admin only
orderRouter.get("/", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const [orders] = await pool.execute(
            `SELECT
                o.order_id,
                o.user_id,
                u.first_name,
                u.last_name,
                o.order_type,
                o.total_amount,
                o.order_status,
                o.created_at
             FROM orders o
             JOIN users u ON o.user_id = u.user_id
             ORDER BY o.created_at DESC`
        );

        res.json(orders);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Database error" });
    }
});


// Get logged-in customer's orders
orderRouter.get("/my-orders", isAuthenticated, async (req, res) => {
    try {
        const user_id = req.session.user.user_id;

        const [orders] = await pool.execute(
            `SELECT * FROM orders
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [user_id]
        );

        res.json(orders);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});



// Get order by ID - Customer (own order) or Admin
orderRouter.get("/:id", isAuthenticated, async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.session.user.user_id;
        const role = req.session.user.role;

        // Find the order
        const [orders] = await pool.execute(
            "SELECT * FROM orders WHERE order_id = ?",
            [id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const order = orders[0];

        // Customers can only view their own orders
        if (role !== "admin" && order.user_id !== user_id) {
            return res.status(403).json({
                message: "Access denied. You can only view your own orders."
            });
        }

        // Get the items belonging to this order
        const [items] = await pool.execute(
            `SELECT oi.*, m.name
             FROM order_items oi
             JOIN menu_items m ON oi.item_id = m.item_id
             WHERE oi.order_id = ?`,
            [id]
        );

        res.json({
            ...order,
            items
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});

// Update order - Customer's own pending order
orderRouter.put("/:id", isAuthenticated, async (req, res) => {
    let connection;

    try {
        const { id } = req.params;
        const { items } = req.body;
        const user_id = req.session.user.user_id;

        if (!items || items.length === 0) {
            return res.status(400).json({
                message: "Order items are required"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Check if the order belongs to the logged-in customer
        const [orders] = await connection.execute(
            "SELECT * FROM orders WHERE order_id = ? AND user_id = ?",
            [id, user_id]
        );

        if (orders.length === 0) {
            throw new Error("Order not found");
        }

        // Only pending orders can be updated
        if (orders[0].order_status !== "pending") {
            throw new Error("Only pending orders can be updated");
        }

        let total_amount = 0;

        // Remove the old order items
        await connection.execute(
            "DELETE FROM order_items WHERE order_id = ?",
            [id]
        );

        // Add the updated items
        for (const item of items) {
            if (!item.item_id || !Number.isInteger(item.quantity) || item.quantity <= 0) {
                throw new Error("Each item must have a valid item ID and quantity");
            }

            const [menuItems] = await connection.execute(
                "SELECT * FROM menu_items WHERE item_id = ? AND is_available = TRUE",
                [item.item_id]
            );

            if (menuItems.length === 0) {
                throw new Error(`Menu item ${item.item_id} is unavailable`);
            }

            const price = Number(menuItems[0].price);
            total_amount += price * item.quantity;

            await connection.execute(
                `INSERT INTO order_items
                 (order_id, item_id, quantity, unit_price)
                 VALUES (?, ?, ?, ?)`,
                [id, item.item_id, item.quantity, price]
            );
        }

        // Update the order total
        await connection.execute(
            "UPDATE orders SET total_amount = ? WHERE order_id = ?",
            [total_amount, id]
        );

        await connection.commit();

        res.json({
            message: "Order updated successfully",
            order_id: Number(id),
            total_amount
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(error);
        res.status(400).json({ message: error.message });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});



// Remove an item from an order - Customer's own pending order
orderRouter.delete("/:id/items/:itemId", isAuthenticated, async (req, res) => {
    let connection;

    try {
        const { id, itemId } = req.params;
        const user_id = req.session.user.user_id;

        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Check if the order belongs to the logged-in customer
        const [orders] = await connection.execute(
            "SELECT * FROM orders WHERE order_id = ? AND user_id = ?",
            [id, user_id]
        );

        if (orders.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "Order not found"
            });
        }

        // Only pending orders can be modified
        if (orders[0].order_status !== "pending") {
            await connection.rollback();
            return res.status(400).json({
                message: "Only pending orders can be modified"
            });
        }

        // Check if the item exists in this order
        const [items] = await connection.execute(
            "SELECT * FROM order_items WHERE order_id = ? AND item_id = ?",
            [id, itemId]
        );

        if (items.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                message: "Item not found in this order"
            });
        }

        // Remove the item
        await connection.execute(
            "DELETE FROM order_items WHERE order_id = ? AND item_id = ?",
            [id, itemId]
        );

        // Calculate the new order total
        const [result] = await connection.execute(
            `SELECT SUM(quantity * unit_price) AS total_amount
             FROM order_items
             WHERE order_id = ?`,
            [id]
        );

        const total_amount = result[0].total_amount || 0;

        // Update the order total
        await connection.execute(
            "UPDATE orders SET total_amount = ? WHERE order_id = ?",
            [total_amount, id]
        );

        await connection.commit();

        res.json({
            message: "Item removed successfully",
            order_id: Number(id),
            total_amount
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error(error);
        res.status(500).json({
            message: "Database error"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});



 // Update order status - Admin only
orderRouter.put("/:id/status", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { order_status } = req.body;

        // Validate order status
        const validStatuses = [
            "pending",
            "preparing",
            "ready",
            "delivered",
            "cancelled"
        ];

        if (!validStatuses.includes(order_status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        // Update the order status
        const [result] = await pool.execute(
            "UPDATE orders SET order_status = ? WHERE order_id = ?",
            [order_status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.json({
            message: "Order status updated successfully",
            order_id: Number(id),
            order_status
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});






export default orderRouter;
