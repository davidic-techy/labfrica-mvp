/**
 * @fileoverview Client-side logic for the Labfrica Ministry Dashboard.
 *
 * This script handles:
 * 1. Fetching all dashboard data (KPIs, tables, charts) from protected API endpoints.
 * 2. Rendering all dynamic content.
 * 3. Handling the "Register New Lab" modal and form submission.
 * 4. User logout.
 * 5. Error handling, including logging out the user on auth failure (401).
 */

// 1. --- Configuration ---

const API_BASE_URL = "https://labfrica-mvp.onrender.com/api/v1";

// 2. --- DOM Element Selection ---
// We select all elements at the top for organization.
const dom = {
  // General Page
  dashboardLoadingSpinner: document.getElementById("dashboard-loading-spinner"),
  dashboardContent: document.getElementById("dashboard-content"),
  logoutButton: document.getElementById("logout-button"),

  // KPIs
  kpiTotalLabs: document.getElementById("kpi-total-labs"),
  kpiTotalTests: document.getElementById("kpi-total-tests"),

  // Tables
  recentResultsTableBody: document.getElementById("recent-results-table-body"),
  allLabsTableBody: document.getElementById("all-labs-table-body"),

  // Chart
  regionChartCanvas: document.getElementById("region-chart-canvas"),

  // Modal Elements
  modal: document.getElementById("register-lab-modal"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  openModalButton: document.getElementById("open-register-modal-button"),
  closeModalButton: document.getElementById("close-register-modal-button"),

  // Modal Form
  registerForm: document.getElementById("register-lab-form"),
  registerButton: document.getElementById("register-lab-submit-button"),
  registerButtonText: document.getElementById("register-lab-button-text"),
  registerSpinner: document.getElementById("register-lab-spinner"),
  registerErrorMessage: document.getElementById("register-lab-error-message"),
};

// Global variable to hold the Chart.js instance
let regionChart = null;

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
  /**
   * Performs a GET request.
   * @param {string} endpoint - The API endpoint (e.g., '/ministry/dashboard').
   * @returns {Promise<object>} The JSON response data.
   */
  get: async (endpoint) => {
    const token = localStorage.getItem("token");
    if (!token) {
      handleLogout(); // No token, log out
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        // Token is invalid or expired
        handleLogout();
        return;
      }

      if (!response.ok) {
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
    const token = localStorage.getItem("token");
    if (!token) {
      handleLogout();
      return;
    }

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

      if (response.status === 401 || response.status === 403) {
        handleLogout();
        return;
      }

      if (!response.ok) {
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

// 5. --- Modal Service ---
/**
 * Manages the "Register Lab" modal.
 */
const modalService = {
  show: () => {
    dom.modal.classList.remove("hidden");
  },
  hide: () => {
    dom.modal.classList.add("hidden");
    dom.registerForm.reset(); // Clear form on close
    modalService.showError(null); // Hide any old errors
  },
  setLoading: (isLoading) => {
    dom.registerButton.disabled = isLoading;
    if (isLoading) {
      dom.registerSpinner.classList.remove("hidden");
      dom.registerButtonText.textContent = "Registering...";
      modalService.showError(null); // Hide old errors
    } else {
      dom.registerSpinner.classList.add("hidden");
      dom.registerButtonText.textContent = "Register Lab";
    }
  },
  showError: (message) => {
    if (message) {
      dom.registerErrorMessage.textContent = message;
      dom.registerErrorMessage.classList.remove("hidden");
    } else {
      dom.registerErrorMessage.classList.add("hidden");
    }
  },
};

// 6. --- Data Rendering Functions ---

/**
 * Renders the KPI cards (Total Labs, Total Tests).
 * @param {number} totalLabs - The total number of labs.
 * @param {number} totalTests - The total number of tests.
 */
function renderKPIs(totalLabs, totalTests) {
  dom.kpiTotalLabs.textContent = totalLabs;
  dom.kpiTotalTests.textContent = totalTests;
}

/**
 * Renders the 5 most recent test results into the table.
 * @param {Array<object>} recentResults - An array of result objects.
 */
function renderRecentResults(recentResults) {
  // Clear any existing "loading" rows
  dom.recentResultsTableBody.innerHTML = "";

  if (recentResults.length === 0) {
    dom.recentResultsTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="px-6 py-4 text-center text-gray-500">
          No results reported yet.
        </td>
      </tr>
    `;
    return;
  }

  recentResults.forEach((result) => {
    const row = `
      <tr>
        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
          ${result.lab.name}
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
    dom.recentResultsTableBody.innerHTML += row;
  });
}

/**
 * Renders the "Tests by Region" pie chart.
 * @param {Array<object>} testsByRegion - Data, e.g., [{ region: 'Lagos', count: 50 }]
 */
function renderRegionChart(testsByRegion) {
  const ctx = dom.regionChartCanvas.getContext("2d");

  if (regionChart) {
    regionChart.destroy(); // Destroy old chart if it exists
  }

  const labels = testsByRegion.map((data) => data.region);
  const data = testsByRegion.map((data) => data.count);

  regionChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Tests by Region",
          data: data,
          backgroundColor: [
            "#008751", // brand-green
            "#34D399", // emerald-400
            "#6EE7B7", // emerald-300
            "#FBBF24", // amber-400
            "#F87171", // red-400
          ],
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: "top",
        },
        title: {
          display: false,
        },
      },
    },
  });
}

/**
 * Renders the list of all registered labs into the table.
 * @param {Array<object>} labs - An array of lab objects.
 */
function renderAllLabs(labs) {
  dom.allLabsTableBody.innerHTML = "";

  if (labs.length === 0) {
    dom.allLabsTableBody.innerHTML = `
      <tr>
        <td colspan="4" class="px-6 py-4 text-center text-gray-500">
          No labs registered yet.
        </td>
      </tr>
    `;
    return;
  }

  labs.forEach((lab) => {
    const row = `
      <tr>
        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
          ${lab.name}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
          ${lab.region}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
          ${lab.city}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
          ${lab._count.testResults}
        </td>
      </tr>
    `;
    dom.allLabsTableBody.innerHTML += row;
  });
}

// 7. --- Main Data Fetching & Event Handlers ---

/**
 * Fetches all necessary data for the dashboard and renders it.
 */
async function fetchDashboardData() {
  try {
    // Show loading spinner, hide content
    dom.dashboardLoadingSpinner.classList.remove("hidden");
    dom.dashboardContent.classList.add("hidden");

    // Run API calls in parallel
    const [dashboardData, labsData] = await Promise.all([
      apiService.get("/ministry/dashboard"),
      apiService.get("/ministry/labs"),
    ]);

    // Render all components
    renderKPIs(dashboardData.totalLabs, dashboardData.totalTests);
    renderRecentResults(dashboardData.recentResults);
    renderRegionChart(dashboardData.testsByRegion);
    renderAllLabs(labsData);

    // Hide loading spinner, show content
    dom.dashboardLoadingSpinner.classList.add("hidden");
    dom.dashboardContent.classList.remove("hidden");
  } catch (error) {
    console.error("Failed to load dashboard:", error);
    // On failure, we'll be logged out by the API service if it was 401
    // For other errors, we could show a main page error message.
  }
}

/**
 * Handles the submission of the "Register Lab" form.
 * @param {Event} event - The form submit event.
 */
async function handleRegisterLab(event) {
  event.preventDefault();
  modalService.setLoading(true);

  // Get data from the form
  const formData = new FormData(dom.registerForm);
  const data = {
    name: formData.get("lab-name"),
    region: formData.get("lab-region"),
    city: formData.get("lab-city"),
    latitude: parseFloat(formData.get("lab-latitude")),
    longitude: parseFloat(formData.get("lab-longitude")),
    labUserEmail: formData.get("lab-email"),
    labUserPassword: formData.get("lab-password"),
  };

  try {
    // Call the API
    await apiService.post("/ministry/labs", data);

    // Success!
    modalService.setLoading(false);
    modalService.hide();
    fetchDashboardData(); // Refresh all dashboard data
  } catch (error) {
    // Show the error message from the API (e.g., "Email already in use")
    modalService.setLoading(false);
    modalService.showError(error.message);
  }
}

/**
 * Main initialization function.
 */
function main() {
  // Attach all event listeners
  dom.logoutButton.addEventListener("click", handleLogout);

  // Modal listeners
  dom.openModalButton.addEventListener("click", modalService.show);
  dom.closeModalButton.addEventListener("click", modalService.hide);
  dom.modalBackdrop.addEventListener("click", modalService.hide);

  // Form listener
  dom.registerForm.addEventListener("submit", handleRegisterLab);

  // Fetch initial data
  fetchDashboardData();
}

// Wait for the HTML document to be fully loaded
document.addEventListener("DOMContentLoaded", main);
