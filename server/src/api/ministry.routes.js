/**
 * @fileoverview Ministry-specific routes for the Labfrica API.
 *
 * This router handles all endpoints for the Ministry portal,
 * including lab registration, dashboard data retrieval, and
 * viewing all registered labs.
 *
 * All routes in this file are protected and require a user
 * with the 'MINISTRY' role.
 *
 * @path /api/v1/ministry
 */

// 1. Core Imports
import { Router } from "express";
import {
  registerLab,
  getMinistryDashboard,
  getAllLabs,
} from "../controllers/ministry.controller.js";
import { checkAuth, checkRole } from "../middleware/auth.middleware.js";

// 2. Router Initialization
const router = Router();

// 3. Middleware Application
//
// We apply middleware at the router level.
// This means *every* route defined in this file (POST, GET, etc.)
// will *first* run checkAuth, then checkRole('MINISTRY').
// This is more efficient and secure than adding it to each route.
router.use(checkAuth);
router.use(checkRole("MINISTRY"));

// 4. Route Definitions

/**
 * @route   POST /api/v1/ministry/labs
 * @desc    Register a new laboratory and create its login credentials.
 * @access  Private (Ministry Only)
 */
router.post("/labs", registerLab);

/**
 * @route   GET /api/v1/ministry/dashboard
 * @desc    Get aggregated data for the Ministry dashboard.
 * @access  Private (Ministry Only)
 */
router.get("/dashboard", getMinistryDashboard);

/**
 * @route   GET /api/v1/ministry/labs
 * @desc    Get a list of all registered laboratories.
 * @access  Private (Ministry Only)
 */
router.get("/labs", getAllLabs);

// 5. Export
export default router;
