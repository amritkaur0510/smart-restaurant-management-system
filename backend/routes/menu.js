import express from "express";
import pool from "../config/db.js";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";



const menuRouter = express.Router();

// Get all menu items - Public
menuRouter.get("/", async (req, res) => {
    try {
        const [items] = await pool.execute(
            "SELECT * FROM menu_items"
        );

        res.json(items);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Database error" });
    }
});

menuRouter.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [items] = await pool.execute(
            "SELECT * FROM menu_items WHERE item_id = ?",
            [id]
        );

        if (items.length === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        res.json(items[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});



// Add a new menu item - Admin only
menuRouter.post("/", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const {name,category,cuisine,description,ingredients, price,dietary_info,allergens} = req.body;

        if (!name || !category || !cuisine || !price) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        const [result] = await pool.execute(
            `INSERT INTO menu_items
            (name, category, cuisine, description, ingredients,
            price, dietary_info, allergens)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name,category,cuisine,description,ingredients,price,dietary_info,allergens
            ]
        );

        res.status(201).json({
            message: "Menu item added successfully",
            item_id: result.insertId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});

// Update menu item - Admin only
menuRouter.put("/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            category,
            cuisine,
            description,
            ingredients,
            price,
            dietary_info,
            allergens,
            is_available
        } = req.body;

        const [result] = await pool.execute(
            `UPDATE menu_items
             SET name = ?, category = ?, cuisine = ?, description = ?,
                 ingredients = ?, price = ?, dietary_info = ?,
                 allergens = ?, is_available = ?
             WHERE item_id = ?`,
            [
                name,
                category,
                cuisine,
                description,
                ingredients,
                price,
                dietary_info,
                allergens,
                is_available,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        res.json({
            message: "Menu item updated successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});


// Delete menu item - Admin only
menuRouter.delete("/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await pool.execute(
            "DELETE FROM menu_items WHERE item_id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        res.json({
            message: "Menu item deleted successfully"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database error"
        });
    }
});


export default menuRouter;
