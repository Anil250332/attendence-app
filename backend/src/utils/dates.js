const dayjs = require('dayjs');

function today() {
  return dayjs().format('YYYY-MM-DD');
}

function assertValidDateRange(startDate, endDate) {
  const start = dayjs(startDate);
  const end = dayjs(endDate);

  if (!start.isValid()) {
    const error = new Error('startDate is invalid.');
    error.status = 400;
    throw error;
  }

  if (!end.isValid()) {
    const error = new Error('endDate is invalid.');
    error.status = 400;
    throw error;
  }

  if (end.isBefore(start, 'day')) {
    const error = new Error('endDate cannot be before startDate.');
    error.status = 400;
    throw error;
  }
}

function inclusiveDayCount(startDate, endDate) {
  assertValidDateRange(startDate, endDate);
  let count = 0;
  let cursor = dayjs(startDate);
  const last = dayjs(endDate);

  while (!cursor.isAfter(last, 'day')) {
    if (cursor.day() !== 0) { // 0 is Sunday
      count++;
    }
    cursor = cursor.add(1, 'day');
  }
  return count;
}

function datesBetween(startDate, endDate) {
  assertValidDateRange(startDate, endDate);
  const dates = [];
  let cursor = dayjs(startDate);
  const last = dayjs(endDate);

  while (!cursor.isAfter(last, 'day')) {
    dates.push(cursor.format('YYYY-MM-DD'));
    cursor = cursor.add(1, 'day');
  }

  return dates;
}

function daysInMonth(year, month) {
  return dayjs(`${year}-${String(month).padStart(2, '0')}-01`).daysInMonth();
}

function monthBounds(year, month) {
  const start = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
  return {
    startDate: start.format('YYYY-MM-DD'),
    endDate: start.endOf('month').format('YYYY-MM-DD')
  };
}

function countWorkingDays(year, month) {
  const start = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
  const daysInMonth = start.daysInMonth();
  let workingDays = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const date = start.date(d);
    if (date.day() !== 0) { // 0 is Sunday
      workingDays++;
    }
  }
  return workingDays;
}

function workingDatesBetween(startDate, endDate) {
  assertValidDateRange(startDate, endDate);
  const dates = [];
  let cursor = dayjs(startDate);
  const last = dayjs(endDate);

  while (!cursor.isAfter(last, 'day')) {
    if (cursor.day() !== 0) { // 0 is Sunday
      dates.push(cursor.format('YYYY-MM-DD'));
    }
    cursor = cursor.add(1, 'day');
  }

  return dates;
}

module.exports = {
  assertValidDateRange,
  datesBetween,
  workingDatesBetween,
  daysInMonth,
  inclusiveDayCount,
  monthBounds,
  countWorkingDays,
  today
};

