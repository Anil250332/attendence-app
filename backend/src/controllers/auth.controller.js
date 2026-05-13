const { 
  loginAdmin, 
  logoutAdmin,
  requestPasswordReset,
  resetUserPassword
} = require('../services/auth.service');

async function login(req, res, next) {
  try {
    const { email, password, system } = req.body;
    const data = await loginAdmin(email, password, system);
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

async function forgotPassword(req, res, next) {
  try {
    const data = await requestPasswordReset(req.body.email);
    res.json({
      success: true,
      message: "OTP sent to your email",
      data
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    const data = await resetUserPassword(email, otp, newPassword);
    res.json({
      success: true,
      message: "Password reset successful",
      data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { 
  login, 
  logout,
  forgotPassword,
  resetPassword
};
