import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ─────────────────────────────────────────
// User — only verified users live here
// ─────────────────────────────────────────

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
       // ── Forgot Password Fields ──────────
    resetOTP: {
      type: String,
      default: null,    // stores OTP when requested
    },
    resetOTPExpiry: {
      type: Date,
      default: null,    // OTP expires after 10 mins
    },
    resetOTPAttempts: {
      type: Number,
      default: 0,       // block after 3 wrong attempts
    },
    isVerified: {
      type: Boolean,
      default: true, // always true — only verified users reach here
    },
  },
  { timestamps: true }
);


// ✅ Correct
UserSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

export default mongoose.model("User", UserSchema);