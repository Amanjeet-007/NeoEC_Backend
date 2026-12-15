import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";

// Add to Cart
export const addToCart = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { id: productId, quantity = 1 } = req.body;

    const qty = Math.max(1, Number(quantity) || 1);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (product.stock < 1) {
      return res.status(400).json({ success: false, message: "Product is out of stock" });
    }

    // Check if seller owns the product
    if (user.role === "seller" && product.seller && product.seller.equals(userId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot purchase your own product",
      });
    }

    // Check if product is already in cart
    const existingItemIndex = user.cart.findIndex(
      (item) => item.product && item.product.toString() === productId.toString()
    );

    if (existingItemIndex > -1) {
      user.cart[existingItemIndex].quantity += qty;
    } else {
      user.cart.push({
        product: productId,
        quantity: qty,
      });
    }

    await user.save();

    // Populate for clean response
    await user.populate("cart.product");

    const formattedCart = user.cart
      .filter((item) => item.product)
      .map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        price: item.product.price,
        image: item.product.images?.[0]?.name || "",
        quantity: item.quantity,
        stock: item.product.stock,
        subtotal: item.quantity * item.product.price,
      }));

    const totalPrice = formattedCart.reduce((sum, item) => sum + item.subtotal, 0);

    return res.status(200).json({
      success: true,
      message: "Product added to cart",
      data: {
        items: formattedCart,
        totalItems: formattedCart.length,
        totalPrice,
      },
    });
  } catch (err) {
    console.error("addToCart error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add product to cart",
    });
  }
};

// Get Cart
export const getCart = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    const user = await User.findById(userId).populate("cart.product");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const cartItems = (user.cart || [])
      .filter((item) => item.product)
      .map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        price: item.product.price,
        originalPrice: item.product.originalPrice || Math.round(item.product.price * 1.25),
        discountPercent: item.product.discountPercent || 20,
        image: item.product.images?.[0]?.name || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
        quantity: item.quantity,
        stock: item.product.stock,
        category: item.product.category,
        subtotal: item.quantity * item.product.price,
      }));

    const totalPrice = cartItems.reduce((acc, item) => acc + item.subtotal, 0);

    res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: {
        items: cartItems,
        totalItems: cartItems.length,
        totalPrice,
      },
    });
  } catch (err) {
    console.error("getCart error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
    });
  }
};

// Update item quantity
export const updateCartQuantity = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { id: productId, quantity } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const item = user.cart.find(
      (item) => item.product && item.product.toString() === productId.toString()
    );

    if (!item) {
      return res.status(404).json({ success: false, message: "Item not in cart" });
    }

    const newQty = Number(quantity);
    if (newQty <= 0) {
      user.cart = user.cart.filter(
        (item) => item.product && item.product.toString() !== productId.toString()
      );
    } else {
      item.quantity = newQty;
    }

    await user.save();
    return getCart(req, res);
  } catch (err) {
    console.error("updateCartQuantity error:", err);
    res.status(500).json({ success: false, message: "Failed to update quantity" });
  }
};

// Remove Item from Cart
export const removeFromCart = async (req, res) => {
  try {
    const productId = req.params.id || req.body.id;
    const userId = req.user._id || req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.cart = user.cart.filter(
      (item) => item.product && item.product.toString() !== productId.toString()
    );

    await user.save();

    res.json({
      success: true,
      message: "Product removed from cart",
      cartCount: user.cart.length,
    });
  } catch (error) {
    console.error("removeFromCart error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Clear entire cart
export const clearCart = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    await User.findByIdAndUpdate(userId, { $set: { cart: [] } });

    res.json({
      success: true,
      message: "Cart cleared successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to clear cart" });
  }
};

export default { addToCart, getCart, updateCartQuantity, removeFromCart, clearCart };
