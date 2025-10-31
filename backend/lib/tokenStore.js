// lib/tokenStore.js
// Simple in-memory refresh token store for demo purposes.
// Production: persist refresh tokens in DB, support rotation, expiry, and revocation lists.

const tokens = new Map(); // map from refreshToken -> { userId, createdAt }

function addRefreshToken(token, userId) {
  tokens.set(token, { userId, createdAt: Date.now() });
}

function removeRefreshToken(token) {
  tokens.delete(token);
}

function hasRefreshToken(token) {
  return tokens.has(token);
}

// Rotate: remove old token and add new one (ties new token to same user)
function rotateRefreshToken(oldToken, newToken, userId) {
  try { tokens.delete(oldToken); } catch (e) {}
  tokens.set(newToken, { userId, createdAt: Date.now() });
}

function clearAll() {
  tokens.clear();
}

module.exports = {
  addRefreshToken,
  removeRefreshToken,
  hasRefreshToken,
  rotateRefreshToken,
  clearAll
};