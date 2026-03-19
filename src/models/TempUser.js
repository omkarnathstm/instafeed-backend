import mongoose from "mongoose";

// ─────────────────────────────────────────
// TempUser — stores unverified users
// MongoDB TTL index automatically deletes
// this document after 10 minutes
// No cleanup code needed!
// ─────────────────────────────────────────

const TempUserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
  },
  otpAttempts: {
    type: Number,
    default: 0, // block after 3 wrong attempts
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600, // 👈 MongoDB auto-deletes after 600 seconds (10 mins)
  },
});

export default mongoose.model("TempUser", TempUserSchema);