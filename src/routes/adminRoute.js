import express from "express";
import { adminController, getAdminStats, setSellerPlan } from "../controller/adminController.js";
import { varify, isAdmin } from "../middleware/authMiddleware.js";

const adminRoute = express.Router();

adminRoute.get("/users", varify, isAdmin, adminController);
adminRoute.get("/stats", varify, isAdmin, getAdminStats);
adminRoute.put("/seller-plan", varify, isAdmin, setSellerPlan);

export default adminRoute;