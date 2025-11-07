/**
 * @fileoverview Lab-specific routes for the Labfrica API.
 *
 * This router handles all endpoints for the Lab portal,
 * primarily submitting new test results and retrieving
 * a lab's own submission history.
 *
 * All routes in this file are protected and require a user
 * with the 'LAB' role.
 *
 * @path /api/v1/lab
 */

// 1. Core Imports
import { Router } from "express";
import {
  submitTestResult,
  getMyLabResults,
} from "../controllers/lab.controller.js";
import { checkAuth, checkRole } from "../middleware/auth.middleware.js";

// 2. Router Initialization
const router = Router();

// 3. Middleware Application
//
// Apply middleware to all routes in this file.
// Any request to /api/v1/lab/* must pass
// an authentication check (checkAuth) and
// a role check for 'LAB' (checkRole).
router.use(checkAuth);
router.use(checkRole("LAB"));

// 4. Route Definitions

/**
 * @route   POST /api/v1/lab/results
 * @desc    Submit a new test result for the authenticated lab.
 * @access  Private (Lab Only)
 */
router.post("/results", submitTestResult);

/**
 * @route   GET /api/v1/lab/results
 * @desc    Get all test results submitted by the authenticated lab.
 * @access  Private (Lab Only)
 */
router.get("/results", getMyLabResults);

// 5. Export
export default router;
