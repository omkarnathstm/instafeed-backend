import express from "express";
import { forgotPassword, login, resetPassword, sendOTP, verifyOTP } from "../controllers/authController.js";

const router = express.Router();

// STEP 1 — Submit form → send OTP to email
// POST /api/auth/send-otp
router.post("/send-otp", sendOTP);

// STEP 2 — Submit OTP → create account
// POST /api/auth/verify-otp
router.post("/verify-otp", verifyOTP);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword); 

export default router;