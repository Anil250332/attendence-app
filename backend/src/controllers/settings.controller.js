const settingsService = require('../services/settings.service');

async function get(req, res, next) {
  try {
    const data = await settingsService.getSettings();
    res.json({
      success: true,
      message: "Settings fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const data = await settingsService.updateSettings(req.body, req.user.id);
    res.json({
      success: true,
      message: "Settings updated successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  get,
  update
};
