const auditService = require('../services/audit.service');

async function list(req, res, next) {
  try {
    const data = await auditService.getLogs(req.query);
    res.json({
      success: true,
      message: "Audit logs fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  list
};
