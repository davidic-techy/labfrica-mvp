/**
 * @fileoverview Main Express application setup file.
 *
 * This file creates the Express app, loads all global middleware
 * (like CORS, JSON parsing), and mounts the API v1 routers.
 * It also includes a robust 404 handler and a global error handler.
 */

// 1. Core Imports
import express from "express";
import cors from "cors";
// We do NOT import dotenv here. It is preloaded by nodemon.

// 2. Route Imports
import authRoutes from "./api/auth.routes.js";
import ministryRoutes from "./api/ministry.routes.js";
import labRoutes from "./api/lab.routes.js";

// 3. Initial Setup
const app = express();

// 4. Global Middleware
//
// Enable CORS with a dynamic allow-list.
// This is critical for security.
const allowedOrigins = [
  "http://localhost:8080", // live-server default
  "http://127.0.0.1:8080",
  "http://127.0.0.1:5500", // Common VS Code Live Server port
  process.env.CORS_ORIGIN, // For production (e.g., https://yourname.github.io)
].filter(Boolean); // Removes undefined/null values

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like Postman, server-to-server)
    // or requests from our allow-list.
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`[CORS Blocked]: ${origin}`);
      callback(new Error("Not allowed by CORS"));
    }
  },
};
app.use(cors(corsOptions));

// Enable built-in JSON parsing (replaces bodyParser.json())
app.use(express.json());

// Enable built-in URL-encoded data parsing
app.use(express.urlencoded({ extended: true }));

// 5. API Routes
//
// Mount all API v1 routes under the '/api/v1' prefix.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/ministry", ministryRoutes);
app.use("/api/v1/lab", labRoutes);

// 6. Health Check Route
// A simple route to check if the server is running (good for hosting services).
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Labfrica API is running." });
});

// 7. Error Handling Middleware
//
// 404 Handler: This must be *after* all routes.
// It catches any request that didn't match a route.
app.use((req, res, next) => {
  const error = new Error(
    "Not Found - The route you requested does not exist."
  );
  error.status = 404;
  next(error); // Pass the error to the global error handler
});

// Global Error Handler: This must be the *last* app.use()
// It catches all errors passed by `next(error)`.
app.use((error, req, res, next) => {
  // Log the error for debugging
  console.error(`[Global Error Handler]: ${error.message}`);
  // Don't log the full stack trace for simple 404s
  if (error.status !== 404) {
    console.error(error.stack);
  }

  // Send a standardized error response
  res.status(error.status || 500).json({
    message: error.message || "Internal Server Error",
  });
});

// 8. Export
// Export the configured app to be used by server.js
export default app;
