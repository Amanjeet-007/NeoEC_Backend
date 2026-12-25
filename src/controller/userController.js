import { User } from "../model/userModel.js";


// Get My Profile
export const getProfile = async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate("wishlist")
    .populate("orders");

  res.json({ success: true, user });
};

// Update Profile
export const updateProfile = async (req, res) => {
  // Only these fields may be changed here. role, email, password and so on are never taken from the request body.
  const ALLOWED = ["name", "phone", "address"];
  const updates = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => ALLOWED.includes(key)));
  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
  res.json({ success: true, user });
};
