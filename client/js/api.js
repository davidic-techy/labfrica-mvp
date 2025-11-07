/**
 * @fileoverview Central API service for the Labfrica frontend.
 *
 * This file provides a reusable service for making authenticated API calls.
 * It handles:
 * 1. Attaching the JWT token to all requests.
 * 2. Centralized error handling, especially for 401/403 auth errors.
 * 3. A single `handleLogout` function for the entire application.
 */

// 1. --- Configuration ---

const API_BASE_URL = "http://localhost:5000/api/v1";

// 2. --- Centralized Logout Function ---

/**
 * Handles user logout by clearing the token and redirecting to the login page.
 */
export function handleLogout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

// 3. --- Helper Functions ---

/**
 * Retrieves the auth token from localStorage.
 * If not found, it logs the user out and throws an error.
 * @returns {string} The JWT token.
 */
function getToken() {
  const token = localStorage.getItem("token");
  if (!token) {
    handleLogout(); // No token, log out
    throw new Error("No auth token found. User logged out.");
  }
  return token;
}

/**
 * Handles common HTTP error responses, logging out on 401/403.
 * @param {Response} response - The fetch response object.
 */
function handleAuthError(response) {
  if (response.status === 401 || response.status === 403) {
    // Token is invalid, expired, or user is not authorized
    handleLogout();
  }
}

// 4. --- API Service Definition ---

/**
 * A wrapper for fetch to handle API calls.
 */
export const apiService = {
  /**
   * Performs a GET request.
   * @param {string} endpoint - The API endpoint (e.g., '/ministry/dashboard').
   * @returns {Promise<object>} The JSON response data.
   */
  get: async (endpoint) => {
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        handleAuthError(response);
        throw new Error(`API error: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`GET request to ${endpoint} failed:`, error);
      throw error; // Re-throw to be caught by the caller
    }
  },

  /**
   * Performs a POST request.
   * @param {string} endpoint - The API endpoint.
   * @param {object} body - The data to send in the request body.
   * @returns {Promise<object>} The JSON response data.
   */
  post: async (endpoint, body) => {
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        handleAuthError(response);
        // Pass the API's error message to the caller
        throw new Error(data.message || `API error: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error(`POST request to ${endpoint} failed:`, error);
      throw error;
    }
  },
};
