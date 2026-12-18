import express from "express";
import { getPublicStore, getPublicStoreProducts } from "../controller/storeController.js";

const router = express.Router();

// Public storefront data (no login needed)
router.get("/:slug", getPublicStore);
router.get("/:slug/products", getPublicStoreProducts);

export default router;
