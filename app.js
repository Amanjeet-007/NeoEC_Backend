import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

// Routes
import userRoutes from "./src/routes/userRoute.js";
import productRoutes from "./src/routes/productRoute.js";
import userProfileRoutes from "./src/routes/userProfileRoute.js";
import cartRoutes from "./src/routes/cartRoute.js";
import wishlistRoutes from "./src/routes/wishlistRoute.js";
import orderRoutes from "./src/routes/orderRoute.js";
import sellerRoutes from "./src/routes/sellerRoute.js";
import storeRoutes from "./src/routes/storeRoute.js";
import couponRoutes from "./src/routes/couponRoute.js";
import adminRoute from "./src/routes/adminRoute.js";
import { errorHandler } from "./src/middleware/errorMiddleware.js";

const app = express();

app.set("trust proxy", 1);

// Dual-way CORS: Handles development and deployed URLs
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://neoecommerce.vercel.app",
  "https://neoec-backend.onrender.com",
];

const envOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : []),
].filter(Boolean);

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);

      // Check explicit allowed list
      if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes("*")) {
        return callback(null, true);
      }

      // Everything below is for local development only. In production only the origins listed in
      // CLIENT_URL / ALLOWED_ORIGINS may call the API with credentials.
      if (process.env.NODE_ENV === "production") {
        return callback(null, false);
      }

      // Allow local network IP testing (e.g. testing from mobile device on same WiFi)
      if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      // Development: stay permissive so test setups are not blocked
      callback(null, true);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Health check endpoint
app.get("/", (req, res) => {
  res.json({
    status: "online",
    name: "NEO E-Commerce & Marketplace API",
    version: "2.0.0",
    theme: "Fiery Crimson, Burnt Gold & Retro Ice",
    serverTime: new Date().toISOString(),
  });
});

// Mounted Routes
app.use("/api", userRoutes); // Auth, registration, OTP, me
app.use("/api/products", productRoutes); // Catalog, seller products, reviews
app.use("/api/user", userProfileRoutes); // Profile, addresses
app.use("/api/cart", cartRoutes); // Shopping cart
app.use("/api/wishlist", wishlistRoutes); // User wishlist
app.use("/api/user/order", orderRoutes); // Orders (legacy path)
app.use("/api/orders", orderRoutes); // Orders (standard path)
app.use("/api/store", storeRoutes); // Public seller storefronts
app.use("/api/seller", sellerRoutes); // Seller registration, analytics, orders
app.use("/api/coupons", couponRoutes); // Free coupon validator
app.use("/api/admin", adminRoute); // Admin dashboard & stats

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.originalUrl} not found`,
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;