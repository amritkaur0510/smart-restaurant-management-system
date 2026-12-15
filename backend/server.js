import session from "express-session";
import "dotenv/config";
import express from "express";
import cors from "cors";
import pool from "./config/db.js";

import userRouter from "./routes/user.js";
import menuRouter from "./routes/menu.js"
import orderRouter from "./routes/order.js";
import reservationRoutes from "./routes/reservation.js";
import eventRouter from "./routes/event.js"
import chatBotrouter from "./routes/chatbot.js";


const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,   
    cookie: {
        maxAge: 1000 * 60 * 60
    }
}));

app.use("/api/users", userRouter);
app.use("/api/menu", menuRouter);
app.use("/api/order",orderRouter)
app.use("/api/reservations",reservationRoutes )
app.use("/api/events", eventRouter);
app.use("/api/chatbot", chatBotrouter);


// Test route
app.get("/", (req, res) => {
    res.send("Smart Restaurant Backend is running!");
});

// Test MySQL connection
pool.getConnection()
    .then(connection => {
        console.log("MySQL connected successfully!");
        connection.release();
    })
    .catch(error => {
        console.error("MySQL connection failed:", error.message);
    });

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
