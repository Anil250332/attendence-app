function normalizeInsertResult(result) {
  return {
    insertId: result.insertId,
    affectedRows: result.affectedRows
  };
}

function normalizeUpdateResult(result) {
  return {
    affectedRows: result.affectedRows,
    changedRows: result.changedRows
  };
}

function buildWhere(filters) {
  const clauses = [];
  const params = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) {
      return;
    }
    clauses.push(value.clause);
    Object.assign(params, value.params);
  });

  return {
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params
  };
}

module.exports = {
  buildWhere,
  normalizeInsertResult,
  normalizeUpdateResult
};
