import express from 'express';
import authRoutes from './authRoutes.js';

const router = express.Router();
router.use((req, res, next) => {
  console.log("🔥 Route hit:", req.method, req.path);
  console.log("🔥 Body:", req.body);
  next();
});
router.use('/auth',authRoutes)

export default router;