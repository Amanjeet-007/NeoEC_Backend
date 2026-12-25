import express from "express";
import {
  adminController, getAdminStats, setSellerPlan, listSellers, getSellerDetail, setSellerStatus,
  listDesignRequests, getDesignRequest, adminReply, saveProposal, publishRequest, rejectRequest,
} from "../controller/adminController.js";
import { varify, isAdmin } from "../middleware/authMiddleware.js";

const adminRoute = express.Router();

adminRoute.get("/users", varify, isAdmin, adminController);
adminRoute.get("/stats", varify, isAdmin, getAdminStats);
adminRoute.put("/seller-plan", varify, isAdmin, setSellerPlan);

adminRoute.get("/sellers", varify, isAdmin, listSellers);
adminRoute.get("/sellers/:id", varify, isAdmin, getSellerDetail);
adminRoute.put("/sellers/:id/status", varify, isAdmin, setSellerStatus);

adminRoute.get("/design-requests", varify, isAdmin, listDesignRequests);
adminRoute.get("/design-requests/:id", varify, isAdmin, getDesignRequest);
adminRoute.post("/design-requests/:id/messages", varify, isAdmin, adminReply);
adminRoute.put("/design-requests/:id/proposal", varify, isAdmin, saveProposal);
adminRoute.post("/design-requests/:id/publish", varify, isAdmin, publishRequest);
adminRoute.post("/design-requests/:id/reject", varify, isAdmin, rejectRequest);

export default adminRoute;