import { User } from "../model/userModel.js";

export const addToWishlist = async (req, res) => {
  try {
    const productId = req.body.productId || req.params.productId;
    const userId = req.user._id || req.user.id;

    if (!productId) {
      return res.status(400).json({ success: false, message: "Product ID required" });
    }

    await User.findByIdAndUpdate(userId, {
      $addToSet: { wishlist: productId },
    });

    res.json({ success: true, message: "Added to wishlist" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const productId = req.params.productId || req.body.productId;
    const userId = req.user._id || req.user.id;

    await User.findByIdAndUpdate(userId, {
      $pull: { wishlist: productId },
    });

    res.json({ success: true, message: "Removed from wishlist" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const productId = req.params.productId || req.body.productId;
    const userId = req.user._id || req.user.id;

    if (!productId) {
      return res.status(400).json({ success: false, message: "Product ID required" });
    }

    const user = await User.findById(userId);
    const exists = user.wishlist.some(
      (id) => id.toString() === productId.toString()
    );

    if (exists) {
      user.wishlist = user.wishlist.filter(
        (id) => id.toString() !== productId.toString()
      );
      await user.save();
      return res.json({
        success: true,
        inWishlist: false,
        message: "Removed from wishlist",
        wishlistCount: user.wishlist.length,
      });
    } else {
      user.wishlist.push(productId);
      await user.save();
      return res.json({
        success: true,
        inWishlist: true,
        message: "Added to wishlist",
        wishlistCount: user.wishlist.length,
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId).populate({
      path: "wishlist",
      select: "name price originalPrice discountPercent images rating category brand stock",
    });

    res.json({
      success: true,
      wishlist: user?.wishlist || [],
      count: user?.wishlist?.length || 0,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export default { addToWishlist, removeFromWishlist, toggleWishlist, getWishlist };
