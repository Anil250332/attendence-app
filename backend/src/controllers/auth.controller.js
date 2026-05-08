const { loginAdmin, logoutAdmin } = require('../services/auth.service');

async function login(req, res, next) {
  try {
    const data = await loginAdmin(req.body.email, req.body.password);
    res.json({
      success: true,
      message: "Login successful",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    await logoutAdmin(req.user.id, req.user.isEmployee);
    res.json({
      success: true,
      message: "Logout successful"
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { login, logout };
