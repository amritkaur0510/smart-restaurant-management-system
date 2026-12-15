import express from "express";
import { GoogleGenAI } from "@google/genai";
import pool from "../config/db.js";

const chatBotrouter = express.Router();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

chatBotrouter.post("/", async (req, res) => {
  const { message } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({
      message: "Please enter a message.",
    });
  }

  try {
    console.time("Database Query");

    const [menuItems] = await pool.execute(
      `SELECT name, category, cuisine, description,
            ingredients, price, dietary_info, allergens
     FROM menu_items
     WHERE is_available = 1`,
    );

    console.timeEnd("Database Query");

    // Convert menu items into text for Gemini
    const menu = menuItems
      .map(
        (item) => `
            Name: ${item.name}
            Category: ${item.category}
            Cuisine: ${item.cuisine}
            Description: ${item.description}
            Ingredients: ${item.ingredients}
            Price: $${item.price}
            Dietary Information: ${item.dietary_info}
            Allergens: ${item.allergens}
        `,
      )
      .join("\n");

    console.time("Gemini Response");

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: `
                You are a friendly AI assistant for Birch Restaurant.

                Here is the current available menu:
                ${menu}

                Instructions:
                - Recommend dishes only from the provided menu.
                - Use the actual prices and ingredients.
                - Help customers find vegetarian and other dietary options.
                - Never invent dishes, prices, or ingredients.
                - If information is unavailable, say so.
                - For allergy questions, advise customers to confirm
                  allergen information with restaurant staff.
                - Keep answers friendly and concise.

                Customer: ${message}
            `,
    });
    console.timeEnd("Gemini Response");

    res.json({
      reply: response.text,
    });
  } catch (error) {
    console.error("Gemini API error:", error);

    res.status(500).json({
      message: "Sorry, the AI assistant is currently unavailable.",
    });
  }
});

export default chatBotrouter;
