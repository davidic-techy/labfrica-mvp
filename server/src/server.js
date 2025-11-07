/**
 * @fileoverview Main server entry point for the Labfrica API.
 *
 * This file is responsible for starting the HTTP server.
 * It imports the configured Express app from `app.js`,
 * reads the port from environment variables,
 * and starts listening for incoming connections.
 */

// 1. Core Imports
// We no longer need dotenv here, it's preloaded by the `npm run dev` script.
// import dotenv from 'dotenv';
// dotenv.config();

// Import the configured Express app
import app from "./app.js";

// 2. Configuration
// (All environment variables are now loaded automatically)

// 3. Server Initialization
//
// Get the port from environment variables, or default to 5000
const PORT = process.env.PORT || 5000;

// 4. Start the Server
//
// We use a try-catch block here as a best practice
// in case the port is already in use or another
// startup error occurs.
try {
  app.listen(PORT, () => {
    // Professional logging to confirm the server is running
    console.log(`[Labfrica API] Server running successfully.`);
    console.log(`[Labfrica API] Listening on http://localhost:${PORT}`);
  });
} catch (error) {
  console.error(`[Labfrica API] Failed to start server: ${error.message}`);
  process.exit(1); // Exit with failure
}
