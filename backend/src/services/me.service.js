const meRepository = require('../repositories/me.repository');
const bcrypt = require('bcryptjs');
const { env } = require('../config/env');
const { sendNotification, NotificationTypes } = require('./notification.service');

async function getMyProfile(employeeId) {
  const profile = await meRepository.getProfile(employeeId);
  if (!profile) {
    const error = new Error('Employee profile not found.');
    error.status = 404;
    throw error;
  }
  return profile;
}

async function getMyAttendance(employeeId, limit) {
  return meRepository.getAttendanceHistory(employeeId, limit);
}

async function getMyLeaves(employeeId) {
  return meRepository.getLeaveRequests(employeeId);
}

async function getMySalaries(employeeId) {
  return meRepository.getSalaryHistory(employeeId);
}

async function changeMyPassword(employeeId, { oldPassword, newPassword }) {
  // 1. Get password hash from repo
  const hash = await meRepository.getPasswordHash(employeeId);

  if (!hash) {
    const error = new Error('User not found.');
    error.status = 404;
    throw error;
  }

  // 2. Verify old password
  const isMatch = await bcrypt.compare(oldPassword, hash);
  if (!isMatch) {
    const error = new Error('Incorrect old password.');
    error.status = 401;
    throw error;
  }

  // 3. Hash new password and update
  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await meRepository.updatePassword(employeeId, passwordHash);

  return { message: 'Password updated successfully.' };
}

const attendanceService = require('./attendance.service');

async function markMyAttendance(employeeId, { type, photo, location }) {
  let data;
  if (type === 'IN') {
    data = await attendanceService.recordCheckIn(employeeId, { photo, location });
  } else {
    data = await attendanceService.recordCheckOut(employeeId, { photo, location });
  }

  return {
    ...data,
    message: `Attendance ${type} marked successfully.`
  };
}

async function applyForLeave(employeeId, payload) {
  const dayjs = require('dayjs');
  const start = dayjs(payload.startDate).startOf('day');
  const end = dayjs(payload.endDate).startOf('day');
  const today = dayjs().startOf('day');
  const minAllowed = today.add(2, 'day');

  if (start.isBefore(minAllowed)) {
    const error = new Error('Leave apply karne ke liye kam se kam 2 din pehle apply karna hoga.');
    error.status = 400;
    throw error;
  }

  const totalDays = end.diff(start, 'day') + 1;

  const leavePayload = {
    employeeId,
    ...payload,
    totalDays
  };

  await meRepository.createLeaveRequest(leavePayload);

  // Notify Admins
  const profile = await meRepository.getProfile(employeeId);
  await sendNotification('admin', null, NotificationTypes.LEAVE_APPLIED, `${profile.name} has applied for a leave (${payload.type}) from ${payload.startDate} to ${payload.endDate}`, {
    employeeId,
    leaveType: payload.type,
    startDate: payload.startDate,
    endDate: payload.endDate
  });

  return { message: 'Leave request submitted successfully.' };
}

module.exports = {
  getMyProfile,
  getMyAttendance,
  getMyLeaves,
  getMySalaries,
  changeMyPassword,
  markMyAttendance,
  applyForLeave
};
