import express from "express";
import { varify, isSeller } from "../middleware/authMiddleware.js";
import upload from "../utils/storage.js";
import {
  getMyStore,
  updateMyStore,
  uploadStoreLogo,
  removeStoreLogo,
} from "../controller/storeController.js";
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

// Public storefront settings (owner only)
router.get("/store", varify, isSeller, getMyStore);
router.put("/store", varify, isSeller, updateMyStore);
router.post("/store/logo", varify, isSeller, upload.single("logo"), uploadStoreLogo);
router.delete("/store/logo", varify, isSeller, removeStoreLogo);

// Shop location (owner only)
router.get("/location", varify, isSeller, getShopLocation);
router.put("/location", varify, isSeller, updateShopLocation);

export default router;
