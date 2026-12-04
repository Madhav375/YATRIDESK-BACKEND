const ApiError = require('./ApiError');

// Copies only the allowed keys, so users cannot set fields such as "role".
function pick(source = {}, keys) {
  return keys.reduce((result, key) => {
    if (source[key] !== undefined) result[key] = source[key];
    return result;
  }, {});
}

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchRegex = (text) => new RegExp(escapeRegex(String(text).trim()), 'i');

function getPagination(query, defaultLimit = 9) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

const pageInfo = (total, { page, limit }) => ({
  total,
  page,
  pages: Math.max(Math.ceil(total / limit), 1),
});

function parseDate(value, label = 'Date') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${label} is not a valid date`);
  }
  return date;
}

// Midnight (UTC) of the current day; date inputs are stored the same way.
function startOfToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

const toList = (value) => {
  if (value === undefined) return undefined;
  const items = Array.isArray(value) ? value : String(value).split('\n');
  return items.map((item) => String(item).trim()).filter(Boolean);
};

const isOwner = (ownerId, user) => String(ownerId?._id || ownerId) === String(user._id);

async function findOr404(query, name) {
  const document = await query;
  if (!document) throw new ApiError(404, `${name} not found`);
  return document;
}

module.exports = {
  pick,
  searchRegex,
  getPagination,
  pageInfo,
  parseDate,
  startOfToday,
  toList,
  isOwner,
  findOr404,
};
