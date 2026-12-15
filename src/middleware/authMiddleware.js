import jwt from "jsonwebtoken";
import { User } from "../model/userModel.js";

export const varify = async (req, res, next) => {
  try {
    let token = null;

    // 1. Check Bearer token in Authorization header (ideal for cross-origin SPA deployments)
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    // 2. Fallback to cookie
    else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Access token missing",
      });
    }

    const secret = process.env.JWT_SECRET || "neo_super_secret_jwt_key_2026";
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User session expired or user not found",
      });
    }

    req.user = user;
    req.userId = user._id;

    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

// Aliased helper for standard spelling
export const verify = varify;

export const isSeller = (req, res, next) => {
  if (!req.user || (req.user.role !== "seller" && req.user.role !== "admin")) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Seller or Admin access required",
    });
  }
  next();
};

export const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Administrator access required",
    });
  }
  next();
};

export default { varify, verify, isSeller, isAdmin };
