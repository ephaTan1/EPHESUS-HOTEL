
// ==========================================
// EPHESUS HOTEL - AUTHENTICATION JAVASCRIPT
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // 1. SHOW / HIDE PASSWORD
    // ==========================================

    const passwordButtons = document.querySelectorAll(".toggle-password");

    passwordButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const targetId = button.getAttribute("data-target");
            const passwordInput = document.getElementById(targetId);

            if (!passwordInput) {
                console.error("Password input not found:", targetId);
                return;
            }

            if (passwordInput.type === "password") {
                passwordInput.type = "text";
                button.textContent = "Hide";
            } else {
                passwordInput.type = "password";
                button.textContent = "Show";
            }

        });

    });


    // ==========================================
    // 2. CUSTOMER REGISTRATION
    // ==========================================

    const signupForm = document.getElementById("signupForm");

    if (signupForm) {

        signupForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const phone = document.getElementById("phone").value.trim();
            const password = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirmPassword").value;
            const isOver18 = document.getElementById("isOver18").checked;
            const acceptedTerms = document.getElementById("acceptedTerms").checked;

            const message = document.getElementById("signupMessage");
            const submitButton = signupForm.querySelector('button[type="submit"]');

            if (password !== confirmPassword) {
                message.textContent = "Passwords do not match.";
                message.style.color = "red";
                return;
            }

            if (password.length < 8) {
                message.textContent = "Password must contain at least 8 characters.";
                message.style.color = "red";
                return;
            }

            if (!isOver18) {
                message.textContent = "Please confirm that you are 18 or above.";
                message.style.color = "red";
                return;
            }

            if (!acceptedTerms) {
                message.textContent = "Please accept the Terms and Conditions.";
                message.style.color = "red";
                return;
            }

            try {

                submitButton.disabled = true;
                submitButton.textContent = "Creating Account...";

                message.textContent = "Please wait...";
                message.style.color = "#b08d57";

                const response = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullName,
                        email,
                        phone,
                        password,
                        confirmPassword,
                        isOver18,
                        acceptedTerms
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Registration failed.");
                }

                message.textContent = result.message;
                message.style.color = "green";

                signupForm.reset();

                setTimeout(function () {
                    window.location.href = "/login.html";
                }, 1800);

            } catch (error) {

                console.error("Registration error:", error);

                message.textContent =
                    error.message || "Unable to connect to the server.";

                message.style.color = "red";

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Create My Account";

            }

        });

    }


    // ==========================================
    // 3. CUSTOMER LOGIN
    // ==========================================

    const loginForm = document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const email = document.getElementById("loginEmail").value.trim();
            const password = document.getElementById("loginPassword").value;

            const message = document.getElementById("loginMessage");
            const submitButton = loginForm.querySelector('button[type="submit"]');

            try {

                submitButton.disabled = true;
                submitButton.textContent = "Signing In...";

                message.textContent = "Checking your account...";
                message.style.color = "#b08d57";

                const response = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email,
                        password
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Login failed.");
                }

                message.textContent = result.message || "Login successful!";
                message.style.color = "green";

                // ==========================================
                // FIND THE ORIGINAL RESERVATION PAGE
                // ==========================================

                const urlParams = new URLSearchParams(window.location.search);
                const returnTo = urlParams.get("returnTo");

                let reservationDestination = null;

                if (returnTo) {

                    try {

                        const requestedURL = new URL(
                            returnTo,
                            window.location.origin
                        );

                        // Only allow returning to our reservation page
                        if (
                            requestedURL.origin === window.location.origin &&
                            requestedURL.pathname === "/reservation.html"
                        ) {
                            reservationDestination =
                                requestedURL.pathname + requestedURL.search;
                        }

                    } catch (error) {
                        console.error("Invalid return URL:", error);
                    }

                }

                // ==========================================
                // REDIRECT AFTER LOGIN
                // ==========================================

                const serverRedirect = result.redirect || "/dashboard.html";

                // Admins must always enter the admin dashboard
                const isAdmin =
                    serverRedirect === "/admin.html" ||
                    (result.user && result.user.role === "admin");

                let destination;

                if (isAdmin) {
                    destination = "/admin.html";
                } else if (reservationDestination) {
                    destination = reservationDestination;
                } else {
                    destination = serverRedirect;
                }

                setTimeout(function () {
                    window.location.href = destination;
                }, 1000);

            } catch (error) {

                console.error("Login error:", error);

                message.textContent =
                    error.message || "Unable to connect to the server.";

                message.style.color = "red";

            } finally {

                submitButton.disabled = false;
                submitButton.textContent = "Sign In";

            }

        });

    }

});
