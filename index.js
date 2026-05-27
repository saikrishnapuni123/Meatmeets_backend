const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const admin = require("firebase-admin");
require("dotenv").config();

const app = express();
app.use(express.json());

admin.initializeApp({
  credential: admin.credential.cert(require("./firebase-service-account.json")),
});

let db;
MongoClient.connect(process.env.MONGO_URL).then((client) => {
  db = client.db("Meatmeets");
  console.log("MongoDB connected");
});

const auth = async (req, res, next) => {
  try {
    const h = req.headers.authorization;
    if (!h) return res.status(401).json({ message: "No token" });

    const token = h.split(" ")[1];
    const decoded = await admin.auth().verifyIdToken(token);

    req.user = {
      uid: decoded.uid,
      phone: decoded.phone_number || "",
      email: decoded.email || "",
    };

    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

/* TEST */
app.get("/", (req, res) => {
  res.json({ message: "MeatMeets API running" });
});
const products = [
  {
    name: "Mutton Curry Cut With Bone",
    category: "Mutton",
    price: 899,
    weight: "1 Kg",
    stock: 40,
    image:
      "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f",
    description:
      "Fresh curry cut pieces with bone.",
  },

  {
    name: "Boneless Mutton",
    category: "Mutton",
    price: 1199,
    weight: "1 Kg",
    stock: 30,
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947",
    description:
      "Premium tender boneless meat.",
  },

  {
    name: "Liver",
    category: "Mutton",
    price: 499,
    weight: "500 g",
    stock: 20,
    image:
      "https://images.unsplash.com/photo-1600891964092-4316c288032e",
    description:
      "Fresh liver cleaned and packed.",
  },

  {
    name: "Kidney",
    category: "Mutton",
    price: 349,
    weight: "500 g",
    stock: 18,
    image:
      "https://images.unsplash.com/photo-1600891963935-c1a6d2d2f4d2",
    description:
      "Fresh kidney hygienically packed.",
  },

  {
    name: "Heart",
    category: "Mutton",
    price: 399,
    weight: "500 g",
    stock: 15,
    image:
      "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba",
    description:
      "Fresh heart rich in protein.",
  },

  {
    name: "Brain",
    category: "Mutton",
    price: 299,
    weight: "2 Pieces",
    stock: 12,
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836",
    description:
      "Fresh brain cleaned and packed.",
  },

  {
    name: "Head",
    category: "Mutton",
    price: 799,
    weight: "1 Piece",
    stock: 10,
    image:
      "https://images.unsplash.com/photo-1551024601-bec78aea704b",
    description:
      "Whole fresh head cleaned properly.",
  },

  {
    name: "Legs",
    category: "Mutton",
    price: 599,
    weight: "4 Pieces",
    stock: 14,
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947",
    description:
      "Fresh legs ideal for soup and paya.",
  },

  {
    name: "Boti",
    category: "Mutton",
    price: 449,
    weight: "500 g",
    stock: 16,
    image:
      "https://images.unsplash.com/photo-1529694157871-4e9f7fc89d1d",
    description:
      "Fresh intestine boti cleaned hygienically.",
  },

  {
    name: "Mixed Mutton Pack",
    category: "Mutton",
    price: 999,
    weight: "1 Kg",
    stock: 25,
    image:
      "https://images.unsplash.com/photo-1600891964599-f61ba0e24092",
    description:
      "Mixed meat pack with bone and boneless pieces.",
  },

  {
    name: "Ribs",
    category: "Mutton",
    price: 899,
    weight: "1 Kg",
    stock: 20,
    image:
      "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba",
    description:
      "Fresh juicy ribs for grilling and curry.",
  },

  {
    name: "Mince",
    category: "Mutton",
    price: 699,
    weight: "500 g",
    stock: 22,
    image:
      "https://images.unsplash.com/photo-1603048297172-c92544798d5a",
    description:
      "Fresh minced keema.",
  },
];

app.post("/add", async (req, res) => {
  try {
    await db.collection("products").insertMany(products);

    res.json({
      message: "Products added successfully",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: "Failed to add products",
    });
  }
});

/* LOGIN / SIGNUP WITH FIREBASE OTP */
app.post("/auth/firebase", auth, async (req, res) => {
  const users = db.collection("users");

  let user = await users.findOne({ uid: req.user.uid });

  if (!user) {
    const newUser = {
      uid: req.user.uid,
      phone: req.user.phone,
      email: req.user.email,
      name: "",
      locations: [],
      createdAt: new Date(),
    };

    await users.insertOne(newUser);
    user = newUser;
  }

  res.json({ message: "Login success", user });
});

/* ADD / UPDATE USER DETAILS */
app.put("/user/details", auth, async (req, res) => {
  const { name, email, phone } = req.body;

  await db.collection("users").updateOne(
    { uid: req.user.uid },
    {
      $set: {
        name,
        email,
        phone,
        updatedAt: new Date(),
      },
    }
  );

  res.json({ message: "User details updated" });
});

/* PROFILE */
app.get("/profile", auth, async (req, res) => {
  const user = await db.collection("users").findOne({ uid: req.user.uid });
  res.json(user);
});

/* EDIT PROFILE */
app.put("/profile", auth, async (req, res) => {
  const { name, email, phone } = req.body;

  await db.collection("users").updateOne(
    { uid: req.user.uid },
    { $set: { name, email, phone, updatedAt: new Date() } }
  );

  res.json({ message: "Profile updated" });
});


app.get("/home", async (req, res) => {
  const products = await db.collection("products").find().limit(10).toArray();

  res.json({
    banners: [],
    categories: ["Mutton", "Chicken", "Fish"],
    products,
  });
});

/* ALL PRODUCTS */
app.get("/products", async (req, res) => {
  const { category, search } = req.query;

  const q = {};

  if (category) q.category = category;

  if (search) {
    q.name = { $regex: search, $options: "i" };
  }

  const products = await db.collection("products").find(q).toArray();
  res.json(products);
});


app.get("/products/:id", async (req, res) => {
  const product = await db
    .collection("products")
    .findOne({ _id: new ObjectId(req.params.id) });

  if (!product) return res.status(404).json({ message: "Product not found" });

  res.json(product);
});

/* ADD TO CART */
app.post("/cart", auth, async (req, res) => {
  const { productId, quantity } = req.body;

  const product = await db
    .collection("products")
    .findOne({ _id: new ObjectId(productId) });

  if (!product) return res.status(404).json({ message: "Product not found" });

  await db.collection("cart").updateOne(
    {
      uid: req.user.uid,
      productId: new ObjectId(productId),
    },
    {
      $set: {
        uid: req.user.uid,
        productId: new ObjectId(productId),
        product,
        quantity,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  res.json({ message: "Added to cart" });
});

/* CART DISPLAY */
app.get("/cart", auth, async (req, res) => {
  const cart = await db.collection("cart").find({ uid: req.user.uid }).toArray();

  const total = cart.reduce((sum, item) => {
    return sum + item.product.price * item.quantity;
  }, 0);

  res.json({ cart, total });
});

/* REMOVE PRODUCT FROM CART */
app.delete("/cart/:productId", auth, async (req, res) => {
  await db.collection("cart").deleteOne({
    uid: req.user.uid,
    productId: new ObjectId(req.params.productId),
  });

  res.json({ message: "Removed from cart" });
});

/* CLEAR CART */
app.delete("/cart", auth, async (req, res) => {
  await db.collection("cart").deleteMany({ uid: req.user.uid });
  res.json({ message: "Cart cleared" });
});

/* ADD LOCATION */
app.post("/locations", auth, async (req, res) => {
  const location = {
    _id: new ObjectId(),
    name: req.body.name,
    phone: req.body.phone,
    address: req.body.address,
    city: req.body.city,
    state: req.body.state,
    pincode: req.body.pincode,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
  };

  await db.collection("users").updateOne(
    { uid: req.user.uid },
    {
      $push: { locations: location },
    }
  );

  res.json({ message: "Location added", location });
});
/* GET ALL LOCATIONS */
app.get("/locations", auth, async (req, res) => {
  const user = await db.collection("users").findOne({
    uid: req.user.uid,
  });

  res.json(user.locations || []);
});
/* DELETE LOCATION */
app.delete("/locations/:locationId", auth, async (req, res) => {
  await db.collection("users").updateOne(
    { uid: req.user.uid },
    {
      $pull: {
        locations: { _id: new ObjectId(req.params.locationId) },
      },
    }
  );

  res.json({ message: "Location deleted" });
});

/* CHECKOUT */
app.post("/checkout", auth, async (req, res) => {
  const { locationId, paymentMethod } = req.body;

  const user = await db.collection("users").findOne({ uid: req.user.uid });
  const cart = await db.collection("cart").find({ uid: req.user.uid }).toArray();

  if (cart.length === 0) {
    return res.status(400).json({ message: "Cart is empty" });
  }

  const location = user.locations.find(
    (l) => l._id.toString() === locationId
  );

  if (!location) {
    return res.status(404).json({ message: "Location not found" });
  }

  const total = cart.reduce((sum, item) => {
    return sum + item.product.price * item.quantity;
  }, 0);

  const order = {
    uid: req.user.uid,
    user: {
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
    items: cart,
    location,
    paymentMethod,
    total,
    status: "placed",
    createdAt: new Date(),
  };

  const result = await db.collection("orders").insertOne(order);

  await db.collection("cart").deleteMany({ uid: req.user.uid });

  res.json({
    message: "Order placed",
    orderId: result.insertedId,
  });
});

/* USER ORDERS */
app.get("/orders", auth, async (req, res) => {
  const orders = await db
    .collection("orders")
    .find({ uid: req.user.uid })
    .sort({ createdAt: -1 })
    .toArray();

  res.json(orders);
});

app.listen(3000, () => {
  console.log("Connected to port 3000");
});