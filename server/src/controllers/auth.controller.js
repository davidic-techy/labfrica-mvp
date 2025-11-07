/**
 * @fileoverview Authentication controller for the Labfrica API.
 *
 * This file contains the business logic for user authentication,
 * including login and retrieving user profiles. It interacts
 * with the database and handles password verification and
 * JSON Web Token (JWT) creation.
 */

// 1. Core Imports
import prisma from "../services/prisma.service.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
// (No dotenv import is needed)

// 2. Configuration
// Environment variables are preloaded globally
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = "1d"; // Token will be valid for 1 day

/**
 * @name login
 * @desc Authenticates a user and returns a JWT.
 * @route POST /api/v1/auth/login
 * @access Public
 *
 * @param {object} req - Express request object. Body contains { email, password }.
 * @param {object} res - Express response object.
 */
export const login = async (req, res) => {
  try {
    // 1. Get credentials from request body
    const { email, password } = req.body;

    // 2. Validation: Check if data was provided
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Please provide both email and password." });
    }

    // 3. Find User: Look up the user in the database
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // 4. Validate User: Check if user exists
    if (!user) {
      // Security: Use a generic error message to prevent email enumeration
      return res.status(401).json({ message: "Invalid credentials." });
    }

    // 5. Validate Password: Compare provided password with stored hash
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    // 6. Check for JWT Secret (Server-side check)
    if (!JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined. Server configuration error.");
    }

    // 7. Create JWT Payload
    // This payload will be encoded in the token and used by
    // our middleware to identify the user on future requests.
    const payload = {
      userId: user.id,
      role: user.role,
      labId: user.labId, // Will be null if it's a MINISTRY user
    };

    // 8. Sign the Token
    const token = jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    // 9. Send Success Response
    res.status(200).json({
      message: "Login successful.",
      token: token,
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

/**
 * @name getMyProfile
 * @desc Gets the profile of the currently authenticated user.
 * @route GET /api/v1/auth/me
 * @access Private
 *
 * @param {object} req - Express request object. `req.user` is attached by `checkAuth` middleware.
 * @param {object} res - Express response object.
 */
export const getMyProfile = async (req, res) => {
  try {
    // 1. Get user ID from the middleware
    // The `checkAuth` middleware (which ran before this)
    // verified the token and attached its payload to `req.user`.
    const userId = req.user.userId;

    // 2. Find User in Database
    // We re-fetch the user to ensure we have the most up-to-date data.
    // Crucially, we use `select` to *exclude* the passwordHash.
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        labId: true,
        createdAt: true,
      },
    });

    // 3. Validate User
    if (!user) {
      // This case is rare, e.g., user was deleted but token is still valid.
      return res.status(404).json({ message: "User not found." });
    }

    // 4. Send Profile
    res.status(200).json(user);
  } catch (error) {
    console.error("Get Profile Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};
