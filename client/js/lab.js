/**
 * @fileoverview Client-side logic for the Labfrica Lab Portal.
 *
 * This script handles:
 * 1. Fetching the lab's profile (for the header) and submission history.
 * 2. Rendering the submission history table.
 * 3. Handling the "Submit New Test Result" form.
 * 4. User logout.
 * 5. Error handling, including logging out the user on auth failure (401).
 */

// 1. --- Configuration ---

const API_BASE_URL = "https://labfrica-mvp.onrender.com/api/v1";

// 2. --- DOM Element Selection ---
const dom = {
  logoutButton: document.getElementById("logout-button"),
  labNameHeader: document.getElementById("lab-name-header"),

  // Form Elements
  submitForm: document.getElementById("submit-result-form"),
  submitErrorMessage: document.getElementById("submit-error-message"),
  patientIdInput: document.getElementById("patient-id"),
  testTypeInput: document.getElementById("test-type"),
  testResultInput: document.getElementById("test-result"),
  testNotesInput: document.getElementById("test-notes"),
  submitButton: document.getElementById("submit-result-button"),
  submitSpinner: document.getElementById("submit-spinner"),
  submitButtonText: document.getElementById("submit-button-text"),

  // History Table Elements
  historyLoadingSpinner: document.getElementById("history-loading-spinner"),
  historyTableContainer: document.getElementById("history-table-container"),
  resultsTableBody: document.getElementById("results-table-body"),
};

// 3. --- Helper Functions ---

/**
 * Handles user logout by clearing the token and redirecting.
 */
function handleLogout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

/**
 * Formats an ISO 8601 timestamp into a readable format.
 * @param {string} isoString - The ISO 8601 date string.
 * @returns {string} A formatted date/time (e.g., "6 Nov 2025, 8:42 PM").
 */
function formatTimestamp(isoString) {
  const date = new Date(isoString);
  const options = {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  return date.toLocaleString("en-NG", options);
}

// 4. --- API Service ---
/**
 * A wrapper for fetch to handle API calls, add auth headers,
 * and manage errors.
 */
const apiService = {
  _getToken: () => {
    const token = localStorage.getItem("token");
    if (!token) {
      handleLogout(); // No token, log out
      throw new Error("No auth token found.");
    }
    return token;
  },

  _handleAuthError: (response) => {
    if (response.status === 401 || response.status === 403) {
      // Token is invalid or expired
      handleLogout();
    }
  },

  /**
   * Performs a GET request.
   * @param {string} endpoint - The API endpoint (e.g., '/lab/results').
   * @returns {Promise<object>} The JSON response data.
   */
  get: async (endpoint) => {
    const token = apiService._getToken();

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        apiService._handleAuthError(response);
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
    const token = apiService._getToken();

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
        apiService._handleAuthError(response);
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

// 5. --- UI Rendering Functions ---

/**
 * Toggles the loading state of the submit form.
 * @param {boolean} isLoading - Whether to show the loading state.
 */
function setFormLoading(isLoading) {
  dom.submitButton.disabled = isLoading;
  if (isLoading) {
    dom.submitSpinner.classList.remove("hidden");
    dom.submitButtonText.textContent = "Submitting...";
    dom.submitErrorMessage.classList.add("hidden"); // Hide old errors
  } else {
    dom.submitSpinner.classList.add("hidden");
    dom.submitButtonText.textContent = "Submit Result";
  }
}

/**
 * Displays an error message on the submit form.
 * @param {string} message - The error message to display.
 */
function showFormError(message) {
  dom.submitErrorMessage.textContent = message;
  dom.submitErrorMessage.classList.remove("hidden");
}

/**
 * Renders the submission history table.
 * @param {Array<object>} results - An array of test result objects.
 */
function renderHistoryTable(results) {
  // Clear any existing rows
  dom.resultsTableBody.innerHTML = "";

  if (results.length === 0) {
    dom.resultsTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="px-6 py-4 text-center text-gray-500">
          You have not submitted any results yet.
        </td>
      </tr>
    `;
  } else {
    results.forEach((result) => {
      const row = `
        <tr>
          <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
            ${result.patientIdentifier}
          </td>
          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
            ${result.testType}
          </td>
          <td class="px-6 py-4 whitespace-nowrap text-sm">
            <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
              result.result === "Positive"
                ? "bg-red-100 text-red-800"
                : "bg-green-100 text-green-800"
            }">
              ${result.result}
            </span>
          </td>
          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            ${formatTimestamp(result.createdAt)}
          </td>
        </tr>
      `;
      dom.resultsTableBody.innerHTML += row;
    });
  }

  // Show the table and hide the spinner
  dom.historyLoadingSpinner.classList.add("hidden");
  dom.historyTableContainer.classList.remove("hidden");
}

// 6. --- Main Data Fetching & Event Handlers ---

/**
 * Fetches all necessary data for the lab portal and renders it.
 * This includes the user's profile (for lab name) and their results history.
 */
async function loadLabData() {
  try {
    // Show loading spinner for table
    dom.historyLoadingSpinner.classList.remove("hidden");
    dom.historyTableContainer.classList.add("hidden");

    // Fetch user profile and results history in parallel
    // NOTE: We need to modify the backend '/auth/me' controller
    // to include the user's lab name for this to work.
    const [profileData, resultsData] = await Promise.all([
      apiService.get("/auth/me"),
      apiService.get("/lab/results"),
    ]);

    // Render Lab Name
    // We assume the /auth/me endpoint has been modified to return lab info
    if (profileData.lab && profileData.lab.name) {
      dom.labNameHeader.textContent = `- ${profileData.lab.name}`;
    }

    // Render History Table
    renderHistoryTable(resultsData);
  } catch (error) {
    console.error("Failed to load lab data:", error);
    // If auth fails, the user will be logged out by the apiService.
    // For other errors, we can show a message in the table.
    dom.resultsTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="px-6 py-4 text-center text-red-500">
          Failed to load submission history.
        </td>
      </tr>
    `;
    dom.historyLoadingSpinner.classList.add("hidden");
    dom.historyTableContainer.classList.remove("hidden");
  }
}

/**
 * Handles the submission of the "New Test Result" form.
 * @param {Event} event - The form submit event.
 */
async function handleSubmitResult(event) {
  event.preventDefault();
  setFormLoading(true);

  // Get data from the form
  const data = {
    patientIdentifier: dom.patientIdInput.value,
    testType: dom.testTypeInput.value,
    result: dom.testResultInput.value,
    notes: dom.testNotesInput.value,
  };

  try {
    // Call the API to submit
    await apiService.post("/lab/results", data);

    // Success!
    setFormLoading(false);
    dom.submitForm.reset(); // Clear the form

    // Refresh the history table to show the new result
    // We can be optimistic and just re-fetch the results
    const resultsData = await apiService.get("/lab/results");
    renderHistoryTable(resultsData);
  } catch (error) {
    // Show the error message from the API
    setFormLoading(false);
    showFormError(error.message);
  }
}

/**
 * Main initialization function.
 */
function main() {
  // Attach all event listeners
  dom.logoutButton.addEventListener("click", handleLogout);
  dom.submitForm.addEventListener("submit", handleSubmitResult);

  // Fetch initial data
  loadLabData();
}

// Wait for the HTML document to be fully loaded
document.addEventListener("DOMContentLoaded", main);
