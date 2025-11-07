/**
 * @fileoverview Authentication logic for the Labfrica login page.
 *
 * This script handles:
 * 1. Immediate redirection if a user is already logged in.
 * 2. The login form submission.
 * 3. Calling the login API endpoint.
 * 4. Storing the JWT in localStorage.
 * 5. Redirecting the user to the correct portal (Ministry or Lab) on success.
 * 6. Displaying loading states and error messages.
 */

// 1. --- Configuration ---

// The base URL of our backend API
const API_BASE_URL = "https://labfrica-mvp.onrender.com/api/v1";

// 2. --- DOM Element Selection ---
// We select all elements we need to interact with at the top.
const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const buttonText = document.getElementById("button-text");
const loadingSpinner = document.getElementById("loading-spinner");
const errorMessageDiv = document.getElementById("error-message");

// 3. --- Helper Functions ---

/**
 * Decodes a JWT token to extract its payload (e.g., user role).
 * @param {string} token - The JWT string.
 * @returns {object | null} The decoded payload object or null if invalid.
 */
function decodeToken(token) {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
  } catch (e) {
    console.error("Failed to decode token:", e);
    return null;
  }
}

/**
 * Toggles the loading state of the login button.
 * @param {boolean} isLoading - Whether to show the loading state.
 */
function setLoading(isLoading) {
  if (isLoading) {
    loginButton.disabled = true;
    buttonText.textContent = "Logging In...";
    loadingSpinner.classList.remove("hidden");
    errorMessageDiv.classList.add("hidden"); // Hide old errors
  } else {
    loginButton.disabled = false;
    buttonText.textContent = "Log In";
    loadingSpinner.classList.add("hidden");
  }
}

/**
 * Displays an error message to the user.
 * @param {string} message - The error message to display.
 */
function showError(message) {
  errorMessageDiv.textContent = message;
  errorMessageDiv.classList.remove("hidden");
}

/**
 * Redirects the user based on their role from the token.
 * @param {string} token - The JWT string.
 */
function redirectUser(token) {
  const user = decodeToken(token);
  if (!user || !user.role) {
    // If token is invalid, clear it
    localStorage.removeItem("token");
    return;
  }

  // Redirect to the correct portal
  if (user.role === "MINISTRY") {
    window.location.href = "dashboard.html";
  } else if (user.role === "LAB") {
    window.location.href = "lab.html";
  } else {
    // Unknown role, clear token and show error
    localStorage.removeItem("token");
    showError("Invalid user role. Please contact support.");
  }
}

// 4. --- Main Logic ---

/**
 * Handles the login form submission.
 * @param {Event} event - The form submit event.
 */
async function handleLogin(event) {
  event.preventDefault(); // Stop the form from reloading the page
  setLoading(true);

  const email = emailInput.value;
  const password = passwordInput.value;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    // Get the response data (even for errors)
    const data = await response.json();

    if (!response.ok) {
      // If response is not 2xx, show the error message from the API
      showError(data.message || "An unknown error occurred.");
      setLoading(false);
      return;
    }

    // --- Login Successful ---

    // 1. Store the token in localStorage
    localStorage.setItem("token", data.token);

    // 2. Redirect to the correct dashboard
    redirectUser(data.token);
  } catch (error) {
    // This catches network errors (e.g., server is down)
    console.error("Login Fetch Error:", error);
    showError("Could not connect to the server. Please try again later.");
    setLoading(false);
  }
}

/**
 * Main initialization function.
 * Runs when the DOM is fully loaded.
 */
function main() {
  // 1. Check if user is already logged in
  const existingToken = localStorage.getItem("token");
  if (existingToken) {
    // If so, try to redirect them immediately
    redirectUser(existingToken);
    // We don't stop here, in case the token is expired.
    // The user can still log in again.
  }

  // 2. Add the event listener to the login form
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }
}

// 5. --- Event Listeners ---

// Wait for the HTML document to be fully loaded before running our main function
document.addEventListener("DOMContentLoaded", main);
