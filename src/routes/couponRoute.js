import express from "express";
import { validateCoupon, getAvailableCoupons } from "../controller/couponController.js";

const router = express.Router();

router.post("/validate", validateCoupon);
router.get("/list", getAvailableCoupons);

export default router;
