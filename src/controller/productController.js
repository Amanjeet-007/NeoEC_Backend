import mongoose from "mongoose";
import { Product } from "../model/productModel.js";
import { User } from "../model/userModel.js";
import { Review } from "../model/reviewModel.js";
import { toCoordinates } from "./sellerController.js";
import { Seller } from "../model/sellerModel.js";
import { uploadFile, deleteFile } from "../utils/imagekit.js";

// Sample high-quality seed products if database has no products yet
export const getSeedProducts = () => [
  {
    name: "Fiery Crimson Heritage Bomber Jacket",
    description: "Premium handcrafted insulated bomber jacket featuring fiery crimson water-repellent shell, burnt gold brass zippers, and retro ice satin quilted lining.",
    price: 3499,
    originalPrice: 4999,
    discountPercent: 30,
    stock: 24,
    category: "Men",
    brand: "NEO Atelier",
    isFeatured: true,
    rating: 4.9,
    numReviews: 48,
    colors: ["Fiery Crimson", "Burnt Gold", "Obsidian Black"],
    sizes: ["S", "M", "L", "XL"],
    features: ["Windproof Thermal Shell", "Burnt Gold Heavy Duty Zippers", "Retro Ice Quilted Interior"],
    images: [
      { name: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&q=80", fileId: "seed-1" },
      { name: "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=700&q=80", fileId: "seed-1b" }
    ],
  },
  {
    name: "Burnt Gold Chronograph Timepiece",
    description: "Architectural Swiss-grade quartz chronograph with sunburst burnt gold dial, sapphire crystal glass, and interchangeable retro ice Italian leather strap.",
    price: 6999,
    originalPrice: 9999,
    discountPercent: 30,
    stock: 15,
    category: "Watches",
    brand: "Chronos Gold",
    isFeatured: true,
    rating: 4.95,
    numReviews: 62,
    colors: ["Burnt Gold", "Vintage Bronze"],
    sizes: ["40mm", "42mm"],
    features: ["100m Water Resistant", "Scratch-proof Sapphire Glass", "5-Year Movement Warranty"],
    images: [
      { name: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=700&q=80", fileId: "seed-2" },
      { name: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=700&q=80", fileId: "seed-2b" }
    ],
  },
  {
    name: "Retro Ice Glacial Wireless ANC Headphones",
    description: "Next-gen studio headphones in frosty retro ice matte finish with 40dB active noise cancellation, 50-hour battery life, and spatial audio tuned by sound engineers.",
    price: 4999,
    originalPrice: 7499,
    discountPercent: 33,
    stock: 35,
    category: "Tech",
    brand: "SonicNeo",
    isFeatured: true,
    rating: 4.85,
    numReviews: 89,
    colors: ["Retro Ice Cyan", "Crimson Red", "Pure Matte White"],
    sizes: ["Universal Comfort Fit"],
    features: ["Hybrid Active Noise Cancellation", "50-Hour Playtime", "Fast Charge 10min = 5hrs"],
    images: [
      { name: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=80", fileId: "seed-3" },
      { name: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=700&q=80", fileId: "seed-3b" }
    ],
  },
  {
    name: "Silk Crimson Evening Wrap Dress",
    description: "Flowing pure mulberry silk dress dipped in fiery crimson with hand-embroidered burnt gold leaf hemline. Designed for grand galas and high-profile evenings.",
    price: 2899,
    originalPrice: 4200,
    discountPercent: 31,
    stock: 18,
    category: "Women",
    brand: "Aura Royale",
    isFeatured: true,
    rating: 4.88,
    numReviews: 35,
    colors: ["Fiery Crimson", "Burnt Gold", "Midnight Sapphire"],
    sizes: ["XS", "S", "M", "L"],
    features: ["100% Pure Mulberry Silk", "Breathable Natural Weave", "Handmade Embroidery"],
    images: [
      { name: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=700&q=80", fileId: "seed-4" },
    ],
  },
  {
    name: "Nordic Minimalist Ceramic Artisan Planter",
    description: "Hand-thrown stoneware ceramic vase set glazed in retro ice cyan with burnt gold reactive trim. Perfect centerpiece for designer homes.",
    price: 1299,
    originalPrice: 1899,
    discountPercent: 32,
    stock: 40,
    category: "Home",
    brand: "Artisan Living",
    isFeatured: false,
    rating: 4.75,
    numReviews: 21,
    colors: ["Retro Ice", "Crimson Terracotta"],
    sizes: ["Standard (8-inch)"],
    features: ["Handcrafted Stoneware", "Drainage Hole with Silicone Plug"],
    images: [
      { name: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=700&q=80", fileId: "seed-5" },
    ],
  },
  {
    name: "Cyber Crimson Mechanical Keyboard (Hot-Swap)",
    description: "Compact 75% mechanical gaming keyboard with custom lubricated switches, fiery crimson aluminum top plate, burnt gold accent knob, and retro ice RGB underglow.",
    price: 5499,
    originalPrice: 7999,
    discountPercent: 31,
    stock: 19,
    category: "Tech",
    brand: "NeoKeyboards",
    isFeatured: true,
    rating: 4.92,
    numReviews: 73,
    colors: ["Crimson & Gold", "Retro Ice Frosted"],
    sizes: ["75% Layout"],
    features: ["Gasket Mounted Flex Cut", "Tri-Mode Wireless Bluetooth 5.2/2.4G", "Hot-Swappable PCB"],
    images: [
      { name: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=700&q=80", fileId: "seed-6" },
    ],
  },
  {
    name: "Organic Single-Estate Arabica Coffee Beans",
    description: "Artisan medium-dark roast coffee with rich notes of dark cocoa, roasted hazelnuts, and warm burnt caramel. Freshly roasted in small batches.",
    price: 749,
    originalPrice: 999,
    discountPercent: 25,
    stock: 50,
    category: "Grocery",
    brand: "RoastMasters",
    isFeatured: false,
    rating: 4.8,
    numReviews: 112,
    colors: ["Whole Bean", "Fine Ground"],
    sizes: ["250g", "500g", "1kg"],
    features: ["100% Certified Organic Arabica", "Nitrogen Flushed Valve Bag", "Single Origin Shade Grown"],
    images: [
      { name: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=700&q=80", fileId: "seed-7" },
    ],
  },
  {
    name: "Artisan Belgian Dark Truffle Box",
    description: "Decadent collection of 16 handcrafted chocolate truffles infused with Himalayan pink salt, burnt gold orange peel, and pure vanilla ganache.",
    price: 999,
    originalPrice: 1499,
    discountPercent: 33,
    stock: 30,
    category: "Cake",
    brand: "Chocolatier Neo",
    isFeatured: false,
    rating: 4.94,
    numReviews: 44,
    colors: ["Assorted Box of 16"],
    sizes: ["Standard Box"],
    features: ["Imported Belgian 70% Dark Cocoa", "Eggless & Pure Vegetarian", "Temperature Controlled Packing"],
    images: [
      { name: "https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=700&q=80", fileId: "seed-8" },
    ],
  }
];

// _id is the tie-breaker so paginated results never repeat or skip items
const SORTS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  rating: { rating: -1, _id: 1 },
  best_selling: { soldCount: -1, _id: 1 },
};
const pageNumber = (value) => Math.max(1, parseInt(value, 10) || 1);
const pageSize = (value, fallback) => Math.min(48, Math.max(1, parseInt(value, 10) || fallback));

// Get all products with filters & sorting
export async function getAllProducts(req, res) {
  try {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      rating,
      inStock,
      isFeatured,
      sort,
      search,
    } = req.query;
    const page = pageNumber(req.query.page);
    const limit = pageSize(req.query.limit, 24);

    const query = {};

    if (category && category !== "All") {
      query.category = { $regex: new RegExp(`^${category}$`, "i") };
    }

    if (brand) {
      query.brand = { $regex: new RegExp(brand, "i") };
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (rating) {
      query.rating = { $gte: Number(rating) };
    }

    if (inStock === "true") {
      query.stock = { $gt: 0 };
    }

    if (isFeatured === "true") {
      query.isFeatured = true;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
      ];
    }

    const sortObj = SORTS[sort] || { createdAt: -1, _id: 1 };
    const skip = (page - 1) * limit;

    let [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(limit),
      Product.countDocuments(query),
    ]);

    // If database is brand new and empty, seed high quality items on the fly
    if (products.length === 0 && total === 0 && !search && !category) {
      try {
        products = await Product.insertMany(getSeedProducts());
        total = products.length;
      } catch (seedErr) {
        console.log("Seed note:", seedErr.message);
      }
    }

    res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      products,
    });
  } catch (err) {
    console.error("getAllProducts error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
}

// Get seller products
export async function myProduct(req, res) {
  try {
    const userId = req.user._id || req.user.id;
    const products = await Product.find({ seller: userId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products: products || [],
    });
  } catch (err) {
    console.error("myProduct error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// Create product
export async function createProduct(req, res) {
  try {
    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId);

    const {
      name,
      description,
      price,
      originalPrice,
      discountPercent,
      brand,
      stock,
      category,
      isFeatured,
      colors,
      sizes,
      features,
      imageUrl,
    } = req.body;

    if (!name || !price || !category) {
      return res.status(400).json({ success: false, message: "Name, price, and category are required" });
    }

    const images = [];

    // 1. Process uploaded files if any
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const uploaded = await uploadFile(file);
          if (uploaded?.url) {
            images.push({
              name: uploaded.url,
              fileId: uploaded.fileId || "",
            });
          }
        } catch (uploadErr) {
          console.warn("ImageKit upload bypassed, using base64 preview:", uploadErr.message);
          // Graceful fallback to buffer data URI so the seller creation NEVER fails
          const dataUri = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
          images.push({
            name: dataUri,
            fileId: "local-" + Date.now(),
          });
        }
      }
    }

    // 2. Allow imageUrl string fallback
    if (images.length === 0) {
      const fallbackUrl = imageUrl || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600";
      images.push({ name: fallbackUrl, fileId: "url-asset" });
    }

    const calculatedOrigPrice = originalPrice || Math.round(Number(price) * 1.25);
    const calculatedDiscount = discountPercent || Math.round(((calculatedOrigPrice - Number(price)) / calculatedOrigPrice) * 100);

    const newProduct = new Product({
      name: name.trim(),
      description: description || "Exclusive premium product crafted for the NEO marketplace.",
      price: Number(price),
      originalPrice: calculatedOrigPrice,
      discountPercent: calculatedDiscount,
      brand: brand || "NEO Marketplace",
      stock: Number(stock) || 15,
      category: category.trim(),
      isFeatured: isFeatured === true || isFeatured === "true",
      images,
      colors: Array.isArray(colors) ? colors : (typeof colors === "string" ? colors.split(",") : ["Crimson", "Burnt Gold", "Retro Ice"]),
      sizes: Array.isArray(sizes) ? sizes : (typeof sizes === "string" ? sizes.split(",") : ["S", "M", "L"]),
      features: Array.isArray(features) ? features : ["Original & Quality Assured", "7-Day Easy Returns"],
      seller: userId,
    });

    await newProduct.save();

    if (user) {
      user.products = user.products || [];
      user.products.push(newProduct._id);
      if (user.role !== "seller") {
        user.role = "seller"; // Auto-promote to seller upon publishing
      }
      await user.save();
    }

    return res.status(201).json({
      success: true,
      message: "Product published successfully!",
      product: newProduct,
    });
  } catch (err) {
    console.error("Create Product Error:", err);
    res.status(500).json({ success: false, message: "Create product failed: " + err.message });
  }
}

// Edit product
export async function editProduct(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // Verify ownership
    if (product.seller && product.seller.toString() !== userId.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized to edit this product" });
    }

    const updated = await Product.findByIdAndUpdate(id, { $set: req.body }, { new: true });

    res.json({ success: true, message: "Product updated successfully", product: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Update failed: " + err.message });
  }
}

// Delete product
export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (product.seller && product.seller.toString() !== userId.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized to delete this product" });
    }

    if (product.images) {
      for (const img of product.images) {
        if (img.fileId && !img.fileId.startsWith("seed") && !img.fileId.startsWith("local")) {
          try {
            await deleteFile(img.fileId);
          } catch (e) {
            // ignore
          }
        }
      }
    }

    await Product.findByIdAndDelete(id);

    // Remove from seller's products array
    await User.findByIdAndUpdate(userId, { $pull: { products: id } });

    res.json({ success: true, message: "Product deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Delete failed: " + err.message });
  }
}

// Get product details
export async function productDetail(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    const found = await Product.findById(id);

    if (!found) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // Public page: never expose who the seller is (name, email, phone, id). Buyers learn the shop
    // only after they order from it, or by arriving through that shop's own store link.
    const details = found.toObject();
    details.seller = undefined;
    details.isVerifiedMerchant = Boolean(
      found.seller && (await Seller.exists({ user: found.seller, status: "approved" }))
    );

    // Fetch real customer reviews, and the star counts over all of them (not just the ones shown)
    const [reviews, counts] = await Promise.all([
      Review.find({ product: id }).sort({ createdAt: -1 }).limit(10),
      Review.aggregate([{ $match: { product: found._id } }, { $group: { _id: "$rating", n: { $sum: 1 } } }]),
    ]);
    const ratingBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const c of counts) if (ratingBreakdown[c._id] != null) ratingBreakdown[c._id] = c.n;

    return res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      info: details,
      product: details,
      reviews,
      ratingBreakdown,
    });
  } catch (err) {
    console.error("productDetail error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch product details" });
  }
}

// Search suggestions
export async function searchProduct(req, res) {
  try {
    const query = req.query.q?.trim();
    if (!query) {
      return res.status(200).json({ suggestions: [] });
    }

    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const suggestions = await Product.find({
      $or: [{ name: regex }, { category: regex }, { brand: regex }],
    })
      .select("name price category images")
      .limit(6)
      .lean();

    return res.status(200).json({ suggestions });
  } catch (error) {
    console.error("searchProduct error:", error);
    return res.status(500).json({ message: "Search suggestion failed" });
  }
}

// Search results
// Straight-line (haversine) distance in km between the buyer and a shop, computed in MongoDB.
const distanceKmExpr = (lat, lng) => ({
  $let: {
    vars: {
      lat1: { $degreesToRadians: lat },
      lat2: { $degreesToRadians: { $arrayElemAt: ["$_shop.location.coordinates", 1] } },
      dLat: {
        $degreesToRadians: { $subtract: [{ $arrayElemAt: ["$_shop.location.coordinates", 1] }, lat] },
      },
      dLng: {
        $degreesToRadians: { $subtract: [{ $arrayElemAt: ["$_shop.location.coordinates", 0] }, lng] },
      },
    },
    in: {
      $multiply: [
        12742,
        {
          $asin: {
            $sqrt: {
              $add: [
                { $pow: [{ $sin: { $divide: ["$$dLat", 2] } }, 2] },
                {
                  $multiply: [
                    { $cos: "$$lat1" },
                    { $cos: "$$lat2" },
                    { $pow: [{ $sin: { $divide: ["$$dLng", 2] } }, 2] },
                  ],
                },
              ],
            },
          },
        },
      ],
    },
  },
});

// Search results annotated with each shop's distance from the buyer. Only the distance is sent, never
// the shop's name, label or coordinates. It is rounded UP to the next 0.5 km so that several searches from
// different spots cannot be combined to pin down where a shop is.
// Products whose shop has no saved location (or no shop at all) get no distance and sort last.
async function searchWithDistance({ query, lat, lng, sort, skip, limit, maxKm }) {
  const sortStage =
    sort === "nearest"
      ? { _hasDistance: -1, distanceKm: 1, _id: 1 }
      : SORTS[sort] || { createdAt: -1, _id: 1 };

  const withDistance = [
    { $match: query },
    {
      $lookup: {
        from: "sellers",
        localField: "seller",
        foreignField: "user",
        pipeline: [{ $project: { location: 1 } }],
        as: "_shop",
      },
    },
    { $addFields: { _shop: { $first: "$_shop" } } },
    {
      $addFields: {
        _hasDistance: {
          $cond: [{ $eq: [{ $size: { $ifNull: ["$_shop.location.coordinates", []] } }, 2] }, 1, 0],
        },
      },
    },
    {
      $addFields: {
        distanceKm: {
          $cond: [
            { $eq: ["$_hasDistance", 1] },
            { $max: [0.5, { $divide: [{ $ceil: { $multiply: [distanceKmExpr(lat, lng), 2] } }, 2] }] },
            null,
          ],
        },
      },
    },
    ...(maxKm ? [{ $match: { _hasDistance: 1, distanceKm: { $lte: maxKm } } }] : []),
  ];

  const [out] = await Product.aggregate([
    ...withDistance,
    {
      $facet: {
        items: [{ $sort: sortStage }, { $skip: skip }, { $limit: limit }, { $project: { _shop: 0, _hasDistance: 0, seller: 0 } }],
        total: [{ $count: "n" }],
      },
    },
  ]);
  return { products: out?.items || [], total: out?.total?.[0]?.n || 0 };
}

export async function searchresult(req, res) {
  try {
    const { productname } = req.params;
    const page = pageNumber(req.query.page);
    const limit = pageSize(req.query.limit, 16);
    const skip = (page - 1) * limit;

    const regex = new RegExp(productname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const query = {
      $and: [{ $or: [{ name: regex }, { description: regex }, { category: regex }, { brand: regex }] }],
    };

    // Optional filters (all validated; anything unexpected is ignored)
    const { minPrice, maxPrice, inStock, cat, km } = req.query;
    const price = {};
    if (Number.isFinite(Number(minPrice)) && minPrice !== undefined && minPrice !== "") price.$gte = Number(minPrice);
    if (Number.isFinite(Number(maxPrice)) && maxPrice !== undefined && maxPrice !== "") price.$lte = Number(maxPrice);
    if (Object.keys(price).length) query.$and.push({ price });
    if (inStock === "true") query.$and.push({ stock: { $gt: 0 } });
    const cats = typeof cat === "string" ? cat.split(",").map((c) => c.trim()).filter(Boolean).slice(0, 10) : [];
    if (cats.length) {
      query.$and.push({ category: { $in: cats.map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) } });
    }
    const maxKm = [2, 5, 10, 25].includes(Number(km)) ? Number(km) : 0;

    // Distance is opt-in: only computed when the buyer's coordinates are sent.
    const here = toCoordinates(req.query.lat, req.query.lng);

    let products, total;
    if (here) {
      ({ products, total } = await searchWithDistance({ query, lat: here[1], lng: here[0], sort: req.query.sort, skip, limit, maxKm }));
    } else {
      [products, total] = await Promise.all([
        Product.find(query).sort(SORTS[req.query.sort] || { createdAt: -1, _id: 1 }).skip(skip).limit(limit).select("-seller").lean(),
        Product.countDocuments(query),
      ]);
    }

    if (req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { recentSearches: { keyword: productname } },
      });
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          recentSearches: {
            $each: [{ keyword: productname, searchedAt: new Date() }],
            $position: 0,
            $slice: 10,
          },
        },
      });
    }

    return res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      products,
    });
  } catch (error) {
    console.error("searchresult error:", error);
    return res.status(500).json({ message: "Search result failed" });
  }
}

// Recent searches
export async function getRecentSearches(req, res) {
  try {
    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId).select("recentSearches").lean();

    return res.status(200).json({
      recentSearches: user?.recentSearches || [],
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to get searches" });
  }
}

// Add a Product Review
export async function addProductReview(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const { rating, title, comment } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: "Rating and review comment are required" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const review = await Review.create({
      user: userId,
      userName: req.user.name || "Verified Shopper",
      product: id,
      rating: Number(rating),
      title: title || "Customer Feedback",
      comment,
      isVerifiedPurchase: true,
    });

    // Update product average rating
    const allReviews = await Review.find({ product: id });
    const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    product.rating = Number(avg.toFixed(1));
    product.numReviews = allReviews.length;
    await product.save();

    res.status(201).json({
      success: true,
      message: "Review submitted successfully!",
      review,
      averageRating: product.rating,
      numReviews: product.numReviews,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Review submission failed: " + err.message });
  }
}

export default {
  getAllProducts,
  myProduct,
  createProduct,
  editProduct,
  deleteProduct,
  productDetail,
  searchProduct,
  searchresult,
  getRecentSearches,
  addProductReview,
};
