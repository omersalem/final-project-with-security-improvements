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
let users = [];
const baseUrl = "https://tarmeezacademy.com/api/v1";
let currentPage = 1;
let postId;
const fetchPost = async (postId) => {
  try {
    // 3. Use await to wait for the response
    // We are requesting data from a placeholder API
    const response = await axios.get(`${baseUrl}/posts/${postId}`);

    // 4. The data from the API is usually in `response.data`
    // We save the fetched data into our 'posts' variable
    posts = response.data;

    return posts;
  } catch (error) {
    // 5. If an error occurs, the catch block will run
    console.error("Error fetching data:", error);
    return []; // Return an empty array on error
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  showPost();
  displayCommentBar();
});

// Posts
let posts = [];

const sendButton = document.getElementById("comment-send");

// sendComment Function

let sendComment = async (event) => {
  // Check authentication before proceeding
  if (!checkTokenBeforeRequest()) {
    return; // Stop if not logged in
  }

  const commentInput = document.getElementById("comment-input");
  const commentText = sanitizeInput(commentInput.value.trim());

  // Basic validation
  if (!commentText) {
    setAlert("Comment cannot be empty.", "warning");
    return;
  }

  // Validate comment length and content
  if (commentText.length < 2) {
    setAlert("Comment must be at least 2 characters long.", "warning");
    return;
  }

  if (commentText.length > 500) {
    setAlert("Comment must be less than 500 characters.", "warning");
    return;
  }

  // Validate comment format (allow letters, numbers, spaces, and basic punctuation)
  const commentRegex = /^[a-zA-Z0-9\s\.,!?\-_\n\r]{2,500}$/;
  if (!commentRegex.test(commentText)) {
    setAlert("Comment contains invalid characters. Please use only letters, numbers, spaces, and basic punctuation.", "warning");
    return;
  }

  const authToken = localStorage.getItem("token");

  try {
    showLoader(); // Show loader while posting comment
    
    const response = await axios.post(
      `${baseUrl}/posts/${postId}/comments`,
      {
        body: commentText,
        postId: postId,
      },
      {
        timeout: 15 * 1000, // 15 seconds timeout
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      }
    );
    
    // Clear input and refresh post
    commentInput.value = "";
    showPost();
    setAlert("Comment posted successfully!", "success");
    
  } catch (error) {
    console.error("Error posting comment:", error);
    
    let errorMessage = "Could not post your comment. Please try again.";
    
    // Handle specific error types
    if (error.code === 'ECONNABORTED') {
      errorMessage = "Comment request timed out. Please check your internet connection and try again.";
    } else if (error.response?.status === 401) {
      errorMessage = "Your session has expired. Please log in again.";
      clearAuthData();
      navBar();
    } else if (error.response?.status === 403) {
      errorMessage = "You don't have permission to comment on this post.";
    } else if (error.response?.status === 404) {
      errorMessage = "Post not found. It may have been deleted.";
    } else if (error.response?.status === 422) {
      errorMessage = "Please check your comment and try again.";
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message.includes("Network Error")) {
      errorMessage = "Network connection problem. Please check your internet and try again.";
    }
    
    setAlert(errorMessage, "danger");
    
  } finally {
    hideLoader(); // Hide loader after success or error
  }
};

const showPost = async () => {
  const urlParams = new URLSearchParams(window.location.search);
  postId = urlParams.get("id");

  if (!postId) {
    document.body.innerHTML = "<h1>Error: Post ID not found.</h1>";
    return;
  }

  try {
    const post = await fetchPost(postId);
    if (post && post.data) {
      const postData = post.data;
      
      // Sanitize post data to prevent XSS
      document.getElementById("post-title").textContent = sanitizeHTML(postData.title);
      document.getElementById("post-body").textContent = sanitizeHTML(postData.body);
      document.getElementById("post-author").textContent = `@${sanitizeHTML(postData.author.username)}`;
      document.getElementById("post-image").src = postData.image;

      const commentsSection = document.getElementById("comments-section");

      if (postData.comments && postData.comments.length > 0) {
        let commentsHtml = "";

        postData.comments.forEach((comment) => {
          const profileImage =
            comment.author.profile_image &&
            typeof comment.author.profile_image === "string"
              ? comment.author.profile_image
              : "./profile-pics/1.jpg";
          
          // Sanitize comment data to prevent XSS
          const sanitizedUsername = sanitizeHTML(comment.author.username);
          const sanitizedCommentBody = sanitizeHTML(comment.body);
          
          commentsHtml += `
            <div class="comment">
              <img
                src="${profileImage}"
                class="rounded-circle avatar me-2 mb-1 avatar-img"
                alt="User Avatar"
                style="width: 40px; height: 40px"
              />
              <strong>@${sanitizedUsername}:</strong>
              <p>${sanitizedCommentBody}</p>
            </div>

          `;
        });
        commentsSection.innerHTML = commentsHtml;
        displayCommentBar();
      } else {
        commentsSection.textContent = "No comments yet.";
      }
    } else {
      document.getElementById("post-title").textContent = "Post not found";
      document.getElementById("post-body").textContent =
        "The requested post could not be loaded. Please try again later.";
    }
  } catch (error) {
    console.error("Error fetching post details:", error);
    document.getElementById("post-title").textContent = "Post not found";
    document.getElementById("post-body").textContent =
      "The requested post could not be loaded. Please try again later.";
  }
};

const displayCommentBar = () => {
  const commentInputSection = document.getElementById("comment-input-section");
  const token = localStorage.getItem("token");
  if (token) {
    commentInputSection.classList.remove("d-none");
  } else {
    commentInputSection.classList.add("d-none");
  }
};

// Fetch Posts

// Logout
// axios post login

// loginForm.addEventListener('submit', async (event) => {
//             // Prevent the default form submission behavior (which reloads the page)
//             event.preventDefault();

//             // Clear any previous messages
//             messageContainer.innerHTML = '';

//             // Get the values from the input fields
//             const username = document.getElementById('floatingUsername').value;
//             const password = document.getElementById('floatingPassword').value;

//             // Show a loading message
//             messageContainer.innerHTML = `<div class="alert alert-info">Attempting to log in...</div>`;

//             try {
//                 // --- AXIOS POST REQUEST ---
//                 // We send a POST request to a sample API endpoint.
//                 // In a real application, you would replace this URL with your own backend API endpoint.
//                 // The second argument to axios.post is the data payload (the object we want to send).
//                 const response = await axios.post('https://reqres.in/api/login', {
//                     email: username, // This sample API expects an 'email' field.
//                     password: password
//                 });

//                 // If the request is successful, the API will send back a response.
//                 // This sample API sends back a token.
//                 console.log('Success:', response.data);

//                 // Display a success message to the user
//                 messageContainer.innerHTML = `<div class="alert alert-success"><strong>Success!</strong> Logged in with token: ${response.data.token}</div>`;

//             } catch (error) {
//                 // If the request fails, the .catch() block will execute.
//                 console.error('Error:', error.response ? error.response.data : error.message);

//                 // Display an error message to the user.
//                 // This sample API returns an error message in `error.response.data.error`.
//                 const errorMessage = error.response?.data?.error || 'An unexpected error occurred.';
//                 messageContainer.innerHTML = `<div class="alert alert-danger"><strong>Login Failed:</strong> ${errorMessage}</div>`;
//             }
//         });
