const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    // Do NOT call process.exit() on Vercel — it crashes the serverless Lambda permanently.
    // Throwing allows Express's global error handler to return a proper HTTP 500 response.
    throw error;
  }
};

module.exports = connectDB;
