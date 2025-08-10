// Loader Functions
const showLoader = () => {
  const loader = document.getElementById("loader");
  if (loader) {
    loader.classList.add("show");
    document.body.classList.add('loading');
  }
};

const hideLoader = () => {
  const loader = document.getElementById("loader");
  if (loader) {
    loader.classList.remove("show");
    document.body.classList.remove('loading');
  }
};

// Close Modal with Accessibility Fix
const closeModal = (modalType) => {
  const modalElement = document.getElementById(modalType);
  if (modalElement) {
    // Remove focus from any focused element inside the modal before closing
    const focusedElement = modalElement.querySelector(":focus");
    if (focusedElement) {
      focusedElement.blur();
    }

    const modal = bootstrap.Modal.getInstance(modalElement);
    if (modal) {
      modal.hide();
    }
  }
};

// Alert
function setAlert(message, type) {
  const alertPlaceholder = document.getElementById("liveAlertPlaceholder");
  if (alertPlaceholder) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = [
      `<div class="alert alert-${type} alert-dismissible" role="alert">`,
      `   <div>${message}</div>`,
      '   <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>',
      "</div>",
    ].join("");
    alertPlaceholder.append(wrapper);
    setTimeout(() => {
      alertPlaceholder.innerHTML = "";
    }, 2000);
  }
}

// Navbar Function
function navBar() {
  const token = localStorage.getItem("token");
  const loginBtn = document.getElementById("login-btn");
  const registerBtn = document.getElementById("register-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const navUsername = document.getElementById("nav-username");
  const navPic = document.getElementById("nav-pic");
  const addPostBtn = document.getElementById("add-post");

  if (token) {
    const user = JSON.parse(localStorage.getItem("user"));
    if (loginBtn) loginBtn.classList.add("d-none");
    if (registerBtn) registerBtn.classList.add("d-none");
    if (logoutBtn) logoutBtn.classList.remove("d-none");
    if (navUsername) {
      navUsername.innerHTML = user.username;
      navUsername.classList.remove("d-none");
    }
    if (navPic) {
      navPic.src = user.profile_image;
      navPic.classList.remove("d-none");
    }
    if (addPostBtn) addPostBtn.classList.remove("d-none");
  } else {
    if (loginBtn) loginBtn.classList.remove("d-none");
    if (registerBtn) registerBtn.classList.remove("d-none");
    if (logoutBtn) logoutBtn.classList.add("d-none");
    if (navUsername) navUsername.classList.add("d-none");
    if (navPic) navPic.classList.add("d-none");
    if (addPostBtn) addPostBtn.classList.add("d-none");
  }
}

// Login Function with Simple Timeout Protection and Input Sanitization
const login = async () => {
  // Check rate limiting
  if (!rateLimiter.isAllowed("login", 5, 15 * 60 * 1000)) {
    // 5 attempts per 15 minutes
    const waitTime = Math.ceil(
      rateLimiter.getWaitTime("login", 15 * 60 * 1000) / 1000 / 60
    );
    setAlert(
      `Too many login attempts. Please wait ${waitTime} minutes before trying again.`,
      "danger"
    );
    return;
  }
  const userInput = document.getElementById("user-input");
  const passwordInput = document.getElementById("password-input");
  const messageContainer = document.getElementById("message-container");

  // Sanitize inputs
  const username = sanitizeInput(userInput.value);
  const password = passwordInput.value; // Don't sanitize passwords

  // Basic validation
  if (!username || !password) {
    setAlert("Please enter both username and password", "warning");
    return;
  }

  // Validate username format
  if (!validateUsername(username)) {
    setAlert(
      "Username must be 3-20 characters and contain only letters, numbers, and underscores",
      "warning"
    );
    return;
  }

  if (messageContainer) {
    messageContainer.innerHTML = `<div class="alert alert-info">Attempting to log in...</div>`;
  }

  try {
    // Use the simple timeout function instead of direct axios call
    const response = await makeRequestWithTimeout(
      "https://tarmeezacademy.com/api/v1/login",
      {
        username: username,
        password: password,
      },
      15 // Wait maximum 15 seconds for login
    );

    const user = response.data.user;
    const token = response.data.token;

    // SECURITY: Validate token before storing
    if (!isValidToken(token)) {
      throw new Error("Received invalid token from server");
    }

    // Store token with 15-minute expiration
    storeTokenWithExpiration(token, 15);
    localStorage.setItem("user", JSON.stringify(user));

    if (messageContainer) {
      messageContainer.innerHTML = `<div class="alert alert-success"><strong>Success!</strong> Logged in </div>`;
    }

    setAlert("Login successful", "success");
    navBar();

    // Start inactivity monitoring after successful login
    startInactivityMonitoring();

    if (typeof displayCommentBar === "function") {
      displayCommentBar();
    }
    if (typeof refreshUserPosts === "function") {
      refreshUserPosts();
    }

    closeModal("loginModal");
  } catch (error) {
    console.error("Login Error:", error);

    // The makeRequestWithTimeout function already shows user-friendly alerts
    // So we only need to handle the UI updates here
    if (messageContainer) {
      let errorMessage = "Please check your credentials";

      // Show specific error messages based on error type
      if (error.message === "Request took too long. Please try again.") {
        errorMessage =
          "Login request timed out. Please check your internet connection.";
      } else if (error.response?.status === 401) {
        errorMessage = "Invalid username or password";
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      messageContainer.innerHTML = `<div class="alert alert-danger"><strong>Login Failed:</strong> ${errorMessage}</div>`;
    }

    navBar();
    closeModal("loginModal");
  }

  // Clear input fields
  userInput.value = "";
  passwordInput.value = "";
};

// Register Function with Simple Timeout Protection and Input Sanitization
const register = async () => {
  const usernameInput = document.getElementById("username-reg");
  const passwordInput = document.getElementById("password-reg");
  const nameInput = document.getElementById("user-reg");
  const emailInput = document.getElementById("email-reg");
  const imageInput = document.getElementById("imageReg");

  // Sanitize inputs
  const username = sanitizeInput(usernameInput.value);
  const password = passwordInput.value; // Don't sanitize passwords
  const name = sanitizeInput(nameInput.value);
  const email = sanitizeInput(emailInput.value);
  const image = imageInput.files[0];

  // Basic validation
  if (!username || !password || !name || !email) {
    setAlert("Please fill in all required fields", "warning");
    return;
  }

  // Validate username format
  if (!validateUsername(username)) {
    setAlert(
      "Username must be 3-20 characters and contain only letters, numbers, and underscores",
      "warning"
    );
    return;
  }

  // Validate email format
  if (!validateEmail(email)) {
    setAlert("Please enter a valid email address", "warning");
    return;
  }

  if (password.length < 6) {
    setAlert("Password must be at least 6 characters long", "warning");
    return;
  }

  if (name.length < 2) {
    setAlert("Name must be at least 2 characters long", "warning");
    return;
  }

  showLoader(); // Show loader while registering

  try {
    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    formData.append("name", name);
    formData.append("email", email);
    
    if (image) {
      const validation = await validateFile(image);
      if (!validation.valid) {
        setAlert(validation.error, "danger");
        hideLoader();
        return;
      }

      // Sanitize filename
      const sanitizedFile = new File([image], sanitizeFileName(image.name), {
        type: image.type,
      });

      formData.append("image", sanitizedFile);
    }

    // Use axios with timeout protection for FormData uploads
    const response = await axios.post(
      "https://tarmeezacademy.com/api/v1/register",
      formData,
      {
        timeout: 20 * 1000, // 20 seconds for file upload
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    const token = response.data.token;
    const user = response.data.user;

    // SECURITY: Validate token before storing
    if (!isValidToken(token)) {
      throw new Error("Received invalid token from server");
    }

    // Store token with 15-minute expiration
    storeTokenWithExpiration(token, 15);
    localStorage.setItem("user", JSON.stringify(user));

    closeModal("registerModal");
    setAlert("Registration successful", "success");
    navBar();

    // Start inactivity monitoring after successful registration
    startInactivityMonitoring();

    // Clear form fields after successful registration
    usernameInput.value = "";
    passwordInput.value = "";
    nameInput.value = "";
    emailInput.value = "";
    imageInput.value = "";
  } catch (error) {
    console.error("Registration Error:", error);

    let errorMessage = "Registration failed. Please try again.";

    // Handle specific error types with user-friendly messages
    if (error.code === "ECONNABORTED") {
      errorMessage =
        "Registration request timed out. Please check your internet connection and try again.";
      setAlert(errorMessage, "danger");
    } else if (error.response?.status === 422) {
      errorMessage =
        "Please check your input data. Username or email might already be taken.";
      setAlert(errorMessage, "warning");
    } else if (error.response?.status === 413) {
      errorMessage = "Image file is too large. Please choose a smaller image.";
      setAlert(errorMessage, "warning");
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
      setAlert(errorMessage, "danger");
    } else if (error.message.includes("Network Error")) {
      errorMessage =
        "Network connection problem. Please check your internet and try again.";
      setAlert(errorMessage, "danger");
    } else {
      setAlert(errorMessage, "danger");
    }

    navBar();
    closeModal("registerModal");
  } finally {
    hideLoader(); // Hide loader after success or error
  }
};

function logout() {
  console.log("Logging out user");

  // Stop inactivity monitoring
  stopInactivityMonitoring();

  // Clear all stored data
  clearAuthData();

  // Update UI
  navBar();

  // Refresh page-specific functions if they exist
  if (typeof displayCommentBar === "function") {
    displayCommentBar();
  }
  if (typeof refreshUserPosts === "function") {
    refreshUserPosts();
  }
}

// Check token validity when page loads
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const tokenType = localStorage.getItem("tokenType");

  if (token) {
    console.log("Found token of type:", tokenType || "unknown");

    // Use appropriate validation based on token type
    if (tokenType === "jwt-with-exp") {
      checkJWTTokenValidity();
    } else {
      checkTokenValidity(); // Frontend expiration
    }
  }

  navBar();

  // Start inactivity monitoring if user is logged in
  const userToken = localStorage.getItem("token");
  if (userToken && !isTokenExpired()) {
    startInactivityMonitoring();
  }
});

// Check token validity every 5 minutes
setInterval(() => {
  const storedToken = localStorage.getItem("token");
  const tokenType = localStorage.getItem("tokenType");

  if (storedToken) {
    if (tokenType === "jwt-with-exp") {
      checkJWTTokenValidity();
    } else {
      checkTokenValidity();
    }
  }
}, 5 * 60 * 1000);

// ============ SECURITY: Frontend Token Management ============
// Detect token type
const detectTokenType = (token) => {
  if (!token) return "none";

  if (token.split(".").length === 3) {
    // Check if JWT has expiration
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload.exp ? "jwt-with-exp" : "jwt-no-exp";
    } catch (error) {
      return "jwt-invalid";
    }
  }

  return "simple";
};

// Store token with frontend expiration timestamp 15 minutes
const storeTokenWithExpiration = (token, minutes = 15) => {
  const tokenType = detectTokenType(token);
  console.log(`Storing ${tokenType} token with ${minutes} minute expiration`);

  const expirationTime = Date.now() + minutes * 60 * 1000;
  localStorage.setItem("token", token);
  localStorage.setItem("tokenExpiration", expirationTime.toString());
  localStorage.setItem("tokenType", tokenType);
};

// Check if token is expired (frontend expiration)
const isTokenExpired = () => {
  const token = localStorage.getItem("token");
  const expiration = localStorage.getItem("tokenExpiration");
  const tokenType = localStorage.getItem("tokenType");

  if (!token) return true; // No token = expired

  // For JWT with built-in expiration, check that first
  if (tokenType === "jwt-with-exp") {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const currentTime = Date.now() / 1000;
      if (payload.exp && payload.exp < currentTime) {
        console.log("JWT token expired based on exp field");
        return true;
      }
    } catch (error) {
      console.log("Error checking JWT expiration, using frontend expiration");
    }
  }

  // Check frontend expiration
  if (!expiration) {
    // Old token without expiration - set 24h expiration and continue
    console.log("Token found without expiration, setting 24h expiration");
    storeTokenWithExpiration(token, 24);
    return false;
  }

  const isExpired = Date.now() > parseInt(expiration);
  if (isExpired) {
    console.log("Token expired based on frontend timestamp");
  }
  return isExpired;
};

// Validate token format
const isValidToken = (token) => {
  if (!token || typeof token !== "string") return false;
  if (token.length < 10) return false; // Too short to be valid

  const tokenType = detectTokenType(token);

  if (tokenType === "jwt-invalid") return false;
  if (tokenType === "simple" && !token.includes("|")) {
    // For simple tokens, check if it looks valid (adjust based on your API)
    return token.length > 20; // Minimum length for security
  }

  return true;
};

// Check token validity and clean up if needed
const checkTokenValidity = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    console.log("No token found");
    return;
  }

  if (!isValidToken(token)) {
    console.log("Invalid token format, removing");
    clearAuthData();
    setAlert("Invalid session data. Please log in again.", "warning");
    return;
  }

  if (isTokenExpired()) {
    console.log("Token expired, logging out user");
    clearAuthData();
    setAlert("Your session has expired. Please log in again.", "warning");
    return;
  }

  console.log("Token is valid and not expired");
};

// Check JWT token validity (for tokens with built-in expiration)
const checkJWTTokenValidity = () => {
  const token = localStorage.getItem("token");
  
  if (!token) {
    console.log("No token found");
    return;
  }

  if (!isValidToken(token)) {
    console.log("Invalid token format, removing");
    clearAuthData();
    setAlert("Invalid session data. Please log in again.", "warning");
    return;
  }

  // For JWT tokens, check built-in expiration
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const currentTime = Date.now() / 1000;
    if (payload.exp && payload.exp < currentTime) {
      console.log("JWT token expired, logging out user");
      clearAuthData();
      setAlert("Your session has expired. Please log in again.", "warning");
      return;
    }
  } catch (error) {
    console.log("Error checking JWT expiration, falling back to frontend expiration");
    // Fall back to frontend expiration check
    if (isTokenExpired()) {
      console.log("Token expired, logging out user");
      clearAuthData();
      setAlert("Your session has expired. Please log in again.", "warning");
      return;
    }
  }

  console.log("JWT token is valid and not expired");
};

// Clear all authentication data
const clearAuthData = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("tokenExpiration");
  localStorage.removeItem("tokenType");
  console.log("Authentication data cleared");
};
// ============ END Frontend Token Management ============
// ============ SECURITY: Simple Request Timeout Protection ============

// Step 1: Simple function to make requests with timeout
const makeRequestWithTimeout = async (url, data, timeoutSeconds = 10) => {
  try {
    const response = await axios.post(url, data, {
      timeout: timeoutSeconds * 1000, // Convert seconds to milliseconds
    });
    return response;
  } catch (error) {
    // Handle timeout errors specifically
    if (error.code === "ECONNABORTED") {
      setAlert("Request took too long. Please try again.", "danger");
    } else {
      setAlert("Something went wrong. Please try again.", "danger");
    }
    throw error;
  }
};

// Step 2: Simple function to check if user is logged in
const checkTokenBeforeRequest = () => {
  const token = localStorage.getItem("token");
  if (!token) {
    setAlert("Please log in first.", "warning");
    return false;
  }

  // Check if token is expired (if you have token expiration)
  if (typeof isTokenExpired === "function" && isTokenExpired()) {
    setAlert("Your session has expired. Please log in again.", "warning");
    clearAuthData();
    navBar();
    return false;
  }

  return true;
};

// Step 3: Simple function to make authenticated requests
const makeAuthenticatedRequest = async (url, data, timeoutSeconds = 15) => {
  // First check if user is logged in
  if (!checkTokenBeforeRequest()) {
    throw new Error("Not authenticated");
  }

  const token = localStorage.getItem("token");

  try {
    const response = await axios.post(url, data, {
      timeout: timeoutSeconds * 1000,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response;
  } catch (error) {
    // Handle timeout
    if (error.code === "ECONNABORTED") {
      setAlert("Request timed out. Please check your connection.", "danger");
    }
    // Handle authentication errors
    else if (error.response?.status === 401) {
      setAlert("Your session has expired. Please log in again.", "warning");
      clearAuthData();
      navBar();
    }
    // Handle other errors
    else {
      setAlert("Request failed. Please try again.", "danger");
    }
    throw error;
  }
};

// ============ SECURITY: Auto Logout on Inactivity ============
let inactivityTimer;
const INACTIVITY_TIME = 30 * 60 * 1000; // 30 minutes in milliseconds

const resetInactivityTimer = () => {
  // Clear existing timer
  clearTimeout(inactivityTimer);

  // Only set timer if user is logged in
  const token = localStorage.getItem("token");
  if (!token || isTokenExpired()) return;

  // Set new timer
  inactivityTimer = setTimeout(() => {
    console.log("User inactive for 30 minutes, logging out");
    setAlert("You have been logged out due to inactivity.", "info");
    logout();
  }, INACTIVITY_TIME);
};

const startInactivityMonitoring = () => {
  // Reset timer on user activity
  const events = [
    "mousedown",
    "mousemove",
    "keypress",
    "scroll",
    "touchstart",
    "click",
  ];

  events.forEach((event) => {
    document.addEventListener(event, resetInactivityTimer, true);
  });

  // Start the timer
  resetInactivityTimer();
};

const stopInactivityMonitoring = () => {
  clearTimeout(inactivityTimer);
};
// ============ END Auto Logout ============

// ============ SECURITY: Input Sanitization ============
const sanitizeInput = (input) => {
  if (typeof input !== "string") return input;

  // Remove potentially dangerous characters
  return input
    .replace(/[<>]/g, "") // Remove < and >
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, "") // Remove event handlers like onclick=
    .trim(); // Remove whitespace
};

const sanitizeHTML = (html) => {
  if (typeof html !== "string") return html;

  // Create a temporary div to parse HTML
  const temp = document.createElement("div");
  temp.textContent = html; // This automatically escapes HTML
  return temp.innerHTML;
};

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateUsername = (username) => {
  // Allow only letters, numbers, and underscores, 3-20 characters
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  return usernameRegex.test(username);
};

const validatePostTitle = (title) => {
  // Allow letters, numbers, spaces, and basic punctuation, 3-100 characters
  const titleRegex = /^[a-zA-Z0-9\s\.,!?\-_]{3,100}$/;
  return titleRegex.test(title);
};

const validatePostContent = (content) => {
  // Allow letters, numbers, spaces, and basic punctuation, 10-1000 characters
  const contentRegex = /^[a-zA-Z0-9\s\.,!?\-_\n\r]{10,1000}$/;
  return contentRegex.test(content);
};
// ============ END Input Sanitization ============

// ### 6. Add Rate Limiting Protection

// **What it does**: Prevents spam and brute force attacks
// **Difficulty**: Medium (20 minutes)
// **Files to modify**: `main.js`

// #### Step 1: Create Rate Limiting System

// Add to `main.js`:

// ============ SECURITY: Rate Limiting ============

const rateLimiter = {
  attempts: {},

  // Check if action is allowed
  isAllowed: function (action, maxAttempts = 5, timeWindow = 15 * 60 * 1000) {
    // 15 minutes
    const now = Date.now();
    const key = action;

    if (!this.attempts[key]) {
      this.attempts[key] = [];
    }

    // Remove old attempts outside time window
    this.attempts[key] = this.attempts[key].filter(
      (time) => now - time < timeWindow
    );

    // Check if under limit
    if (this.attempts[key].length >= maxAttempts) {
      return false;
    }

    // Record this attempt
    this.attempts[key].push(now);
    return true;
  },

  // Get remaining time until next attempt allowed
  getWaitTime: function (action, timeWindow = 15 * 60 * 1000) {
    const key = action;
    if (!this.attempts[key] || this.attempts[key].length === 0) {
      return 0;
    }

    const oldestAttempt = Math.min(...this.attempts[key]);
    const waitTime = timeWindow - (Date.now() - oldestAttempt);
    return Math.max(0, waitTime);
  },
};

// ============ SECURITY: Server Token Validation ============
const validateTokenWithServer = async () => {
  const token = localStorage.getItem("token");
  if (!token) return false;

  try {
    // Try to make a simple API call to validate token
    const response = await axios.get(
      "https://tarmeezacademy.com/api/v1/posts?limit=1",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 5000,
      }
    );

    console.log("Token validated with server");
    return true;
  } catch (error) {
    if (error.response?.status === 401) {
      console.log("Token rejected by server");
      clearAuthData();
      setAlert("Your session has expired. Please log in again.", "warning");
      navBar();
      return false;
    }

    // Network error - assume token is still valid
    console.log("Could not validate token with server (network error)");
    return true;
  }
};

// Validate token with server every 10 minutes
setInterval(async () => {
  const token = localStorage.getItem("token");
  if (token && !isTokenExpired()) {
    await validateTokenWithServer();
  }
}, 10 * 60 * 1000);
// ============ END Server Token Validation ============
// ============ SECURITY: Secure File Upload ============
const validateFile = async (file, options = {}) => {
  const defaults = {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
  };

  const config = { ...defaults, ...options };

  if (!file) {
    return { valid: false, error: "No file selected" };
  }

  // Check file size
  if (file.size > config.maxSize) {
    const maxSizeMB = config.maxSize / (1024 * 1024);
    return {
      valid: false,
      error: `File size must be less than ${maxSizeMB}MB`,
    };
  }

  // Check file type
  if (!config.allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: "File type not allowed. Please use JPG, PNG, GIF, or WebP images.",
    };
  }

  // Check file extension
  const fileName = file.name.toLowerCase();
  const hasValidExtension = config.allowedExtensions.some((ext) =>
    fileName.endsWith(ext)
  );
  if (!hasValidExtension) {
    return { valid: false, error: "File extension not allowed." };
  }

  // Additional security: Check if file is actually an image
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ valid: true });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ valid: false, error: "File is not a valid image." });
    };

    img.src = url;
  });
};

const sanitizeFileName = (fileName) => {
  // Remove dangerous characters from filename
  return fileName
    .replace(/[^a-zA-Z0-9.-]/g, "_") // Replace special chars with underscore
    .replace(/\.+/g, ".") // Replace multiple dots with single dot
    .substring(0, 100); // Limit length
};
// ============ END Secure File Upload ============

// Missing function for login modal
const openLoginModal = () => {
  // This function is called by the login button but the modal opens via Bootstrap data attributes
  // So we don't need to do anything here, just prevent the error
};
