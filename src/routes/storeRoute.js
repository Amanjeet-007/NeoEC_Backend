import express from "express";
import { getPublicStore, getPublicStoreProducts } from "../controller/storeController.js";

import { varify } from "../middleware/authMiddleware.js";
import { getPreviewDesign } from "../controller/designController.js";

const router = express.Router();

// Public storefront data (no login needed)
router.get("/:slug", getPublicStore);
router.get("/:slug/preview/:requestId", varify, getPreviewDesign);
router.get("/:slug/products", getPublicStoreProducts);

export default router;
