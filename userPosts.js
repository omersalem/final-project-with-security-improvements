let currentPage = 0;
const baseUrl = "https://tarmeezacademy.com/api/v1";
const cards = document.querySelector("#posts");

const displayUserPosts = async (targetUserId = null) => {
  // Get target user ID from URL parameter or use logged-in user
  const urlParams = new URLSearchParams(window.location.search);
  const userIdFromUrl = urlParams.get('id');
  
  let userId;
  if (targetUserId) {
    userId = targetUserId;
  } else if (userIdFromUrl) {
    userId = userIdFromUrl;
  } else {
    // Fallback to logged-in user
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
      setAlert("Please log in to view your posts.", "warning");
      showEmptyState();
      return;
    }
    userId = user.id;
  }

  // Only increment currentPage if we're loading more posts (not initial load)
  if (currentPage === 0) {
    currentPage = 1;
  } else {
    currentPage = currentPage + 1;
  }

  console.log(`Fetching posts for user ${userId}, page ${currentPage}`);

  let response = await fetchUserPosts(userId, currentPage);
  if (!response) {
    console.log("No valid response received");
    if (currentPage === 1) {
      showEmptyState();
    }
    return;
  }

  let posts = response.data || [];
  let lastPage = response.meta ? response.meta.last_page : 1;

  if (response.meta && currentPage > lastPage) {
    console.log("Reached last page");
    return;
  }

  // If no posts found, show empty state
  if (!posts || posts.length === 0) {
    if (currentPage === 1) {
      console.log("No posts found for user", userId);
      showEmptyState();
    }
    return;
  }

  console.log("Rendering", posts.length, "posts for user", userId);

  for (let post of posts) {
    const profileImage =
      post.author.profile_image && typeof post.author.profile_image === "string"
        ? post.author.profile_image
        : "./profile-pics/1.jpg";
    const postElement = document.createElement("div");
    postElement.className = "post-card fade-in-up";
    const tags = await fetchTags(post.id);

    postElement.dataset.id = post.id;
    const postId = postElement.dataset.id;
    const user = JSON.parse(localStorage.getItem("user"));
    let editButton = "";
    let deleteButton = "";

    if (user && user.id === post.author.id) {
      editButton = `<button type="button" id="editPost" class="btn btn-outline-success" onclick="editPost('${encodeURIComponent(
        JSON.stringify(post)
      )}')">edit</button>`;
      deleteButton = `<button type="button" id="deletePost" class="btn btn-outline-danger me-2" onclick="deletePost(${postId})">delete</button>`;
    }

    postElement.innerHTML = `
<div class="card col-9 mx-auto shadow-lg-hover mt-5 mb-5 w-100 shadow">
          <div
            class="card-header bg-white py-3 d-flex justify-content-between position-relative  align-items-center"
          >
            <div class="d-flex align-items-center ">
              <img
                src="${profileImage}"
                class="rounded-circle avatar me-2 avatar-img"
                alt="User Avatar"
                style="width: 40px; height: 40px"
              />
              <span class="fw-bold username">@${post.author.username}</span>
              
              
            </div>
            <div id="edit-container" class="d-flex justify-content-end  w-100 ">
              ${deleteButton}
              ${editButton}
              </div>
           
          </div>

          <div class="card-body  d-flex flex-column align-content-center" onclick="showComments(${postId})">
            <img
              src="${post.image}"
              class="card-img-top img-fluid  content-img"
              alt="A large, sprawling tree with green leaves."
            />
            <p class="card-text time">
              <small class="text-muted">${post.created_at}</small>
            </p>
            <h5 class="card-title">${post.title}</h5>
            <p class="card-text">
              ${post.body}
            </p>
          </div>
          <div class="card-footer bg-white d-flex justify-content-between text-muted">
            <a href="#" class="text-decoration-none text-muted">
              <i class="bi bi-chat-left-text"></i> (${post.comments_count}) Comments
            </a>
            <div class="tags"></div>
          </div>
  </div>
`;
    const cardEl = postElement.querySelector('.card');
    cardEl?.addEventListener('mousemove', (e) => {
      const rect = cardEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      postElement.style.setProperty('--x', x + 'px');
      postElement.style.setProperty('--y', y + 'px');
    });

    const tagsContainer = postElement.querySelector(".tags");
    for (const tag of tags) {
      const tagElement = document.createElement("span");
      tagElement.className =
        "bg-success rounded-pill shadow-sm fs-5 p-2 text-danger";
      tagElement.textContent = tag.name;
      tagsContainer.appendChild(tagElement);
    }
    cards.appendChild(postElement);
  }
};
const fetchUserPosts = async (userId, currentPage = 1) => {
  try {
    // Fetch posts for a specific user
    const response = await axios.get(
      `${baseUrl}/users/${userId}/posts?limit=10&page=${currentPage}`
    );

    // The data from the API is usually in `response.data`
    const userPosts = response.data;

    console.log(
      "User posts fetched successfully! Found",
      userPosts.data ? userPosts.data.length : 0,
      "posts"
    );
    return userPosts;
  } catch (error) {
    // If an error occurs, the catch block will run
    console.error("Error fetching user posts:", error);

    // If no posts found for user (404), show empty state instead of error
    if (error.response && error.response.status === 404) {
      console.log("No posts found for user ID:", userId);
      return { data: [], meta: { last_page: 1 } };
    }

    setAlert("Error fetching user posts, please try again later.", "danger");
    return { data: [], meta: { last_page: 1 } };
  }
};
const fetchTags = async (id) => {
  try {
    const response = await axios.get(`${baseUrl}/posts/${id}`);
    const tags = response.data.data.tags;
    console.log(tags);
    return tags;
  } catch (error) {
    console.error("Error fetching tags:", error);
    return [];
  }
};
// ============ Profile Summary ============

const fetchUserDetails = async (userId) => {
  try {
    const res = await axios.get(`${baseUrl}/users/${userId}`);
    return res.data && res.data.data ? res.data.data : null;
  } catch (error) {
    console.error("Error fetching user details:", error);
    return null;
  }
};

const fetchUserPostsTotal = async (userId) => {
  try {
    // Fetch just meta info (limit=1 keeps payload small)
    const resp = await axios.get(
      `${baseUrl}/users/${userId}/posts?limit=1&page=1`
    );
    const meta = resp.data && resp.data.meta ? resp.data.meta : null;
    console.log("Posts meta for user", userId, ":", meta);
    
    // Prefer meta.total if provided, else fallback to data length
    const total = (meta && (meta.total || meta.Total)) ?? 0;
    console.log("Total posts for user", userId, ":", total);
    return total;
  } catch (error) {
    console.error("Error fetching user posts total:", error);
    // If 404, user has no posts
    if (error.response && error.response.status === 404) {
      return 0;
    }
    return 0;
  }
};

const renderUserSummary = async (targetUserId = null) => {
  const container = document.getElementById("user-summary");
  if (!container) return;

  // Get target user ID from URL parameter or use logged-in user
  const urlParams = new URLSearchParams(window.location.search);
  const userIdFromUrl = urlParams.get('id');
  
  let userId;
  let isOwnProfile = false;
  
  if (targetUserId) {
    userId = targetUserId;
  } else if (userIdFromUrl) {
    userId = userIdFromUrl;
  } else {
    // Fallback to logged-in user
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
      container.innerHTML = `
        <div class="user-summary-card d-flex align-items-center justify-content-center text-muted" style="min-height:72px;">
          Please log in to view your profile overview.
        </div>
      `;
      return;
    }
    userId = user.id;
    isOwnProfile = true;
  }

  // Check if viewing own profile
  const loggedInUser = JSON.parse(localStorage.getItem("user"));
  if (loggedInUser && loggedInUser.id == userId) {
    isOwnProfile = true;
  }

  const [details, postsTotal] = await Promise.all([
    fetchUserDetails(userId),
    fetchUserPostsTotal(userId),
  ]);

  if (!details) {
    container.innerHTML = `
      <div class="user-summary-card d-flex align-items-center justify-content-center text-muted" style="min-height:72px;">
        User not found.
      </div>
    `;
    return;
  }

  const profileImage =
    details.profile_image && typeof details.profile_image === "string"
      ? details.profile_image
      : "./profile-pics/1.jpg";

  const displayName = details.name || details.username;
  const username = details.username;

  const postsCount =
    (details && (details.posts_count ?? details.postsCount)) ?? postsTotal ?? 0;

  const commentsCount =
    (details && (details.comments_count ?? details.commentsCount)) ?? 0;

  // Add indicator if viewing someone else's profile
  const profileIndicator = isOwnProfile ?
    '' :
    `<div class="text-center mb-2">
      <small class="text-muted">Viewing ${displayName}'s Profile</small>
    </div>`;

  container.innerHTML = `
    ${profileIndicator}
    <div class="user-summary-card">
      <div class="summary-left d-flex align-items-center gap-3">
        <img src="${profileImage}" alt="avatar" class="avatar-xl rounded-circle" />
        <div class="d-flex flex-column">
          <span class="fw-semibold fs-5">${displayName}</span>
          <span class="text-muted">@${username}</span>
        </div>
      </div>
      <div class="summary-right d-flex align-items-center gap-4">
        <div class="text-center">
          <div class="kpi-circle">${postsCount}</div>
          <div class="kpi-label">Posts</div>
        </div>
        <div class="text-center">
          <div class="kpi-circle">${commentsCount}</div>
          <div class="kpi-label">Comments</div>
        </div>
      </div>
    </div>
  `;
};
// ============ Profile Summary END ============

// Show Comments Function
let showComments = (id) => {
  // Redirect to the details page with the correct ID
  window.location.href = `details.html?id=${id}`;
};

// Edit Post Function
let editPost = (postObject) => {
  let post = JSON.parse(decodeURIComponent(postObject));
  const modal = new bootstrap.Modal(document.getElementById("updatePostModal"));

  document.getElementById("updatepostTitle").value = post.title;
  document.getElementById("updatepostContent").value = post.body;
  document.getElementById("updatePostModalLabel").textContent = "Edit Post";
  const postId = post.id;
  const updateButton = document.querySelector(".update-btn");

  updateButton.id = postId;
  modal.show();
};

// Delete Post Function with Authentication Check
let deletePost = async (postId) => {
  // Check authentication before proceeding
  if (!checkTokenBeforeRequest()) {
    return; // Stop if not logged in
  }

  // Show confirmation dialog
  const confirmDelete = confirm(
    "Are you sure you want to delete this post? This action cannot be undone."
  );

  if (!confirmDelete) {
    return; // User cancelled the deletion
  }

  showLoader(); // Show loader during deletion

  try {
    const token = localStorage.getItem("token");
    
    const response = await axios.delete(
      `${baseUrl}/posts/${postId}`,
      {
        timeout: 10 * 1000, // 10 seconds timeout
        headers: {
          Authorization: `Bearer ${token}`,
        }
      }
    );
    
    setAlert("Post deleted successfully", "success");
    renderUserSummary();
    cards.innerHTML = "";
    currentPage = 0;
    displayUserPosts();
    
  } catch (error) {
    console.error("Error deleting post:", error);
    
    let errorMessage = "Error deleting post. Please try again later.";
    
    // Handle specific error types
    if (error.code === 'ECONNABORTED') {
      errorMessage = "Delete request timed out. Please check your internet connection and try again.";
    } else if (error.response?.status === 401) {
      errorMessage = "Your session has expired. Please log in again.";
      clearAuthData();
      navBar();
    } else if (error.response?.status === 403) {
      errorMessage = "You don't have permission to delete this post.";
    } else if (error.response?.status === 404) {
      errorMessage = "Post not found. It may have already been deleted.";
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    }
    
    setAlert(errorMessage, "danger");
    
  } finally {
    hideLoader(); // Hide loader after success or error
  }
};

// createPost Function with Input Sanitization and Authentication Check
const createPost = async () => {
  // Check authentication before proceeding
  if (!checkTokenBeforeRequest()) {
    return; // Stop if not logged in
  }

  const titleInput = document.getElementById("postTitle");
  const bodyInput = document.getElementById("postContent");
  const imageInput = document.getElementById("postImage");

  // Sanitize inputs
  const title = sanitizeInput(titleInput.value.trim());
  const body = sanitizeInput(bodyInput.value.trim());
  const image = imageInput.files[0];

  // Basic validation
  if (!title || !body) {
    setAlert("Please fill in both title and content", "warning");
    return;
  }

  // Validate title format
  if (!validatePostTitle(title)) {
    setAlert("Title must be 3-100 characters and contain only letters, numbers, spaces, and basic punctuation", "warning");
    return;
  }

  // Validate content format
  if (!validatePostContent(body)) {
    setAlert("Content must be 10-1000 characters and contain only letters, numbers, spaces, and basic punctuation", "warning");
    return;
  }

  showLoader(); // Show loader after validation passes

  try {
    // Prepare form data
    const formData = new FormData();
    formData.append("title", title);
    formData.append("body", body);
    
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

    const token = localStorage.getItem("token");
    
    // Use axios with timeout protection for file uploads
    const response = await axios.post(
      "https://tarmeezacademy.com/api/v1/posts",
      formData,
      {
        timeout: 30 * 1000, // 30 seconds for file upload
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      }
    );

    setAlert("Post created successfully", "success");
    
    // Clear form fields
    titleInput.value = "";
    bodyInput.value = "";
    imageInput.value = "";
    closeModal("createPostModal");
    
    // Refresh posts and summary
    renderUserSummary();
    cards.innerHTML = "";
    currentPage = 0;
    displayUserPosts();
    
  } catch (error) {
    console.error("Error during post creation:", error);
    
    let errorMessage = "Failed to create post. Please try again.";
    
    // Handle specific error types
    if (error.code === 'ECONNABORTED') {
      errorMessage = "Post creation timed out. Please check your internet connection and try again.";
    } else if (error.response?.status === 413) {
      errorMessage = "Image too large. Please upload a smaller image.";
    } else if (error.response?.status === 401) {
      errorMessage = "Your session has expired. Please log in again.";
      clearAuthData();
      navBar();
    } else if (error.response?.status === 422) {
      errorMessage = "Please check your input data and try again.";
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message.includes("Network Error")) {
      errorMessage = "Network connection problem. Please check your internet and try again.";
    }
    
    setAlert(errorMessage, "danger");
    closeModal("createPostModal");
    
  } finally {
    hideLoader(); // Hide loader after success or error
  }
};

// updatePost Function with Input Sanitization and Authentication Check
const updatePost = async () => {
  // Check authentication before proceeding
  if (!checkTokenBeforeRequest()) {
    return; // Stop if not logged in
  }

  const titleInput = document.getElementById("updatepostTitle");
  const bodyInput = document.getElementById("updatepostContent");
  const imageInput = document.getElementById("updatepostImage");

  // Sanitize inputs
  const title = sanitizeInput(titleInput.value.trim());
  const body = sanitizeInput(bodyInput.value.trim());
  const image = imageInput.files[0];

  // Basic validation
  if (!title || !body) {
    setAlert("Please fill in both title and content", "warning");
    return;
  }

  // Validate title format
  if (!validatePostTitle(title)) {
    setAlert("Title must be 3-100 characters and contain only letters, numbers, spaces, and basic punctuation", "warning");
    return;
  }

  // Validate content format
  if (!validatePostContent(body)) {
    setAlert("Content must be 10-1000 characters and contain only letters, numbers, spaces, and basic punctuation", "warning");
    return;
  }

  showLoader(); // Show loader after validation passes

  try {
    // Prepare form data
    const formData = new FormData();
    formData.append("title", title);
    formData.append("body", body);
    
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
    formData.append("_method", "PUT"); // Laravel method spoofing

    const updateButton = document.querySelector(".update-btn");
    const token = localStorage.getItem("token");
    
    const response = await axios.post(
      `https://tarmeezacademy.com/api/v1/posts/${updateButton.id}`,
      formData,
      {
        timeout: 30 * 1000, // 30 seconds for file upload
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      }
    );
    
    setAlert("Post updated successfully", "success");
    
    // Clear form fields
    titleInput.value = "";
    bodyInput.value = "";
    imageInput.value = "";
    closeModal("updatePostModal");
    
    // Refresh posts and summary
    renderUserSummary();
    cards.innerHTML = "";
    currentPage = 0;
    displayUserPosts();
    
  } catch (error) {
    console.error("Error during post update:", error);
    
    let errorMessage = "Failed to update post. Please try again.";
    
    // Handle specific error types
    if (error.code === 'ECONNABORTED') {
      errorMessage = "Update request timed out. Please check your internet connection and try again.";
    } else if (error.response?.status === 413) {
      errorMessage = "Image too large. Please upload a smaller image.";
    } else if (error.response?.status === 401) {
      errorMessage = "Your session has expired. Please log in again.";
      clearAuthData();
      navBar();
    } else if (error.response?.status === 403) {
      errorMessage = "You don't have permission to update this post.";
    } else if (error.response?.status === 404) {
      errorMessage = "Post not found. It may have been deleted.";
    } else if (error.response?.status === 422) {
      errorMessage = "Please check your input data and try again.";
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message.includes("Network Error")) {
      errorMessage = "Network connection problem. Please check your internet and try again.";
    }
    
    setAlert(errorMessage, "danger");
    closeModal("updatePostModal");
    
  } finally {
    hideLoader(); // Hide loader after success or error
  }
};

// Function to show empty state message
const showEmptyState = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const userIdFromUrl = urlParams.get('id');
  const loggedInUser = JSON.parse(localStorage.getItem("user"));
  
  if (userIdFromUrl && loggedInUser && loggedInUser.id != userIdFromUrl) {
    // Viewing someone else's profile with no posts
    cards.innerHTML = `
      <div class="text-center mt-5">
        <h3>No Posts Yet</h3>
        <p class="text-muted">This user hasn't created any posts yet.</p>
      </div>
    `;
  } else if (loggedInUser) {
    // Own profile with no posts
    cards.innerHTML = `
      <div class="text-center mt-5">
        <h3>No Posts Yet</h3>
        <p class="text-muted">You haven't created any posts yet. Click the + button to create your first post!</p>
      </div>
    `;
  } else {
    // Not logged in
    cards.innerHTML = `
      <div class="text-center mt-5">
        <h3>Please Log In</h3>
        <p class="text-muted">You need to log in to view posts.</p>
      </div>
    `;
  }
};

// Function to refresh user posts (called after login)
const refreshUserPosts = () => {
  renderUserSummary();
  const user = JSON.parse(localStorage.getItem("user"));
  if (user) {
    cards.innerHTML = ""; // Clear existing content
    currentPage = 0; // Reset page counter
    displayUserPosts();
  } else {
    showEmptyState();
  }
};

// openLoginModal function is already defined in main.js

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  renderUserSummary();
  
  // Check if we have a user ID in URL or logged-in user
  const urlParams = new URLSearchParams(window.location.search);
  const userIdFromUrl = urlParams.get('id');
  const loggedInUser = JSON.parse(localStorage.getItem("user"));
  
  if (userIdFromUrl || loggedInUser) {
    displayUserPosts();
  } else {
    showEmptyState();
  }
});
