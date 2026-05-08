const adminService = require('../services/admin.service');

async function list(req, res, next) {
  try {
    const admins = await adminService.listAdmins();
    res.json({
      success: true,
      message: "Admins fetched successfully",
      data: admins
    });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const admin = await adminService.createAdmin(req.body, req.user);
    res.status(201).json({
      success: true,
      message: "Admin created successfully",
      data: admin
    });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const admin = await adminService.updateAdmin(req.params.id, req.body, req.user);
    res.json({
      success: true,
      message: "Admin updated successfully",
      data: admin
    });
  } catch (error) {
    next(error);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const admin = await adminService.toggleAdminStatus(req.params.id);
    res.json({
      success: true,
      message: `Admin status changed to ${admin.status}`,
      data: admin
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  list,
  update,
  toggleStatus
};
