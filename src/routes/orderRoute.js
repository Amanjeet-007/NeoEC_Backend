import express from "express";
import {
  placeOrder,
  getMyOrders,
  getSingleOrder,
  updateOrderStatus,
  cancelOrder,
  simulateNextStep,
  getOrderTracking,
} from "../controller/orderController.js";
import { varify } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", varify, placeOrder);
router.get("/", varify, getMyOrders);
router.get("/:id/tracking", varify, getOrderTracking);
router.get("/:id", varify, getSingleOrder);
router.put("/:id/cancel", varify, cancelOrder);
router.put("/:id/status", varify, updateOrderStatus);
router.post("/:id/simulate", varify, simulateNextStep);

export default router;
