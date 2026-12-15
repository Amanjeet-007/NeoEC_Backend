import express from "express";
import { varify, isSeller } from "../middleware/authMiddleware.js";
import {
  registerSeller,
  getSellerAnalytics,
  getSellerOrders,
  getShopLocation,
  updateShopLocation,
} from "../controller/sellerController.js";

const router = express.Router();

// Register as a seller / upgrade account
router.post("/request", varify, registerSeller);

// Seller dashboard endpoints
router.get("/analytics", varify, isSeller, getSellerAnalytics);
router.get("/orders", varify, isSeller, getSellerOrders);

// Shop location (owner only)
router.get("/location", varify, isSeller, getShopLocation);
router.put("/location", varify, isSeller, updateShopLocation);

export default router;
