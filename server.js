const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
require('dotenv').config();

const app = express();

app.use(express.json());
app.use(cors());

let db;

async function connectDB() {
    try {
        db = await open({
            filename: './database.sqlite',
            driver: sqlite3.Database
        });
        
        // Create users table
        await db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Create orders table
        await db.exec(`
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                product TEXT,
                amount INTEGER,
                ton_amount REAL,
                order_id TEXT UNIQUE,
                status TEXT DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        console.log("✅ Database connected (SQLite)");
        console.log("✅ Tables ready");
        
    } catch (error) {
        console.log("❌ Database error:", error.message);
    }
}

connectDB();

// Test API
app.get('/api/test', (req, res) => {
    res.json({ success: true, message: "Server is working!" });
});

// Get TON price
app.get('/api/price', (req, res) => {
    res.json({ success: true, price: 5.5 });
});

// Create stars order
app.post('/api/order/stars', async (req, res) => {
    const { user_id, recipient, amount, ton_amount } = req.body;
    
    if (!user_id || !recipient || !amount) {
        return res.json({ success: false, message: "Missing data" });
    }
    
    const orderId = "STAR_" + Date.now() + "_" + user_id;
    
    try {
        await db.run(
            "INSERT INTO orders (user_id, product, amount, ton_amount, order_id) VALUES (?, ?, ?, ?, ?)",
            [user_id, "stars", amount, ton_amount, orderId]
        );
        
        res.json({ 
            success: true, 
            message: "Order created", 
            data: { order_id: orderId, ton_amount: ton_amount }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Database error" });
    }
});

// Check payment status
app.get('/api/order/check-payment/:order_id', async (req, res) => {
    const { order_id } = req.params;
    
    try {
        const order = await db.get(
            "SELECT * FROM orders WHERE order_id = ?",
            [order_id]
        );
        
        if (!order) {
            return res.json({ success: false, message: "Order not found" });
        }
        
        res.json({ 
            success: true, 
            data: { status: order.status }
        });
    } catch (error) {
        res.json({ success: false, message: "Error" });
    }
});

// Get user orders
app.get('/api/orders/:user_id', async (req, res) => {
    try {
        const orders = await db.all(
            "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
            [req.params.user_id]
        );
        
        res.json({ success: true, data: { stars: orders, premium: [] } });
    } catch (error) {
        res.json({ success: false, message: "Error" });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: "Server is running" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});