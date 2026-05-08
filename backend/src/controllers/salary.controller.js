const salaryService = require('../services/salary.service');

async function calculate(req, res, next) {
  try {
    const { month, year } = req.body;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "Month and Year are required for calculation"
      });
    }

    const data = await salaryService.calculateSalary(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Salary calculated successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function payslip(req, res, next) {
  try {
    const data = await salaryService.getPayslip(req.query);

    if (req.query.format === 'pdf') {
      const pdf = await salaryService.renderPayslipPdf(data);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="payslip-${data.empId}-${data.month}-${data.year}.pdf"`);
      return res.send(pdf);
    }

    return res.json({
      success: true,
      message: "Payslip fetched successfully",
      data: data
    });
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const data = await salaryService.updateStatus(req.body, req.user.id);
    res.json({
      success: true,
      message: "Salary status updated successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function list(req, res, next) {
  try {
    const data = await salaryService.listSalaries(req.query);
    res.json({
      success: true,
      message: "Salaries fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  calculate,
  list,
  payslip,
  updateStatus
};
