import express from "express";
import pool from "../config/db.js";
import bcrypt from "bcrypt";
import { isAuthenticated, isAdmin } from "../middleware/auth.js";

const userRouter = express.Router();

// Get all users - Admin only
userRouter.get("/", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const [user] = await pool.execute(
      "SELECT user_id, first_name, last_name, email, role FROM users",
    );

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database error" });
  }
});

userRouter.get("/session", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      message: "Not logged in",
    });
  }

  res.json({
    user: req.session.user,
  });
});

// Logout user
userRouter.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Unable to logout",
      });
    }

    res.clearCookie("connect.sid");

    res.json({
      message: "Logout successful",
    });
  });
});

// Get user by ID - Admin only
userRouter.get("/:id", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [users] = await pool.execute(
      "SELECT user_id, first_name, last_name, email, role FROM users WHERE user_id = ?",
      [id],
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(users[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database error" });
  }
});

// Create a new user - Public registration

userRouter.post("/", async (req, res) => {
  try {
    const { first_name, last_name, email, password } = req.body;

    if (!first_name || !last_name || !email || !password) {
      return res.status(400).json({
        message: "Please fill in all required fields",
      });
    }

    // Hash the password
    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      `INSERT INTO users (first_name, last_name, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`,
      [first_name, last_name, email, password_hash, "customer"],
    );

    // Create a session for the new customer
    req.session.user = {
      user_id: result.insertId,
      first_name,
      email,
      role: "customer",
    };

    // Save the session before sending the response
    req.session.save((error) => {
      if (error) {
        console.error(error);
        return res.status(500).json({
          message: "Unable to create session",
        });
      }

      res.status(201).json({
        message: "User created successfully",
        user: req.session.user,
      });
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    res.status(500).json({ message: "Database error" });
  }
});

// Update user - Admin only
userRouter.put("/:id", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, email } = req.body;

    const [result] = await pool.execute(
      `UPDATE users
             SET first_name = ?, last_name = ?, email = ?
             WHERE user_id = ?`,
      [first_name, last_name, email, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      message: "User updated successfully",
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    res.status(500).json({
      message: "Database error",
    });
  }
});

// Delete user - Admin only
userRouter.delete("/:id", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute("DELETE FROM users WHERE user_id = ?", [
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Database error" });
  }
});

// Login user - Public
userRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // Find user by email
    const [users] = await pool.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    const user = users[0];

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Compare password with stored hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Store user information in session
    req.session.user = {
      user_id: user.user_id,
      first_name: user.first_name,
      email: user.email,
      role: user.role,
    };
    res.json({
      message: "Login successful",
      user: req.session.user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Database error",
    });
  }
});
export default userRouter;
