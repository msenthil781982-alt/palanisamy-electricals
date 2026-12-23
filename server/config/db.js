const mongoose = require('mongoose');

let supportsTransactions = false;
let cached = global.__peMongooseCache;
if (!cached) {
  cached = global.__peMongooseCache = { conn: null, promise: null };
}

const connectDB = async ({ exitOnError = false } = {}) => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGO_URI || (!process.env.VERCEL ? 'mongodb://127.0.0.1:27017/palanisammy_electricals' : '');
  if (!uri) {
    const err = new Error('MONGO_URI environment variable is not configured on the server.');
    err.statusCode = 500;
    if (exitOnError) {
      console.error(`MongoDB connection error: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }

  try {
    if (!cached.promise) {
      cached.promise = mongoose
        .connect(uri, {
          bufferCommands: false,
          serverSelectionTimeoutMS: 10000,
        })
        .then(async (mongooseInstance) => {
          console.log(`MongoDB connected: ${mongooseInstance.connection.host}/${mongooseInstance.connection.name}`);
          try {
            const admin = mongooseInstance.connection.db.admin();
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
          return mongooseInstance;
        });
    }

    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    console.error(`MongoDB connection error: ${error.message}`);
    if (exitOnError) {
      process.exit(1);
    }
    throw error;
  }
};

const canUseTransactions = () => supportsTransactions;

const isDBConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectDB, canUseTransactions, isDBConnected };
