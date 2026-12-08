const mongoose = require("mongoose");

let connectionPromise = null;

const connectDB = async () => {
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    try {
      const uri = process.env.MONGO_URI;
      if (!uri) {
        throw new Error("MONGO_URI environment variable is not defined");
      }

      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 20000,
      });

      const dbName = conn.connection.name;
      const host = conn.connection.host;
      console.log(`MongoDB Connected: ${host} (database: ${dbName})`);

      mongoose.connection.on("disconnected", () => {
        console.warn("MongoDB disconnected");
      });

      mongoose.connection.on("error", (error) => {
        console.error(`MongoDB connection error: ${error.message}`);
      });

      mongoose.connection.on("reconnected", () => {
        console.log("MongoDB reconnected");
      });

      return conn;
    } catch (error) {
      const message = error.message || String(error);
      const sanitized = message.replace(
        /mongodb\+srv:\/\/[^:]+:[^@]+@/g,
        "mongodb+srv://****:****@"
      );
      console.error(`MongoDB Connection Error: ${sanitized}`);
      connectionPromise = null;
      throw error;
    }
  })();

  return connectionPromise;
};

const closeDB = async () => {
  try {
    await mongoose.connection.close();
    connectionPromise = null;
    console.log("MongoDB connection closed");
  } catch (error) {
    console.error(`MongoDB close error: ${error.message}`);
  }
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.closeDB = closeDB;
