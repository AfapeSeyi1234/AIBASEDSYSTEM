document.addEventListener("DOMContentLoaded", function () {
  const sidebarAvatar = document.getElementById("sidebar-avatar");
  const sidebarName = document.getElementById("sidebar-name");
  const sidebarDept = document.getElementById("sidebar-department");
  const logoutBtn = document.getElementById("logout-btn");

  // Check authentication and fetch profile
  async function initPage() {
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
        if (user.avatar && sidebarAvatar) sidebarAvatar.src = user.avatar;
        if (sidebarName) sidebarName.textContent = `${user.first_name} ${user.last_name}`;
        if (sidebarDept) sidebarDept.textContent = user.department.replace(/-/g, ' ').toUpperCase();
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

      // Update sidebar
      if (user.avatar && sidebarAvatar) sidebarAvatar.src = user.avatar;
      if (sidebarName) sidebarName.textContent = `${user.first_name} ${user.last_name}`;
      if (sidebarDept) sidebarDept.textContent = user.department.replace(/-/g, ' ').toUpperCase();

    } catch (error) {
      console.error("Auth error:", error);
      if (!cachedUser) {
        localStorage.clear();
        window.location.href = 'Login.html';
      }
    }
  }

  initPage();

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
        localStorage.clear();
        window.location.href = "Login.html";
      } catch (error) {
        console.error("Logout failed:", error);
        window.location.href = "Login.html";
      }
    });
  }

  // Auto-set today's date

  const dateInput = document.getElementById("date");
  const today = new Date().toISOString().split("T")[0];
  dateInput.value = today;

  // Auto-select day of week based on date
  dateInput.addEventListener("change", function () {
    const selectedDate = new Date(this.value);
    const days = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ];
    const dayOfWeek = days[selectedDate.getDay()];
    document.getElementById("dayOfWeek").value = dayOfWeek;
  });

  // Trigger on load
  dateInput.dispatchEvent(new Event("change"));

  // Handle prediction form submission
  document
    .getElementById("predictionForm")
    .addEventListener("submit", function (e) {
      e.preventDefault();

      // Simulate AI prediction (replace with actual API call)
      const mealType = document.querySelector(
        'input[name="mealType"]:checked',
      ).value;
      const foodItem = document.getElementById("foodItem").value;
      const expectedStudents =
        document.getElementById("expectedStudents").value || 0;

      // Mock prediction values (replace with real ML model output)
      const baseStudents = parseInt(expectedStudents) || 200;
      const mockPrediction = {
        students:
          Math.floor(baseStudents * 0.85) + Math.floor(Math.random() * 50),
        quantity:
          Math.floor(baseStudents * 1.15) + Math.floor(Math.random() * 80),
      };

      // Display results
      document.getElementById("predictedStudents").textContent =
        mockPrediction.students;
      document.getElementById("recommendedQuantity").textContent =
        mockPrediction.quantity;
      document.getElementById("predictionResults").classList.add("show");

      // Unlock section 2
      const section2 = document.getElementById("section2");
      section2.classList.remove("locked-section");

      // Smooth scroll to section 2
      setTimeout(() => {
        section2.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 500);
    });

  // Handle actuals form submission
  document
    .getElementById("actualsForm")
    .addEventListener("submit", function (e) {
      e.preventDefault();

      // Collect data
      const actualsData = {
        date: document.getElementById("date").value,
        mealType: document.querySelector('input[name="mealType"]:checked')
          .value,
        foodItem: document.getElementById("foodItem").value,
        actualStudents: document.getElementById("actualStudents").value,
        actualQuantity: document.getElementById("actualQuantity").value,
        quantityWasted: document.getElementById("quantityWasted").value,
        quantitySold: document.getElementById("quantitySold").value,
      };

      // Log to console (replace with actual API call)
      console.log("Actuals Data:", actualsData);

      // Show success message
      alert(
        "✅ Actual data saved successfully!\n\nThis data will be used to improve future predictions.",
      );

      // Reset forms
      this.reset();
      document.getElementById("predictionForm").reset();
      document.getElementById("predictionResults").classList.remove("show");
      document.getElementById("section2").classList.add("locked-section");

      // Reset date
      dateInput.value = today;
      dateInput.dispatchEvent(new Event("change"));
    });

  // Update timestamp
  function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    document.getElementById("timestamp").textContent =
      `Last updated: ${timeString}`;
  }
  updateTimestamp();
  setInterval(updateTimestamp, 60000);
});