const AVAILABLE_COUPONS = [
  {
    code: "NEO10",
    description: "10% Instant Discount on All Products",
    type: "percent",
    value: 10,
    minOrder: 299,
    maxDiscount: 500,
  },
  {
    code: "BURNTGOLD20",
    description: "20% Exclusive Burnt Gold Discount",
    type: "percent",
    value: 20,
    minOrder: 999,
    maxDiscount: 1000,
  },
  {
    code: "CRIMSON50",
    description: "Flat ₹50 Fiery Crimson Voucher",
    type: "flat",
    value: 50,
    minOrder: 499,
  },
  {
    code: "RETROICE",
    description: "Free Delivery on Any Order",
    type: "flat",
    value: 49,
    minOrder: 0,
  },
  {
    code: "FIRST50",
    description: "Welcome Deal: 50% Off (Max ₹200)",
    type: "percent",
    value: 50,
    minOrder: 399,
    maxDiscount: 200,
  },
];

export const validateCoupon = (req, res) => {
  try {
    const { code, subtotal = 0 } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: "Coupon code is required" });
    }

    const cleanCode = code.toUpperCase().trim();
    const coupon = AVAILABLE_COUPONS.find((c) => c.code === cleanCode);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired coupon code",
      });
    }

    const sub = Number(subtotal);
    if (sub < coupon.minOrder) {
      return res.status(400).json({
        success: false,
        message: `This coupon requires a minimum cart value of ₹${coupon.minOrder}`,
      });
    }

    let discount = 0;
    if (coupon.type === "percent") {
      discount = Math.round((sub * coupon.value) / 100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.value;
    }

    discount = Math.min(discount, sub);

    return res.json({
      success: true,
      message: `Coupon ${coupon.code} applied successfully!`,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountAmount: discount,
      },
      newSubtotal: sub - discount,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAvailableCoupons = (req, res) => {
  res.json({
    success: true,
    coupons: AVAILABLE_COUPONS,
  });
};

export default { validateCoupon, getAvailableCoupons };
