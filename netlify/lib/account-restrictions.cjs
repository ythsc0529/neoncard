'use strict';
function isRestricted(record, now = Date.now()) {
  if (!record || record.kind === 'cleared') return false;
  if (record.kind !== 'temporary') return true;
  const start = typeof record.issuedAt === 'number' ? record.issuedAt : Date.parse(record.issuedAt);
  return !Number.isFinite(start) || !Number.isInteger(record.durationSeconds) || record.durationSeconds < 60 || now < start + record.durationSeconds * 1000;
}
module.exports = { isRestricted };
