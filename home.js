// Variables
const avatar = document.querySelector(".avatar-img");
const main_image = document.querySelector(".content-img");
const username = document.querySelector(".username");
const time = document.querySelector(".time");
const title = document.querySelector(".card-title");
const text = document.querySelector(".card-text");
const comments_count = document.querySelector(".comments-count");
const cards = document.querySelector("#posts");
const loader = document.getElementById("loader");
const updateButton = document.querySelector(".update-btn");
let editButton = document.getElementById("editPost");
let deleteButton = document.getElementById("deletePost");
let users = [];
const baseUrl = "https://tarmeezacademy.com/api/v1";
let currentPage = 1;

// Posts
let posts = [];

window.addEventListener("scroll", () => {
  console.log("scrolling");

  // end of page here is used to check if the user has scrolled to the end of the page
  // and returns true if the user has scrolled to the end of the page

  const endofPage =
    window.scrollY + window.innerHeight + 1 >=
    document.documentElement.scrollHeight;
  if (endofPage) {
    displayPosts();
  }
});

//Fetch Tags

// Fetch Posts

const fetchPosts = async (currentPage = 1) => {
  try {
    // 3. Use await to wait for the response
    // We are requesting data from a placeholder API
    const response = await axios.get(
      `${baseUrl}/posts?limit=5&page=${currentPage}`
    );

    // 4. The data from the API is usually in `response.data`
    // We save the fetched data into our 'posts' variable
    posts = response.data;

    console.log("Data fetched and saved successfully!");
    console.log(posts.data); // Log the fetched posts
    if (posts.data && posts.data.length > 0) {
      console.log("First post image:", posts.data[0].image);
    }
    return posts;
  } catch (error) {
    // 5. If an error occurs, the catch block will run
    console.error("Error fetching data:", error);
    setAlert("Error fetching posts, please try again later.", "danger");
    return []; // Return an empty array on error
  }
};

const displayPosts = async () => {
  // cards.innerHTML = "";
  currentPage = currentPage + 1;
  showLoader(); // Show loader at the beginning
  let response = await fetchPosts(currentPage);
  if (!response.meta) {
    hideLoader(); // Hide loader if no meta information
    return;
  }
  let posts = response.data;
  let lastPage = response.meta.last_page;
  if (currentPage > lastPage) {
    hideLoader(); // Hide loader if no more pages
    return;
  }
  for (let post of posts) {
    const profileImage =
      post.author.profile_image && typeof post.author.profile_image === "string"
        ? post.author.profile_image
        : "./profile-pics/1.jpg";
    const postElement = document.createElement("div");
    postElement.className = "post-card fade-in-up"; // enhanced card wrapper
    const tags = await fetchTags(post.id);

    postElement.dataset.id = post.id;
    const postId = postElement.dataset.id;
    const user = JSON.parse(localStorage.getItem("user"));
    let editButton = "";
    if (user && user.id === post.author.id) {
      editButton = `<button type="button" id="editPost" class="btn btn-outline-success" onclick="editPost('${encodeURIComponent(
        JSON.stringify(post)
      )}')">edit</button>`;
      deleteButton = `<button type="button" id="deletePost" class="btn btn-outline-danger" onclick="deletePost(${postId})">delete</button>`;
    } else {
      editButton = "";
      deleteButton = "";
    }

    postElement.innerHTML = `
<div class="card col-9 mx-auto mt-5 mb-5 w-100 shadow">
          <div
            class="card-header bg-white py-3 d-flex justify-content-between position-relative  align-items-center"
          >
            <div class="d-flex align-items-center ">
              <img
                src="${profileImage}"
                class="rounded-circle avatar me-2 avatar-img"
                alt="User Avatar"
                style="width: 40px; height: 40px; cursor: pointer;"
                onclick="gotouserPosts(${post.author.id})"
                title="View ${post.author.username}'s profile"
              />
              <span class="fw-bold username">@${post.author.username}</span>
              
              
            </div>
            <div id="edit-container" class="d-flex justify-content-end  w-100 ">
              ${deleteButton}
              ${editButton}
              </div>
           
          </div>

          <div class="card-body d-flex flex-column align-content-center" onclick="showComments(${postId})">
            <img
              src="${post.image}"
              class="card-img-top img-fluid  content-img"
              alt="A large, sprawling tree with green leaves."
            />
            <p class="card-text time pt-2">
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
    // dynamic radial glow follows mouse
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
  hideLoader(); // Hide loader after posts are displayed
};

let showComments = (id) => {
  // Redirect to the details page with the correct ID
  window.location.href = `details.html?id=${id}`;
};

document.addEventListener("DOMContentLoaded", () => {
  displayPosts();
});

// createPost Function with Enhanced Security, Input Sanitization and Timeout Protection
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

  // Client-side image size validation
  const MAX_IMAGE_SIZE_MB = 5;
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024; // 5MB

  const image = imageInput.files[0];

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
    } else {
      formData.append("image", ""); // Send empty if no image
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
    
    // Refresh posts
    cards.innerHTML = "";
    currentPage = 0;
    displayPosts();
    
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
    
    // Refresh posts
    cards.innerHTML = "";
    currentPage = 0;
    displayPosts();
    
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
    
    // Refresh posts
    cards.innerHTML = "";
    currentPage = 0;
    displayPosts();
    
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

const gotouserPosts = (userId) => {
  window.location.href = `userPosts.html?id=${userId}`;
};
