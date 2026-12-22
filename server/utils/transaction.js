const mongoose = require('mongoose');
const { canUseTransactions } = require('../config/db');

/**
 * Runs a callback inside a MongoDB ACID transaction when supported (replica set/mongos).
 * On standalone MongoDB instances, runs the callback with session = null so callers can
 * rely on atomic conditional findOneAndUpdate guards instead.
 */
const runWithTransaction = async (work) => {
  if (!canUseTransactions()) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

/**
 * Helper to generate sequential-looking unique document numbers.
 */
const generateDocNumber = (prefix) => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const ts = String(now.getTime()).slice(-4);
  return `${prefix}-${y}${m}${d}-${ts}${rand}`;
};

module.exports = { runWithTransaction, generateDocNumber };

