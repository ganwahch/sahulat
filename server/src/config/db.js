import mongoose from "mongoose";

// Connect to MongoDB using the URI from the environment.
// We keep this in one place so both the server and the seed script reuse it.
export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is missing. Copy .env.example to .env first.");
  }

  // strictQuery=true -> Mongoose ignores unknown fields in queries (safer).
  mongoose.set("strictQuery", true);

  const conn = await mongoose.connect(uri);
  console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
