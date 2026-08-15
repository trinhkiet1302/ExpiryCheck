document.addEventListener("DOMContentLoaded", function () {

  let currentUser =
    typeof getCurrentUser === "function"
      ? getCurrentUser()
      : null;

  // Chỉ chuyển sang đăng nhập khi người dùng thực sự đang ở trang Cài Đặt
  const isSettingsPage =
    window.location.pathname.endsWith("caidat.html");

  if (isSettingsPage && !currentUser) {
    window.location.href = "dangnhap.html";
    return;
  }

  // Nếu không phải trang Cài Đặt thì không chạy phần quản lý tài khoản
  if (!isSettingsPage) {
    return;
  }

  function getInitials(name) {
    if (!name) return "ND";
    const parts = name.trim().split(/\s+/);
    return parts
      .slice(-2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  }

  function getProductCount(username) {
    const data = JSON.parse(
      localStorage.getItem("expirycheck_products_" + username),
    );
    return data ? data.length : 0;
  }

  // ĐỔ DỮ LIỆU HIỆN TẠI RA GIAO DIỆN
  function renderProfileCard() {
    const initials = getInitials(currentUser.fullName);
    const set = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set("profileAvatar", initials);
    set("cardFullName", currentUser.fullName || currentUser.username);
    set("cardUsername", "@" + currentUser.username);
    set("cardProductCount", getProductCount(currentUser.username));
    set("deleteUsernamePreview", currentUser.username);

    const usernameInput = document.getElementById("p_username");
    const fullNameInput = document.getElementById("p_fullName");
    const emailInput = document.getElementById("p_email");
    if (usernameInput) usernameInput.value = currentUser.username;
    if (fullNameInput) fullNameInput.value = currentUser.fullName || "";
    if (emailInput) emailInput.value = currentUser.email || "";
  }

  // TOAST
  let toastTimer;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  // THÔNG BÁO TRONG PANEL
  function showMsg(id, text, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = "msg show " + type;
  }
  function clearMsg(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = "";
    el.className = "msg";
  }

  // LƯU THÔNG TIN CÁ NHÂN
  const saveProfileBtn = document.getElementById("saveProfileBtn");
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener("click", function () {
      clearMsg("profileMsg");
      const fullName = document.getElementById("p_fullName").value.trim();
      const email = document.getElementById("p_email").value.trim();

      if (!fullName || !email) {
        showMsg("profileMsg", "Vui lòng nhập đầy đủ họ tên và email.", "error");
        return;
      }

      const result = updateUserProfile(currentUser.username, fullName, email);
      if (!result.success) {
        showMsg("profileMsg", result.message, "error");
        return;
      }

      currentUser = getCurrentUser();
      renderProfileCard();
      showMsg("profileMsg", "Đã cập nhật thông tin cá nhân.", "success");
      showToast("Đã lưu thông tin cá nhân");

      // Cập nhật lời chào trên navbar nếu userinfo.js đã render
      const greeting = document.getElementById("headerGreeting");
      if (greeting) {
        greeting.textContent =
          "Xin chào, " + (currentUser.fullName || currentUser.username).toUpperCase();
      }
    });
  }

  // ĐỔI MẬT KHẨU
  const savePasswordBtn = document.getElementById("savePasswordBtn");
  if (savePasswordBtn) {
    savePasswordBtn.addEventListener("click", function () {
      clearMsg("passwordMsg");
      const oldPassword = document.getElementById("p_oldPassword").value;
      const newPassword = document.getElementById("p_newPassword").value;
      const confirmPassword = document.getElementById("p_confirmPassword").value;

      if (!oldPassword || !newPassword || !confirmPassword) {
        showMsg("passwordMsg", "Vui lòng nhập đầy đủ thông tin.", "error");
        return;
      }
      if (newPassword.length <= 6) {
        showMsg("passwordMsg", "Mật khẩu mới phải trên 6 ký tự.", "error");
        return;
      }
      if (newPassword !== confirmPassword) {
        showMsg("passwordMsg", "Mật khẩu xác nhận không khớp.", "error");
        return;
      }

      const result = changeUserPassword(
        currentUser.username,
        oldPassword,
        newPassword,
      );
      if (!result.success) {
        showMsg("passwordMsg", result.message, "error");
        return;
      }

      document.getElementById("p_oldPassword").value = "";
      document.getElementById("p_newPassword").value = "";
      document.getElementById("p_confirmPassword").value = "";
      showMsg("passwordMsg", "Đã đổi mật khẩu thành công.", "success");
      showToast("Đã đổi mật khẩu");
    });
  }

  // MODAL XÓA TÀI KHOẢN
  const deleteOverlay = document.getElementById("deleteOverlay");
  const openDeleteModal = document.getElementById("openDeleteModal");
  const closeDeleteModal = document.getElementById("closeDeleteModal");
  const cancelDelete = document.getElementById("cancelDelete");
  const confirmDelete = document.getElementById("confirmDelete");

  function openDelete() {
    document.getElementById("deletePasswordInput").value = "";
    if (deleteOverlay) deleteOverlay.classList.add("show");
  }
  function closeDelete() {
    if (deleteOverlay) deleteOverlay.classList.remove("show");
  }

  if (openDeleteModal) openDeleteModal.addEventListener("click", openDelete);
  if (closeDeleteModal) closeDeleteModal.addEventListener("click", closeDelete);
  if (cancelDelete) cancelDelete.addEventListener("click", closeDelete);
  if (deleteOverlay) {
    deleteOverlay.addEventListener("click", function (e) {
      if (e.target === deleteOverlay) closeDelete();
    });
  }
  if (confirmDelete) {
    confirmDelete.addEventListener("click", function () {
      const password = document.getElementById("deletePasswordInput").value;
      if (!password) {
        alert("Vui lòng nhập mật khẩu để xác nhận.");
        return;
      }
      const result = deleteUserAccount(currentUser.username, password);
      if (!result.success) {
        alert(result.message);
        return;
      }
      alert("Tài khoản đã được xóa.");
      window.location.href = "dangnhap.html";
    });
  }

  renderProfileCard();
});