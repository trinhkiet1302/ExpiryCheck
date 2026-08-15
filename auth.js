const USERS_KEY = "expirycheck_users";
const SESSION_KEY = "expirycheck_current_users";

function getUsers() {
  const data = localStorage.getItem(USERS_KEY);

  if (!data) {
    return [];
  }

  return JSON.parse(data);
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ===============================
// ĐĂNG KÝ
// ===============================
function registerUser(fullName, username, email, password) {
  // Kiểm tra mật khẩu trước
  if (password.length < 6) {
    return {
      success: false,
      message: "Mật khẩu phải có ít nhất 6 ký tự."
    };
  }

  const users = getUsers();

  let usernameTaken = false;

  for (let i = 0; i < users.length; i++) {
    if (
      users[i].username.toLowerCase() === username.toLowerCase()
    ) {
      usernameTaken = true;
      break;
    }
  }

  if (usernameTaken) {
    return {
      success: false,
      message: "Tên đăng nhập đã tồn tại."
    };
  }

  let emailTaken = false;

  for (let i = 0; i < users.length; i++) {
    if (
      users[i].email.toLowerCase() === email.toLowerCase()
    ) {
      emailTaken = true;
      break;
    }
  }

  if (emailTaken) {
    return {
      success: false,
      message: "Email đã được đăng ký."
    };
  }

  users.push({
    fullName: fullName,
    username: username,
    email: email,
    password: password,
    joinDate: new Date().toISOString().slice(0, 10)
  });

  saveUsers(users);
  setCurrentUser(username);

  return {
    success: true
  };
}
// ===============================
// ĐĂNG NHẬP
// ===============================
function loginUser(username, password) {
  const users = getUsers();

  if (!username || !password) {
    return {
      success: false,
      message: "Vui lòng nhập tên đăng nhập và mật khẩu.",
    };
  }

  // Kiểm tra mật khẩu tối thiểu
  if (password.length < 6) {
    return {
      success: false,
      message: "Mật khẩu phải có ít nhất 6 ký tự.",
    };
  }

  let user = null;

  for (let i = 0; i < users.length; i++) {
    if (
      users[i].username.toLowerCase() === username.toLowerCase()
    ) {
      user = users[i];
      break;
    }
  }

  // Không tìm thấy tài khoản
  if (!user) {
    return {
      success: false,
      message: "Tên đăng nhập không tồn tại.",
    };
  }

  // Sai mật khẩu
  if (user.password !== password) {
    return {
      success: false,
      message: "Mật khẩu không chính xác.",
    };
  }

  // Đăng nhập thành công
  setCurrentUser(user.username);

  return {
    success: true,
    message: "Đăng nhập thành công.",
  };
}

// ===============================
// SESSION
// ===============================
function setCurrentUser(username) {
  localStorage.setItem(SESSION_KEY, username);
}

function getCurrentUser() {
  const username = localStorage.getItem(SESSION_KEY);

  if (!username) {
    return null;
  }

  const users = getUsers();

  for (let i = 0; i < users.length; i++) {
    if (users[i].username === username) {
      if (!users[i].joinDate) {
        users[i].joinDate = new Date()
          .toISOString()
          .slice(0, 10);

        saveUsers(users);
      }

      return users[i];
    }
  }

  return null;
}

function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}