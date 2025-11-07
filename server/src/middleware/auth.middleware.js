/**
 * @fileoverview Authentication middleware for the Labfrica API.
 *
 * This file provides functions to protect routes by:
 * 1. `checkAuth`: Verifying a user's JSON Web Token (JWT).
 * 2. `checkRole`: Checking if an authenticated user has the required role.
 */

// 1. Core Imports
import jwt from "jsonwebtoken";
// (No dotenv import is needed)

// 2. Configuration
// Environment variables are preloaded globally
const JWT_SECRET = process.env.JWT_SECRET;

/**
 * @name checkAuth
 * @desc Middleware to verify a user's JWT.
 * It checks for a valid token in the 'Authorization' header.
 * If valid, it attaches the decoded token payload to `req.user`.
 *
 * @param {object} req - Express request object.
 * @param {object} res - Express response object.
 * @param {function} next - Express next middleware function.
 */
export const checkAuth = (req, res, next) => {
  try {
    // 1. Check for JWT Secret on the server
    if (!JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined. Server configuration error.");
    }

    // 2. Get the token from the 'Authorization' header
    // The header is expected to be in the format: "Bearer <token>"
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication failed: No token provided or invalid format.",
      });
    }

    // 3. Extract the token string
    const token = authHeader.split(" ")[1];

    // 4. Verify the token
    // `jwt.verify` decodes the token and checks its signature.
    // If it's invalid or expired, it will throw an error.
    const decodedPayload = jwt.verify(token, JWT_SECRET);

    // 5. Attach user payload to the request
    // The payload (containing userId, role, labId) is now available
    // for all subsequent routes and middleware (e.g., checkRole).
    req.user = decodedPayload;

    // 6. Proceed to the next middleware or route handler
    next();
  } catch (error) {
    // 7. Handle errors
    if (error.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Authentication failed: Token has expired." });
    }
    if (error.name === "JsonWebTokenError") {
      return res
        .status(401)
        .json({ message: "Authentication failed: Invalid token." });
    }
    // Handle server config error (JWT_SECRET missing)
    console.error("Authentication Error:", error.message);
    res.status(500).json({ message: "Internal server error." });
  }
};

/**
 * @name checkRole
 * @desc Middleware generator to check user role.
 * This is a higher-order function. You call it with a role
 * (e.g., checkRole('MINISTRY')), and it returns a
 * middleware function that checks if the user has that role.
 *
 * @param {string} requiredRole - The role required to access the route (e.g., 'MINISTRY', 'LAB').
 * @returns {function} An Express middleware function.
 */
export const checkRole = (requiredRole) => {
  // This returned function is the actual middleware
  return (req, res, next) => {
    // 1. Check if req.user exists (from checkAuth)
    if (!req.user || !req.user.role) {
      // This should technically be caught by checkAuth, but it's good practice.
      return res.status(401).json({ message: "Authentication required." });
    }

    // 2. Compare the user's role with the required role
    if (req.user.role !== requiredRole) {
      // 403 Forbidden: You are authenticated, but you don't have permission.
      return res.status(403).json({
        message: `Access denied. You must have the '${requiredRole}' role.`,
      });
    }

    // 3. User has the correct role, proceed.
    next();
  };
};
