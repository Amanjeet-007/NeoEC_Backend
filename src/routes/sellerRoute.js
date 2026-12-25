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

import {
  getMyDesign, resetMyDesign, createRequest, getRequest, addMessage,
  approveRequest, requestChanges, cancelRequest,
} from "../controller/designController.js";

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

// Store design: request changes, chat with the NEO team, approve previews
router.get("/design", varify, isSeller, getMyDesign);
router.post("/design/reset", varify, isSeller, resetMyDesign);
router.post("/design/requests", varify, isSeller, createRequest);
router.get("/design/requests/:id", varify, isSeller, getRequest);
router.post("/design/requests/:id/messages", varify, isSeller, addMessage);
router.post("/design/requests/:id/approve", varify, isSeller, approveRequest);
router.post("/design/requests/:id/changes", varify, isSeller, requestChanges);
router.post("/design/requests/:id/cancel", varify, isSeller, cancelRequest);

export default router;
