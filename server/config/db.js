const mongoose = require('mongoose');

let supportsTransactions = false;

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/palanisammy_electricals';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

    // Detect if connected MongoDB supports multi-document transactions (replica set / mongos)
    try {
      const admin = conn.connection.db.admin();
      const info = await admin.command({ hello: 1 });
      supportsTransactions = Boolean(info.setName || info.msg === 'isdbgrid');
    } catch {
      supportsTransactions = false;
    }
    console.log(
      `MongoDB transaction mode: ${
        supportsTransactions ? 'ACID Multi-Document Transactions' : 'Atomic Conditional Updates (Standalone)'
      }`
    );
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

const canUseTransactions = () => supportsTransactions;

module.exports = { connectDB, canUseTransactions };

