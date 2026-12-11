const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateAge, getIstDateKey } = require('../src/utils/date');
const { mapAppsScriptError, AppError } = require('../src/utils/errors');

test('calculateAge returns accurate age and rejects invalid dates', () => {
  const now = new Date();
  const eighteenYearsAgo = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
  const dob18 = eighteenYearsAgo.toISOString().slice(0, 10);
  assert.equal(calculateAge(dob18), 18);

  const seventeenYearsAgo = new Date(now.getFullYear() - 17, now.getMonth(), now.getDate());
  const dob17 = seventeenYearsAgo.toISOString().slice(0, 10);
  assert.equal(calculateAge(dob17), 17);

  assert.equal(calculateAge('not-a-date'), null);
});

test('getIstDateKey formats YYYY-MM-DD in Asia/Kolkata timezone', () => {
  // 2026-12-11T19:00:00Z is 2026-12-12 00:30:00 IST
  const utcEvening = new Date('2026-12-11T19:00:00.000Z');
  assert.equal(getIstDateKey(utcEvening), '2026-12-12');
});

test('mapAppsScriptError maps business rule errors to expected HTTP status codes', () => {
  const likeErr = mapAppsScriptError('DAILY_LIKE_LIMIT_REACHED: limit hit');
  assert.ok(likeErr instanceof AppError);
  assert.equal(likeErr.statusCode, 429);
  assert.equal(likeErr.code, 'DAILY_LIKE_LIMIT_REACHED');

  const chatErr = mapAppsScriptError('CHAT_LIMIT_REACHED: locked');
  assert.equal(chatErr.statusCode, 403);
  assert.equal(chatErr.code, 'CHAT_LIMIT_REACHED');

  const ageErr = mapAppsScriptError('AGE_RESTRICTION: under 18');
  assert.equal(ageErr.statusCode, 400);
  assert.equal(ageErr.code, 'AGE_RESTRICTION');
});
