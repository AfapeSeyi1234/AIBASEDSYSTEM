document.addEventListener("DOMContentLoaded", function () {
    const sidebarAvatar = document.getElementById("sidebar-avatar");
    const sidebarName = document.getElementById("sidebar-name");
    const sidebarDept = document.getElementById("sidebar-department");
    const logoutBtn = document.getElementById("logout-btn");

    // Check authentication and fetch profile
    async function initDashboard() {
        const isAuthenticated = localStorage.getItem('isAuthenticated');
        if (!isAuthenticated || isAuthenticated !== 'true') {
            window.location.href = 'Login.html';
            return;
        }

        // Fast Load: Check for cached profile
        const cachedUser = localStorage.getItem('userProfile');
        if (cachedUser) {
            try {
                const user = JSON.parse(cachedUser);
                if (user.avatar) sidebarAvatar.src = user.avatar;
                sidebarName.textContent = `${user.first_name} ${user.last_name}`;
                sidebarDept.textContent = user.department.replace(/-/g, ' ').toUpperCase();
            } catch (e) {
                console.error("Cache parse error", e);
            }
        }

        try {
            const response = await fetch("http://localhost:5000/api/profile", {
                credentials: "include"
            });
            if (!response.ok) throw new Error("Unauthorized");

            const user = await response.json();

            // Update Cache
            localStorage.setItem('userProfile', JSON.stringify(user));

            // Update sidebar with fresh data
            if (user.avatar) sidebarAvatar.src = user.avatar;
            sidebarName.textContent = `${user.first_name} ${user.last_name}`;
            sidebarDept.textContent = user.department.replace(/-/g, ' ').toUpperCase();

        } catch (error) {
            console.error("Auth error:", error);
            if (!cachedUser) {
                localStorage.clear();
                window.location.href = 'Login.html';
            }
        }
    }

    initDashboard();

    // Handle Logout Custom Modal
    const logoutModal = document.getElementById("logout-modal-overlay");
    const confirmLogoutBtn = document.getElementById("confirm-logout");
    const cancelLogoutBtn = document.getElementById("cancel-logout");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            logoutModal.classList.add("active");
        });
    }

    if (cancelLogoutBtn) {
        cancelLogoutBtn.addEventListener("click", () => {
            logoutModal.classList.remove("active");
        });
    }

    // Close on overlay click
    if (logoutModal) {
        logoutModal.addEventListener("click", (e) => {
            if (e.target === logoutModal) logoutModal.classList.remove("active");
        });
    }

    if (confirmLogoutBtn) {
        confirmLogoutBtn.addEventListener("click", async function () {
            this.disabled = true;
            this.textContent = "Signing out...";

            try {
                await fetch("http://localhost:5000/api/logout", {
                    method: "POST",
                    credentials: "include"
                });
                localStorage.removeItem('isAuthenticated');
                localStorage.removeItem('userProfile');
                window.location.href = "Login.html";
            } catch (error) {
                console.error("Logout failed:", error);
                window.location.href = "Login.html";
            }
        });
    }
});