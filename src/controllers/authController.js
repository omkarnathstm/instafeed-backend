import jwt from "jsonwebtoken";
import User from "../models/User.js";
import TempUser from "../models/TempUser.js";
import { generateOTP, sendOTPEmail } from "../utils/otp.js";
import bcrypt from "bcryptjs";


export const sendOTP = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check all fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password",
      });
    }

    // 2. Check if already a real registered user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered. Please login.",
      });
    }

    // 3. Generate OTP
    const otp = generateOTP(); // e.g. "847261"

    // 4. Save or overwrite TempUser
    // (if user clicks resend — we overwrite old record)
    await TempUser.findOneAndUpdate(
      { email },
      {
        name,
        email,
        password,   // will be hashed when moved to User model
        otp,
        otpAttempts: 0,
        createdAt: new Date(), // reset 10 min timer
      },
      {
        upsert: true,    // create if doesn't exist
        new: true,
      }
    );

    // 5. Send OTP to email
    await sendOTPEmail(email, otp, name);

    res.status(200).json({
      success: true,
      message: `OTP sent to ${email}. Valid for 10 minutes.`,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to send OTP",
      error: error.message,
    });
  }
};


export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // 1. Check fields
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and OTP",
      });
    }

    // 2. Find TempUser
    const tempUser = await TempUser.findOne({ email });

    if (!tempUser) {
      return res.status(400).json({
        success: false,
        // Could mean OTP expired (TTL deleted it) or never sent
        message: "OTP expired or not found. Please register again.",
      });
    }

    // 3. Check max attempts (block brute force)
    if (tempUser.otpAttempts >= 3) {
      await TempUser.deleteOne({ email }); // delete so they must restart
      return res.status(400).json({
        success: false,
        message: "Too many wrong attempts. Please register again.",
      });
    }

    // 4. Check OTP matches
    if (tempUser.otp !== otp) {
      // Increment attempt count
      await TempUser.findOneAndUpdate(
        { email },
        { $inc: { otpAttempts: 1 } }
      );

      const attemptsLeft = 2 - tempUser.otpAttempts;
      return res.status(400).json({
        success: false,
        message: `Wrong OTP. ${attemptsLeft} attempts left.`,
      });
    }

    // ✅ OTP is correct — create real user
    // 5. Move TempUser data → User collection
    // Password gets hashed here via User model pre-save hook
    const newUser = await User.create({
      name: tempUser.name,
      email: tempUser.email,
      password: tempUser.password,
    });

    // 6. Delete TempUser — no longer needed
    await TempUser.deleteOne({ email });

    // 7. Generate JWT token
    const token = jwt.sign(
      { id: newUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 8. Return success
    res.status(201).json({
      success: true,
      message: "Account created successfully! Welcome to CleanFeed 🎉",
      data: {
        token,
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
        },
      },
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during verification",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Check fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    // 2. Find user — include password field
    // (hidden by default because of select: false)
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password", // vague on purpose
      });
    }

    // 3. Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password", // same vague message
      });
    }

    // 4. Generate JWT token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5. Return success
    res.status(200).json({
      success: true,
      message: "Welcome back! 👋",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      },
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Check email provided
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide your email",
      });
    }

    // 2. Find user
    const user = await User.findOne({ email });
    if (!user) {
      // vague message — don't reveal if email exists
      return res.status(200).json({
        success: true,
        message: "If this email exists, OTP has been sent",
      });
    }

    // 3. Generate OTP
    const otp = generateOTP();

    // 4. Save OTP to user document
    user.resetOTP = otp;
    user.resetOTPExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
    user.resetOTPAttempts = 0;
    await user.save({ validateBeforeSave: false });

    // 5. Send OTP email
    await sendOTPEmail(email, otp, user.name);

    res.status(200).json({
      success: true,
      message: `OTP sent to ${email}. Valid for 10 minutes.`,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // 1. Check all fields
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide email, OTP and new password",
      });
    }

    // 2. Find user
    const user = await User.findOne({ email });
    if (!user || !user.resetOTP) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new one.",
      });
    }

    // 3. Check max attempts
    if (user.resetOTPAttempts >= 3) {
      // Clear OTP — force them to request again
      user.resetOTP = null;
      user.resetOTPExpiry = null;
      user.resetOTPAttempts = 0;
      await user.save({ validateBeforeSave: false });

      return res.status(400).json({
        success: false,
        message: "Too many wrong attempts. Please request a new OTP.",
      });
    }

    // 4. Check OTP expiry
    if (user.resetOTPExpiry < new Date()) {
      user.resetOTP = null;
      user.resetOTPExpiry = null;
      await user.save({ validateBeforeSave: false });

      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new one.",
      });
    }

    // 5. Check OTP matches
    if (user.resetOTP !== otp) {
      user.resetOTPAttempts += 1;
      await user.save({ validateBeforeSave: false });

      const attemptsLeft = 2 - user.resetOTPAttempts;
      return res.status(400).json({
        success: false,
        message: `Wrong OTP. ${attemptsLeft} attempts left.`,
      });
    }

    // ✅ OTP correct — update password
    // 6. Set new password (pre-save hook hashes it)
    user.password = newPassword;

    // 7. Clear all OTP fields
    user.resetOTP = null;
    user.resetOTPExpiry = null;
    user.resetOTPAttempts = 0;

    await user.save(); // pre-save hook runs here — hashes password

    res.status(200).json({
      success: true,
      message: "Password reset successfully! Please login with new password.",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during password reset",
      error: error.message,
    });
  }
};