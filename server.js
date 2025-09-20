// server.js
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const multer = require("multer");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET;
// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// Database setup
const db = new sqlite3.Database("database.sqlite", (err) => {
  if (err) console.error(err);
  else console.log("✅ SQLite connected");
});

// Create tables
db.serialize(() => {
  db.run(
    "CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, category TEXT, price REAL, description TEXT, image TEXT)"
  );
  db.run(
    "CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customerName TEXT, phone TEXT, address TEXT, payment TEXT, total REAL, items TEXT, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP)"
  );
});

// Multer setup (file uploads)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// Auth middleware
function authenticateToken(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  jwt.verify(token, SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Forbidden" });
    req.user = user;
    next();
  });
}

// Admin login
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  if (
    username === process.env.ADMIN_USER &&
    password === process.env.ADMIN_PASS
  ) {
    const token = jwt.sign({ username }, SECRET, { expiresIn: "2h" });
    res.json({ token });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

// Get products
app.get("/api/products", (req, res) => {
  db.all("SELECT * FROM products", [], (err, rows) => {
    if (err) return res.status(500).json(err);
    res.json(rows);
  });
});

// Add product
app.post("/api/products", authenticateToken, upload.single("image"), (req, res) => {
  const { name, category, price, description } = req.body;
  const image = req.file ? "/uploads/" + req.file.filename : null;
  db.run(
    "INSERT INTO products (name, category, price, description, image) VALUES (?, ?, ?, ?, ?)",
    [name, category, price, description, image],
    function (err) {
      if (err) return res.status(500).json(err);
      res.json({ id: this.lastID, name, category, price, description, image });
    }
  );
});

// Update product
app.put("/api/products/:id", authenticateToken, upload.single("image"), (req, res) => {
  const { id } = req.params;
  const { name, category, price, description } = req.body;
  const image = req.file ? "/uploads/" + req.file.filename : req.body.image;

  db.run(
    "UPDATE products SET name=?, category=?, price=?, description=?, image=? WHERE id=?",
    [name, category, price, description, image, id],
    function (err) {
      if (err) return res.status(500).json(err);
      res.json({ success: true });
    }
  );
});

// Delete product
app.delete("/api/products/:id", authenticateToken, (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM products WHERE id=?", [id], function (err) {
    if (err) return res.status(500).json(err);
    res.json({ success: true });
  });
});

// Place order
app.post("/api/orders", (req, res) => {
  const { customerName, phone, address, payment, total, items } = req.body;
  db.run(
    "INSERT INTO orders (customerName, phone, address, payment, total, items) VALUES (?, ?, ?, ?, ?, ?)",
    [customerName, phone, address, payment, total, JSON.stringify(items)],
    function (err) {
      if (err) return res.status(500).json(err);
      res.json({ id: this.lastID });
    }
  );
});

// Get orders (Admin only)
app.get("/api/orders", authenticateToken, (req, res) => {
  db.all("SELECT * FROM orders ORDER BY createdAt DESC", [], (err, rows) => {
    if (err) return res.status(500).json(err);
    res.json(rows);
  });
});

app.listen(PORT, () => {
    console.log("Server ab running hai on http://localhost:" + PORT);
});
