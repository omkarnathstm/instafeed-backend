import nodemailer from "nodemailer";

// ─────────────────────────────────────────
// Generate a random 6 digit OTP
// ─────────────────────────────────────────
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
  // always 6 digits — never starts with 0
};

// ─────────────────────────────────────────
// Send OTP email using Nodemailer + Gmail
// ─────────────────────────────────────────
export const sendOTPEmail = async (email, otp, name) => {
  // Create transporter (Gmail)
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,     // your gmail
      pass: process.env.EMAIL_PASS,     // gmail app password (not your real password)
    },
  });

  // Email content
  const mailOptions = {
    from: `"CleanFeed" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your CleanFeed OTP Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 400px; margin: auto;">
        <h2 style="color: #4F46E5;">CleanFeed 🧹</h2>
        <p>Hi <strong>${name}</strong>,</p>
        <p>Your OTP verification code is:</p>
        <div style="
          font-size: 36px;
          font-weight: bold;
          letter-spacing: 10px;
          color: #4F46E5;
          padding: 20px;
          background: #F3F4F6;
          text-align: center;
          border-radius: 8px;
          margin: 20px 0;
        ">
          ${otp}
        </div>
        <p>This code expires in <strong>10 minutes</strong>.</p>
        <p style="color: #9CA3AF; font-size: 12px;">
          If you didn't request this, ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};