import bcrypt from "bcryptjs";
import { User } from "../model/userModel.js";
import { generateToken } from "../utils/generateToken.js";


const isDemoEmail = (email) => {
  const e = (email || "").toLowerCase().trim();
  return e === "seller@test.com" || e === "buyer@test.com" || e === "demo.buyer@neoshop.com";
};

export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields: name, email, password",
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      // Nobody becomes a seller (or admin) by asking at sign-up. Sellers apply on /request and an admin approves them.
      role: "user",
    });

    const token = generateToken(user._id);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };

    return res
      .status(201)
      .cookie("token", token, cookieOptions)
      .json({
        success: true,
        message: "Real account created successfully in database!",
        token,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isDemo: false, // 100% Real account from MongoDB
          varified: user.varified,
          notification: user.notify || [],
          cartCount: user.cart?.length || 0,
          wishlistCount: user.wishlist?.length || 0,
        },
      });
  } catch (err) {
    console.error("Register Error:", err);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred during registration. Please try again.",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter both email and password",
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const isDemo = isDemoEmail(cleanEmail);

    let user = await User.findOne({ email: cleanEmail }).select("+password");

    // Auto-provision demo accounts in MongoDB if they don't exist yet
    if (!user && isDemo) {
      const isSeller = cleanEmail === "seller@test.com";
      const hashedPassword = await bcrypt.hash("demo123", 10);
      user = await User.create({
        name: isSeller ? "NEO Atelier (Demo Seller)" : "Amanjeet (Demo Shopper)",
        email: cleanEmail,
        password: hashedPassword,
        role: isSeller ? "seller" : "user",
        varified: true,
      });
    }

    if (!user) {
      await bcrypt.compare("dummy_pass", "$2a$10$wK1.V/f7J6P2M9x21hOye.cNuLzZtQGkJz");
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Check password (demo accounts accept "demo123" or their saved hash)
    let isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch && isDemo && password === "demo123") {
      isMatch = true;
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user._id);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };

    return res
      .status(200)
      .cookie("token", token, cookieOptions)
      .json({
        success: true,
        message: isDemo ? "Logged in with Demo Account" : "Logged in successfully!",
        token,
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isDemo, // Flags whether account is demo or real
          varified: user.varified,
          notification: user.notify || [],
          cartCount: user.cart?.length || 0,
          wishlistCount: user.wishlist?.length || 0,
        },
      });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred during login.",
    });
  }
};


export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password")
      .populate("wishlist", "name price images rating")
      .lean();

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const isDemo = isDemoEmail(user.email);

    res.json({
      success: true,
      user: {
        ...user,
        id: user._id,
        isDemo,
        cartCount: user.cart?.length || 0,
        wishlistCount: user.wishlist?.length || 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
