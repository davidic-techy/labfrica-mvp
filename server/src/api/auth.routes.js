/**
 * @fileoverview Authentication routes for the Labfrica API.
 *
 * This router handles all endpoints related to user authentication,
 * such as logging in (POST /login) and retrieving the
 * currently authenticated user's profile (GET /me).
 *
 * @path /api/v1/auth
 */

// 1. Core Imports
import { Router } from "express";
import { login, getMyProfile } from "../controllers/auth.controller.js";
import { checkAuth } from "../middleware/auth.middleware.js";

// 2. Router Initialization
const router = Router();

// 3. Route Definitions

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate a user (Ministry or Lab) and return a JWT.
 * The body should contain { email, password }.
 * @access  Public
 */
router.post("/login", login);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get the profile of the currently authenticated user.
 * This is a protected route; it requires a valid JWT
 * to be sent in the 'Authorization' header.
 * @access  Private
 */
router.get(
  "/me",
  checkAuth, // <-- Middleware: This runs first to check the token
  getMyProfile // <-- Controller: This runs only if checkAuth succeeds
);

// 4. Export
export default router;
