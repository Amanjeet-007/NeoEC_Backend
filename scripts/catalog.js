// Demo catalog: made-up brands and original copy, photos from Unsplash.
// Row: [name, subCategory, brand, price, originalPrice, unsplashId, description, tags]
export const CATALOG = {
  Men: {
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "White", "Navy"],
    features: ["Everyday comfort fit", "Machine washable"],
    items: [
      ["Classic Cotton Crew T-Shirt", "T-Shirts", "Northline", 499, 799, "1521572163474-6864f9cf17ab", "Soft combed-cotton tee with a clean crew neck that holds its shape wash after wash.", ["casual", "cotton", "summer"]],
      ["Pullover Fleece Hoodie", "Hoodies", "Northline", 1299, 1999, "1556821840-3a63f95609a7", "Brushed fleece hoodie with a roomy hood and kangaroo pocket for cool evenings.", ["casual", "winter", "streetwear"]],
      ["Chambray Print Casual Shirt", "Shirts", "Indigo Row", 999, 1599, "1596755094514-f87e34085b2c", "Lightweight chambray shirt with a fine all-over print and roll-up sleeves.", ["casual", "cotton", "summer"]],
      ["Slim Fit Formal Shirt", "Shirts", "Regent & Co", 1199, 1899, "1602810318383-e386cc2a3ccf", "Crisp slim-fit shirt with a structured collar, made for long office days.", ["formal", "office", "cotton"]],
      ["Windowpane Check Three-Piece Suit", "Suits", "Regent & Co", 6499, 9999, "1594938298603-c8148c4dae35", "Tailored navy check suit with jacket, waistcoat and trousers.", ["formal", "wedding", "office"]],
      ["Straight Fit Corduroy Trousers", "Trousers", "Indigo Row", 1399, 2199, "1624378439575-d8705ad7ae80", "Mid-weight corduroy trousers with a straight leg and five-pocket styling.", ["casual", "winter"]],
    ],
  },
  Women: {
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["Red", "White", "Navy"],
    features: ["Flattering fit", "Gentle wash recommended"],
    items: [
      ["Flared Satin Maxi Dress", "Dresses", "Aura Royale", 2499, 3999, "1595777457583-95e059d581b8", "Floor-sweeping flared dress with a fluid satin finish for evenings out.", ["party", "evening", "dress"]],
      ["Printed Belted Midi Dress", "Dresses", "Meera Studio", 1799, 2799, "1572804013309-59a88b7e92f1", "Bright printed midi dress with a cinched belt and swing skirt.", ["party", "casual", "dress"]],
      ["Embroidered Tie-Front Blouse", "Tops", "Meera Studio", 899, 1499, "1564257631407-4deb1f99d992", "Airy white blouse with floral embroidery and a knotted hem.", ["casual", "summer", "cotton"]],
      ["Distressed Boyfriend Jeans", "Jeans", "Indigo Row", 1599, 2499, "1541099649105-f69ad21f3246", "Relaxed denim with ripped details and patch accents.", ["casual", "denim", "streetwear"]],
      ["Zari Border Silk-Blend Saree", "Sarees", "Meera Studio", 3299, 5499, "1610030469983-98e550d6193c", "Deep-toned silk-blend saree with a woven golden border and matching blouse piece.", ["ethnic", "wedding", "festive"]],
      ["Floral Pointed Heels", "Footwear", "Aura Royale", 1899, 2999, "1543163521-1bf539c55dd2", "Pointed-toe stilettos in a vivid floral print with a cushioned insole.", ["party", "footwear", "evening"]],
    ],
  },
  Tech: {
    sizes: ["Standard"],
    colors: ["Black", "Silver"],
    features: ["USB-C ready", "Compact design"],
    items: [
      ["AeroBook 14 Slim Laptop", "Laptops", "Voltix", 54999, 64999, "1496181133206-80ce9b88a853", "Thin 14-inch laptop for study and office work with all-day battery life.", ["work", "study", "computer"]],
      ["Silent Wireless Mouse", "Accessories", "Voltix", 699, 1199, "1527864550417-7fd91fc51a46", "Contoured 2.4 GHz mouse with quiet clicks and adjustable DPI.", ["work", "computer", "wireless"]],
      ["Retro Compact Keyboard", "Accessories", "NeoKeyboards", 3499, 4999, "1625948515291-69613efd103f", "Compact mechanical keyboard with vintage cream keycaps.", ["work", "computer", "gaming"]],
      ["BassDrop Over-Ear Headphones", "Audio", "SonicNeo", 2999, 4999, "1585298723682-7115561c51b7", "Wireless over-ear headphones with deep bass and soft memory-foam cushions.", ["audio", "wireless", "music"]],
      ["Studio Wired Headphones", "Audio", "SonicNeo", 1499, 2299, "1583394838336-acd977736f90", "Wired headphones with balanced sound and a foldable headband.", ["audio", "music", "study"]],
      ["PulsePods True Wireless Earbuds", "Audio", "SonicNeo", 1999, 3499, "1606220945770-b5b6c2c55bf1", "Pocketable earbuds with a charging case and clear call microphones.", ["audio", "wireless", "music"]],
    ],
  },
  Watches: {
    sizes: ["40mm", "42mm"],
    colors: ["Black", "Silver", "Brown"],
    features: ["Splash resistant", "Gift box included"],
    items: [
      ["Pebble Minimal Smartwatch", "Smartwatches", "Voltix", 2499, 3999, "1523275335684-37898b6baf30", "Round smartwatch with a clean dial, activity tracking and a soft silicone strap.", ["smart", "fitness", "minimal"]],
      ["Summit Leather Strap Watch", "Analog", "Meridian", 2199, 3299, "1495856458515-0637185db551", "Rugged field watch with a tan leather strap and easy-read dial.", ["analog", "leather", "outdoor"]],
      ["Heritage Pocket Watch", "Pocket Watches", "Meridian", 3999, 5499, "1509048191080-d2984bad6ae5", "Vintage-style pocket watch with Roman numerals and a chain.", ["analog", "vintage", "gift"]],
      ["Midnight Classic Watch", "Analog", "Chronos Gold", 4499, 6499, "1612817159949-195b6eb9e31a", "All-black dress watch with a stitched leather strap.", ["analog", "leather", "formal"]],
      ["Azure Dial Dress Watch", "Analog", "Chronos Gold", 5299, 7999, "1619134778706-7015533a6150", "Sunburst blue dial in a polished case with a deep blue strap.", ["analog", "formal", "gift"]],
      ["Horizon Slate Watch", "Analog", "Meridian", 1799, 2799, "1533139502658-0198f920d8e8", "Slim everyday watch with a slate-blue dial and black strap.", ["analog", "minimal", "casual"]],
    ],
  },
  Home: {
    sizes: ["Standard"],
    colors: ["Natural", "White", "Grey"],
    features: ["Easy to maintain", "Suits modern interiors"],
    items: [
      ["Industrial Floor Lamp", "Lighting", "Artisan Living", 2299, 3499, "1507473885765-e6ed057f782c", "Matte grey floor lamp with an adjustable metal shade.", ["lighting", "decor", "study"]],
      ["Emerald Three-Seater Sofa", "Furniture", "Oakline", 24999, 34999, "1555041469-a586c61ea9bc", "Deep green fabric sofa on solid wooden legs, seating three.", ["furniture", "living-room"]],
      ["Cloud Soft Bed Pillow", "Bedding", "Oakline", 599, 999, "1584100936595-c0654b55a2e2", "Plump microfibre pillow with a breathable cotton cover.", ["bedroom", "comfort"]],
      ["Warm Glow Scented Candle", "Decor", "Artisan Living", 449, 699, "1603006905003-be475563bc59", "Hand-poured candle in a smoked glass jar with a gentle vanilla scent.", ["decor", "gift", "living-room"]],
      ["Minimal Wall Clock", "Decor", "Oakline", 899, 1399, "1563861826100-9cb868fdbe1c", "Silent-sweep wall clock with bold numerals and a slim black frame.", ["decor", "minimal", "study"]],
      ["Gallery Wall Frame Set", "Decor", "Artisan Living", 1599, 2499, "1513519245088-0e12902e5a38", "Mixed-size photo frames for building a gallery wall.", ["decor", "gift", "living-room"]],
    ],
  },
  Grocery: {
    sizes: ["500g", "1kg"],
    colors: [],
    features: ["Sealed for freshness", "Store in a cool, dry place"],
    items: [
      ["Extra Virgin Olive Oil", "Oils", "Green Basket", 649, 849, "1474979266404-7eaacbcd87c5", "Cold-extracted olive oil for dressings and light cooking.", ["cooking", "healthy"]],
      ["Premium Whole Almonds", "Dry Fruits", "Green Basket", 549, 749, "1508061253366-f7da158b6d46", "Crunchy whole almonds, cleaned and sorted.", ["healthy", "snack", "gift"]],
      ["Aged Basmati Rice", "Staples", "Harvest Farm", 199, 260, "1586201375761-83865001e31c", "Long-grain aged basmati that cooks up fluffy and separate.", ["cooking", "staple"]],
      ["Whole Spice Collection", "Spices", "Harvest Farm", 399, 599, "1596040033229-a9821ebd058d", "Assortment of whole spices for everyday Indian cooking.", ["cooking", "spice", "gift"]],
      ["Durum Wheat Spaghetti", "Pasta", "Green Basket", 149, 199, "1551462147-ff29053bfc14", "Bronze-cut durum wheat pasta that holds sauce well.", ["cooking", "staple"]],
      ["Butter Choco-Chip Cookies", "Snacks", "Harvest Farm", 179, 240, "1544787219-7f47ccb76574", "Crisp butter cookies with chocolate chips, ideal with tea.", ["snack", "sweet", "tea-time"]],
    ],
  },
  Cake: {
    sizes: ["500g", "1kg"],
    colors: [],
    features: ["Baked fresh to order", "Keep refrigerated"],
    items: [
      ["Chocolate Drip Truffle Cake", "Birthday Cakes", "Sweet Crumb", 899, 1199, "1578985545062-69928b1d9587", "Rich chocolate sponge layered with truffle and finished with a glossy drip.", ["chocolate", "birthday", "sweet"]],
      ["Fresh Berry Tier Cake", "Celebration Cakes", "Sweet Crumb", 2499, 2999, "1535141192574-5d4897c12636", "Tiered cream cake crowned with strawberries and blueberries.", ["fruit", "wedding", "birthday"]],
      ["Raspberry Cream Slice Cake", "Pastries", "Sweet Crumb", 749, 949, "1565958011703-44f9829ba187", "Light sponge with vanilla cream and fresh raspberries.", ["fruit", "sweet", "tea-time"]],
      ["Blueberry Baked Cheesecake", "Cheesecakes", "Maison Neo", 999, 1299, "1533134242443-d4fd215305ad", "Creamy baked cheesecake on a biscuit base with blueberry topping.", ["fruit", "sweet", "birthday"]],
      ["Party Sprinkle Cupcakes (Box of 6)", "Cupcakes", "Maison Neo", 449, 599, "1486427944299-d1955d23e34d", "Six vanilla cupcakes with swirled frosting and sprinkles.", ["birthday", "sweet", "gift"]],
      ["Fudge Walnut Brownies", "Brownies", "Maison Neo", 399, 549, "1606313564200-e75d5e30476c", "Dense, fudgy chocolate brownies.", ["chocolate", "snack", "sweet"]],
    ],
  },
};

const GROCERY_SIZES = { "Extra Virgin Olive Oil": ["500ml", "1L"] };

export const buildProducts = () =>
  Object.entries(CATALOG).flatMap(([category, { sizes, colors, features, items }]) =>
    items.map(([name, subCategory, brand, price, originalPrice, image, description, tags], i) => ({
      name,
      description,
      price,
      originalPrice,
      discountPercent: Math.round(((originalPrice - price) / originalPrice) * 100),
      stock: 12 + ((i * 7) % 30),
      category,
      subCategory,
      tags,
      brand,
      images: [{ name: `https://images.unsplash.com/photo-${image}?w=700&q=80`, fileId: `seed-catalog-${image}` }],
      colors,
      sizes: GROCERY_SIZES[name] || (name.includes("Cupcakes") ? ["Box of 6"] : sizes),
      features,
      // No invented ratings: these start at zero until real reviews arrive.
      rating: 0,
      numReviews: 0,
      isFeatured: i === 0,
    }))
  );
