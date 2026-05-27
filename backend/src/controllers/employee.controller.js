const employeeService = require('../services/employee.service');

async function list(req, res, next) {
  try {
    const result = await employeeService.listEmployees(req.query, req.user);
    res.json({
      success: true,
      message: "Employees fetched successfully",
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    console.log('Create Employee Request Body:', req.body);
    const { 
      name, emp_id, email, password, department, role, 
      joining_date, phone, dob, base_salary, status, manager_id, subordinate_ids, isPaidLeaveEligible 
    } = req.body;

    // 1. Basic Validation
    if (!name || !emp_id || !email || !password || !department || !role || !joining_date) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: name, emp_id, email, password, department, role, joining_date"
      });
    }

    // 2. Map frontend fields to service payload
    const payload = {
      name,
      empId: emp_id,
      email,
      password,
      department,
      role,
      joiningDate: joining_date,
      phone,
      dob,
      baseSalary: base_salary,
      managerId: manager_id || null,
      subordinateIds: subordinate_ids || req.body.subordinateIds || [],
      status,
      isPaidLeaveEligible
    };

    const employee = await employeeService.createEmployee(payload, req.user.id);
    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const { 
      name, emp_id, email, department, role, 
      joining_date, phone, dob, base_salary, status, manager_id, subordinate_ids, isPaidLeaveEligible
    } = req.body;

    const payload = {
      name,
      empId: emp_id,
      email,
      department,
      role,
      joiningDate: joining_date,
      phone,
      dob,
      baseSalary: base_salary,
      managerId: manager_id || null,
      subordinateIds: subordinate_ids || req.body.subordinateIds || [],
      status,
      isPaidLeaveEligible
    };

    const employee = await employeeService.updateEmployee(req.params.id, payload, req.user.id);
    res.json({
      success: true,
      message: "Employee updated successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const employee = await employeeService.toggleEmployeeStatus(req.params.id, req.user.id);
    res.json({
      success: true,
      message: `Employee status changed to ${employee.status}`,
      data: employee
    });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const employee = await employeeService.deactivateEmployee(req.params.id, req.user.id);
    res.json({
      success: true,
      message: "Employee deactivated successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  list,
  remove,
  update,
  toggleStatus
};
