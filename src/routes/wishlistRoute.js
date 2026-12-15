import express from "express";
import { varify } from "../middleware/authMiddleware.js";
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
  toggleWishlist,
} from "../controller/wishlistController.js";

const router = express.Router();

router.post("/add", varify, addToWishlist);
router.post("/toggle", varify, toggleWishlist);
router.post("/toggle/:productId", varify, toggleWishlist);
router.get("/", varify, getWishlist);
router.delete("/remove/:productId", varify, removeFromWishlist);

export default router;
