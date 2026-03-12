import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import fs from "fs";
import Stripe from "stripe";

const isStripeConfigured = process.env.STRIPE_SECRET_KEY && (process.env.STRIPE_SECRET_KEY.startsWith('sk_') || process.env.STRIPE_SECRET_KEY.startsWith('rk_'));
console.log(`Stripe configuration status: ${isStripeConfigured ? 'Configured' : 'NOT Configured (Using Mock Gateway)'}`);
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock', {
  apiVersion: '2024-06-20' as any,
});

const db = new Database("gyanhub.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT,
    is_premium INTEGER DEFAULT 0,
    subscription_plan TEXT DEFAULT 'free', -- 'free', 'monthly', 'yearly'
    subscription_expiry DATETIME,
    upload_count INTEGER DEFAULT 0,
    free_downloads_available INTEGER DEFAULT 0,
    storage_limit_mb INTEGER DEFAULT 100, -- Default 100MB for free users
    storage_used_mb REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS content (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    author TEXT,
    category TEXT,
    type TEXT, -- 'document', 'ebook', 'audiobook', 'magazine'
    description TEXT,
    thumbnail_url TEXT,
    file_url TEXT,
    file_size_mb REAL DEFAULT 0.5,
    is_premium_only INTEGER DEFAULT 0,
    uploaded_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(uploaded_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS storage_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    storage_used_mb REAL DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS user_downloads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    content_id INTEGER,
    method TEXT, -- 'payment', 'ads', 'credit'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, content_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(content_id) REFERENCES content(id)
  );

  CREATE TABLE IF NOT EXISTS payment_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT DEFAULT 'card', -- 'card', 'upi', 'netbanking'
    brand TEXT, -- for cards: 'Visa', 'Mastercard', etc. For UPI: 'VPA'
    last4 TEXT, -- for cards: last 4 digits. For UPI: the VPA address
    exp_month INTEGER,
    exp_year INTEGER,
    is_default INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    amount REAL,
    currency TEXT,
    type TEXT, -- 'subscription', 'storage', 'download'
    status TEXT, -- 'success', 'failed', 'pending'
    payment_mode TEXT, -- 'card', 'upi', 'netbanking'
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Seed some initial data if empty
const contentCount = db.prepare("SELECT COUNT(*) as count FROM content").get() as { count: number };
if (contentCount.count === 0) {
  const insert = db.prepare("INSERT INTO content (title, author, category, type, description, thumbnail_url, file_url, is_premium_only) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  insert.run("The Great Gatsby", "F. Scott Fitzgerald", "Fiction", "ebook", "A classic novel set in the Roaring Twenties.", "https://picsum.photos/seed/gatsby/400/600", "#", 0);
  insert.run("Digital Minimalism", "Cal Newport", "Self-Help", "ebook", "Choosing a focused life in a noisy world.", "https://picsum.photos/seed/minimalism/400/600", "#", 1);
  insert.run("The Art of War", "Sun Tzu", "History", "audiobook", "Ancient Chinese military treatise.", "https://picsum.photos/seed/war/400/600", "#", 0);
  insert.run("Nature Magazine - March 2024", "Nature Editorial", "Science", "magazine", "Latest scientific breakthroughs.", "https://picsum.photos/seed/nature/400/600", "#", 1);
  insert.run("Research Paper: AI in Healthcare", "Dr. Jane Smith", "Research", "document", "Exploring the impact of AI on modern medicine.", "https://picsum.photos/seed/research/400/600", "#", 0);
  insert.run("Atomic Habits", "James Clear", "Self-Help", "ebook", "An easy & proven way to build good habits & break bad ones.", "https://picsum.photos/seed/habits/400/600", "#", 0);
  insert.run("The Alchemist", "Paulo Coelho", "Fiction", "ebook", "A fable about following your dream.", "https://picsum.photos/seed/alchemist/400/600", "#", 0);
  insert.run("Sapiens", "Yuval Noah Harari", "History", "ebook", "A brief history of humankind.", "https://picsum.photos/seed/sapiens/400/600", "#", 1);
  insert.run("Deep Work", "Cal Newport", "Self-Help", "ebook", "Rules for focused success in a distracted world.", "https://picsum.photos/seed/deepwork/400/600", "#", 0);
  insert.run("The Psychology of Money", "Morgan Housel", "Finance", "ebook", "Timeless lessons on wealth, greed, and happiness.", "https://picsum.photos/seed/money/400/600", "#", 0);
  insert.run("Brave New World", "Aldous Huxley", "Fiction", "ebook", "A dystopian social science fiction novel.", "https://picsum.photos/seed/brave/400/600", "#", 1);
  insert.run("1984", "George Orwell", "Fiction", "ebook", "A dystopian social science fiction novel.", "https://picsum.photos/seed/1984/400/600", "#", 0);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/content", (req, res) => {
    try {
      const { category, type, search } = req.query;
      let query = "SELECT * FROM content WHERE 1=1";
      const params: any[] = [];

      if (category) {
        query += " AND category = ?";
        params.push(category);
      }
      if (type) {
        query += " AND type = ?";
        params.push(type);
      }
      if (search) {
        query += " AND (title LIKE ? OR author LIKE ? OR description LIKE ?)";
        const searchParam = `%${search}%`;
        params.push(searchParam, searchParam, searchParam);
      }

      const items = db.prepare(query).all(...params);
      res.json(items);
    } catch (error) {
      console.error("Database error in /api/content:", error);
      res.status(500).json({ error: "Failed to fetch content" });
    }
  });

  app.get("/api/content/:id", (req, res) => {
    try {
      const item = db.prepare("SELECT * FROM content WHERE id = ?").get(req.params.id);
      if (item) {
        res.json(item);
      } else {
        res.status(404).json({ error: "Content not found" });
      }
    } catch (error) {
      console.error("Database error in /api/content/:id:", error);
      res.status(500).json({ error: "Failed to fetch content details" });
    }
  });

  // Mock Auth
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    try {
      const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
      if (user && user.password === password) {
        res.json({ user });
      } else if (user) {
        res.status(401).json({ error: "Invalid password" });
      } else {
        // Auto-create user for demo
        const info = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)").run(email, password, email.split('@')[0]);
        const newUser = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
        res.json({ user: newUser });
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed due to a server error" });
    }
  });

  app.post("/api/auth/social-login", (req, res) => {
    const { email, name, provider, providerId } = req.body;
    try {
      let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
      
      if (!user) {
        const info = db.prepare("INSERT INTO users (email, name, password) VALUES (?, ?, ?)")
          .run(email, name, `social_${provider}_${providerId}`);
        user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      }
      
      res.json({ user });
    } catch (error) {
      console.error("Social login error:", error);
      res.status(500).json({ error: "Social login failed" });
    }
  });

  app.get("/api/user/:id/library", (req, res) => {
    try {
      const items = db.prepare("SELECT * FROM content WHERE uploaded_by = ? ORDER BY created_at DESC").all(req.params.id);
      res.json(items);
    } catch (error) {
      console.error("Library fetch error:", error);
      res.status(500).json({ error: "Failed to fetch your library" });
    }
  });

  const getBaseUrl = (req: express.Request) => {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
    const host = req.get('host') || '';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    return `${protocol}://${host}`;
  };

  // Stripe Checkout Session
  app.post("/api/create-checkout-session", async (req, res) => {
    const { userId, planId, amount, currency, storageAmountMb, type, contentId } = req.body;
    const baseUrl = getBaseUrl(req);
    
    if (!isStripeConfigured) {
      // Mock Payment Flow
      const sessionId = `mock_${Math.random().toString(36).substring(7)}`;
      const mockUrl = `${baseUrl}/api/mock-payment?session_id=${sessionId}&userId=${userId}&type=${type}&contentId=${contentId || ''}&storageAmountMb=${storageAmountMb || 0}&planId=${planId || ''}&amount=${amount}&currency=${currency}`;
      return res.json({ id: sessionId, url: mockUrl });
    }

    try {
      const productName = type === 'download' ? 'Offline Download Access' : 
                          type === 'subscription' ? `${planId.charAt(0).toUpperCase() + planId.slice(1)} Subscription` :
                          `Cloud Storage Expansion (${storageAmountMb / 1024}GB)`;
      const productDesc = type === 'download' ? 'One-time payment for offline access to this content' : 
                          type === 'subscription' ? 'Premium access to all content' :
                          'Includes Google Play base rate + platform fee';

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: productName,
              description: productDesc,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${baseUrl}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?payment=cancel`,
        metadata: {
          userId: userId.toString(),
          storageAmountMb: storageAmountMb?.toString() || '0',
          planId: planId || 'download',
          type: type || 'storage',
          contentId: contentId?.toString() || ''
        }
      } as any);

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error("Stripe session creation failed:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/mock-payment", (req, res) => {
    const { session_id, userId, type, contentId, storageAmountMb, planId, amount, currency } = req.query;
    res.send(`
      <html>
        <head>
          <title>Mock Payment Gateway</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            .payment-option.selected {
              border-color: #059669;
              background-color: #ecfdf5;
            }
          </style>
        </head>
        <body class="bg-zinc-50 flex items-center justify-center min-h-screen font-sans">
          <div class="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full border border-zinc-100">
            <div class="flex items-center gap-3 mb-6">
              <div class="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
              </div>
              <h1 class="text-xl font-bold text-zinc-900">Secure Checkout</h1>
            </div>
            
            <div class="space-y-4 mb-8">
              <div class="flex justify-between py-2 border-b border-zinc-50">
                <span class="text-zinc-500">Amount to Pay</span>
                <span class="font-bold text-zinc-900 text-lg">${currency} ${amount}</span>
              </div>
              
              <div class="space-y-3">
                <p class="text-sm font-bold text-zinc-400 uppercase tracking-wider">Select Payment Method</p>
                
                <div id="card-option" onclick="selectOption('card')" class="payment-option cursor-pointer p-4 rounded-2xl border border-zinc-200 flex items-center gap-4 transition-all selected">
                  <div class="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
                  </div>
                  <div>
                    <p class="font-bold text-zinc-900">Credit / Debit Card</p>
                    <p class="text-xs text-zinc-500">Visa, Mastercard, RuPay</p>
                  </div>
                </div>

                <div id="upi-option" onclick="selectOption('upi')" class="payment-option cursor-pointer p-4 rounded-2xl border border-zinc-200 flex items-center gap-4 transition-all">
                  <div class="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
                  </div>
                  <div>
                    <p class="font-bold text-zinc-900">UPI</p>
                    <p class="text-xs text-zinc-500">Google Pay, PhonePe, BHIM</p>
                  </div>
                </div>

                <div id="netbanking-option" onclick="selectOption('netbanking')" class="payment-option cursor-pointer p-4 rounded-2xl border border-zinc-200 flex items-center gap-4 transition-all">
                  <div class="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M7 15h10"/><path d="M7 11h10"/></svg>
                  </div>
                  <div>
                    <p class="font-bold text-zinc-900">Net Banking</p>
                    <p class="text-xs text-zinc-500">All major Indian banks</p>
                  </div>
                </div>
              </div>
            </div>

            <div id="payment-details" class="mb-8 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
              <div id="card-fields">
                <input type="text" placeholder="Card Number" class="w-full bg-white px-4 py-2 rounded-lg border border-zinc-200 mb-2" value="4242 4242 4242 4242">
                <div class="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="MM/YY" class="bg-white px-4 py-2 rounded-lg border border-zinc-200" value="12/25">
                  <input type="password" placeholder="CVV" class="bg-white px-4 py-2 rounded-lg border border-zinc-200" value="***">
                </div>
              </div>
              <div id="upi-fields" class="hidden">
                <input type="text" placeholder="Enter UPI ID (e.g. user@upi)" class="w-full bg-white px-4 py-2 rounded-lg border border-zinc-200" value="sujeet@okaxis">
              </div>
              <div id="netbanking-fields" class="hidden">
                <select class="w-full bg-white px-4 py-2 rounded-lg border border-zinc-200">
                  <option>HDFC Bank</option>
                  <option>SBI</option>
                  <option>ICICI Bank</option>
                  <option>Axis Bank</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <button onclick="window.location.href='/?payment=cancel'" class="px-6 py-3 rounded-xl border border-zinc-200 text-zinc-600 font-bold hover:bg-zinc-50 transition-colors">
                Cancel
              </button>
              <button id="pay-button" onclick="handleSuccess()" class="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2">
                <span>Pay Now</span>
                <svg id="loader" class="hidden animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </button>
            </div>

            <p class="mt-6 text-[10px] text-center text-zinc-400">
              This is a simulated payment gateway for development purposes. 
              No real money will be charged.
            </p>
          </div>

          <script>
            let selectedMode = 'card';

            function selectOption(mode) {
              selectedMode = mode;
              document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('selected'));
              document.getElementById(mode + '-option').classList.add('selected');
              
              document.getElementById('card-fields').classList.add('hidden');
              document.getElementById('upi-fields').classList.add('hidden');
              document.getElementById('netbanking-fields').classList.add('hidden');
              document.getElementById(mode + '-fields').classList.remove('hidden');
            }

            function handleSuccess() {
              const payBtn = document.getElementById('pay-button');
              const loader = document.getElementById('loader');
              
              payBtn.disabled = true;
              payBtn.classList.add('opacity-50');
              loader.classList.remove('hidden');

              // Simulate processing time
              setTimeout(() => {
                const params = new URLSearchParams(window.location.search);
                params.set('payment_mode', selectedMode);
                
                fetch('/api/record-mock-payment?' + params.toString())
                  .then(() => {
                    window.location.href = '/?payment=success&session_id=' + params.get('session_id') + '&userId=' + params.get('userId');
                  });
              }, 1500);
            }
          </script>
        </body>
      </html>
    `);
  });

  app.get("/api/record-mock-payment", (req, res) => {
    const { userId, type, contentId, storageAmountMb, planId, amount, currency, payment_mode } = req.query;
    
    try {
      db.transaction(() => {
        // Record the transaction
        db.prepare(`
          INSERT INTO transactions (user_id, amount, currency, type, status, payment_mode, description)
          VALUES (?, ?, ?, ?, 'success', ?, ?)
        `).run(
          userId, 
          amount, 
          currency, 
          type, 
          payment_mode,
          type === 'download' ? `Offline Access for Content #${contentId}` : 
          type === 'subscription' ? `${planId} Subscription` : 
          `Storage Expansion (${storageAmountMb}MB)`
        );

        if (type === 'storage') {
          const storageAmt = parseInt(storageAmountMb as string || '0');
          if (userId && storageAmt > 0) {
            db.prepare("UPDATE users SET storage_limit_mb = storage_limit_mb + ? WHERE id = ?").run(storageAmt, userId);
          }
        } else if (type === 'download') {
          if (userId && contentId) {
            db.prepare("INSERT OR IGNORE INTO user_downloads (user_id, content_id, method) VALUES (?, ?, 'payment')").run(userId, contentId);
          }
        } else if (type === 'subscription') {
          const plan = planId as string;
          const isPremium = plan !== 'free' ? 1 : 0;
          const expiry = new Date();
          if (plan === 'monthly') expiry.setMonth(expiry.getMonth() + 1);
          if (plan === 'yearly') expiry.setFullYear(expiry.getFullYear() + 1);
          
          db.prepare("UPDATE users SET is_premium = ?, subscription_plan = ?, subscription_expiry = ? WHERE id = ?")
            .run(isPremium, plan, expiry.toISOString(), userId);
        }
      })();
      res.json({ success: true });
    } catch (e) {
      console.error("Failed to record mock payment:", e);
      res.status(500).json({ error: "Failed to record mock payment" });
    }
  });

  app.get("/api/verify-payment", async (req, res) => {
    const { session_id, userId: queryUserId } = req.query;
    if (!session_id) return res.status(400).json({ error: "No session ID" });

    if (session_id.toString().startsWith('mock_')) {
      if (queryUserId) {
        const user = db.prepare("SELECT * FROM users WHERE id = ?").get(queryUserId);
        return res.json({ success: true, user, message: "Mock payment verified" });
      }
      return res.json({ success: true, message: "Mock payment verified" });
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(session_id as string);
      if (session.payment_status === 'paid') {
        const userId = session.metadata?.userId;
        const type = session.metadata?.type;

        if (type === 'storage') {
          const storageAmountMb = parseInt(session.metadata?.storageAmountMb || '0');
          if (userId && storageAmountMb > 0) {
            db.prepare("UPDATE users SET storage_limit_mb = storage_limit_mb + ? WHERE id = ?").run(storageAmountMb, userId);
            const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
            return res.json({ success: true, user });
          }
        } else if (type === 'download') {
          const contentId = session.metadata?.contentId;
          if (userId && contentId) {
            db.prepare("INSERT OR IGNORE INTO user_downloads (user_id, content_id, method) VALUES (?, ?, 'payment')").run(userId, contentId);
            const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
            return res.json({ success: true, user, download_granted: true });
          }
        }
      }
      res.json({ success: false });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/user/:id/storage/buy", (req, res) => {
    const { amount_mb } = req.body;
    const userId = req.params.id;
    db.prepare("UPDATE users SET storage_limit_mb = storage_limit_mb + ? WHERE id = ?").run(amount_mb, userId);
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    res.json({ user });
  });

  app.post("/api/content/upload", (req, res) => {
    const { title, author, category, type, description, is_premium_only, user_id, file_size_mb = 1 } = req.body;
    
    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(user_id) as any;
      if (!user) return res.status(404).json({ error: "User not found" });

      if (user.storage_used_mb + file_size_mb > user.storage_limit_mb) {
        return res.status(400).json({ error: "Storage limit exceeded. Buy more cloud storage!" });
      }

      db.transaction(() => {
        const info = db.prepare("INSERT INTO content (title, author, category, type, description, thumbnail_url, file_url, file_size_mb, is_premium_only, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
          .run(title, author, category, type, description, `https://picsum.photos/seed/${title}/400/600`, "#", file_size_mb, is_premium_only ? 1 : 0, user_id);
        
        // Update user upload count, rewards, and storage
        const newUploadCount = user.upload_count + 1;
        let newFreeDownloads = user.free_downloads_available;
        
        if (newUploadCount % 3 === 0) {
          newFreeDownloads += 1;
        }
        
        const newStorageUsed = user.storage_used_mb + file_size_mb;
        
        db.prepare("UPDATE users SET upload_count = ?, free_downloads_available = ?, storage_used_mb = ? WHERE id = ?")
          .run(newUploadCount, newFreeDownloads, newStorageUsed, user_id);
        
        res.json({ id: info.lastInsertRowid, free_downloads_available: newFreeDownloads, storage_used_mb: newStorageUsed });
      })();
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload content" });
    }
  });

  app.post("/api/content/download", (req, res) => {
    const { user_id, content_id } = req.body;
    try {
      const user = db.prepare("SELECT is_premium, free_downloads_available FROM users WHERE id = ?").get(user_id) as any;
      const content = db.prepare("SELECT is_premium_only FROM content WHERE id = ?").get(content_id) as any;

      if (!user) return res.status(404).json({ error: "User not found" });

      // Check if already purchased or earned
      const existing = db.prepare("SELECT * FROM user_downloads WHERE user_id = ? AND content_id = ?").get(user_id, content_id);
      if (existing) {
        return res.json({ success: true, message: "Download started (already owned)" });
      }

      if (user.is_premium) {
        return res.json({ success: true, message: "Premium download started" });
      }

      if (user.free_downloads_available > 0) {
        db.prepare("UPDATE users SET free_downloads_available = free_downloads_available - 1 WHERE id = ?").run(user_id);
        db.prepare("INSERT INTO user_downloads (user_id, content_id, method) VALUES (?, ?, 'credit')").run(user_id, content_id);
        return res.json({ success: true, message: "Free download credit used" });
      }

      res.status(403).json({ error: "Payment required", code: "PAYMENT_REQUIRED" });
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ error: "Failed to process download request" });
    }
  });

  app.post("/api/content/ad-complete", (req, res) => {
    const { user_id, content_id } = req.body;
    try {
      db.prepare("INSERT OR IGNORE INTO user_downloads (user_id, content_id, method) VALUES (?, ?, 'ads')").run(user_id, content_id);
      res.json({ success: true, message: "Download granted via ads" });
    } catch (error) {
      res.status(500).json({ error: "Failed to grant download" });
    }
  });

  app.post("/api/auth/forgot-password", (req, res) => {
    const { email } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (user) {
      res.json({ message: "Reset link sent to your email", token: "mock-token-123" });
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  app.post("/api/auth/reset-password", (req, res) => {
    const { email, newPassword, token } = req.body;
    if (token === "mock-token-123") {
      db.prepare("UPDATE users SET password = ? WHERE email = ?").run(newPassword, email);
      res.json({ message: "Password updated successfully" });
    } else {
      res.status(400).json({ error: "Invalid or expired token" });
    }
  });

  app.get("/api/user/:id/subscription", (req, res) => {
    try {
      const user = db.prepare("SELECT is_premium, subscription_plan, subscription_expiry FROM users WHERE id = ?").get(req.params.id) as any;
      if (user) {
        res.json(user);
      } else {
        res.status(404).json({ error: "User not found" });
      }
    } catch (error) {
      console.error("Subscription fetch error:", error);
      res.status(500).json({ error: "Failed to fetch subscription details" });
    }
  });

  app.post("/api/user/:id/subscription", (req, res) => {
    const { plan, is_trial } = req.body;
    const userId = req.params.id;
    
    try {
      let expiry = null;
      const now = new Date();
      if (is_trial) {
        now.setDate(now.getDate() + 7);
        expiry = now.toISOString();
      } else if (plan === 'monthly') {
        now.setMonth(now.getMonth() + 1);
        expiry = now.toISOString();
      } else if (plan === 'yearly') {
        now.setFullYear(now.getFullYear() + 1);
        expiry = now.toISOString();
      }

      const isPremium = (plan !== 'free' || is_trial) ? 1 : 0;
      const finalPlan = is_trial ? 'monthly' : plan;
      
      db.prepare("UPDATE users SET is_premium = ?, subscription_plan = ?, subscription_expiry = ? WHERE id = ?")
        .run(isPremium, finalPlan, expiry, userId);
      
      const updatedUser = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
      res.json({ user: updatedUser });
    } catch (error) {
      console.error("Subscription update error:", error);
      res.status(500).json({ error: "Failed to update subscription" });
    }
  });

  app.get("/api/user/:id/payment-methods", (req, res) => {
    try {
      const methods = db.prepare("SELECT * FROM payment_methods WHERE user_id = ? ORDER BY is_default DESC, created_at DESC").all(req.params.id);
      res.json(methods);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/user/:id/payment-methods", (req, res) => {
    const { type = 'card', brand, last4, exp_month, exp_year, is_default } = req.body;
    const userId = req.params.id;
    try {
      if (is_default) {
        db.prepare("UPDATE payment_methods SET is_default = 0 WHERE user_id = ?").run(userId);
      }
      db.prepare("INSERT INTO payment_methods (user_id, type, brand, last4, exp_month, exp_year, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(userId, type, brand, last4, exp_month, exp_year, is_default ? 1 : 0);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to add payment method" });
    }
  });

  app.delete("/api/user/:userId/payment-methods/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM payment_methods WHERE id = ? AND user_id = ?").run(req.params.id, req.params.userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment method" });
    }
  });

  app.put("/api/user/:userId/payment-methods/:id/default", (req, res) => {
    try {
      const { userId, id } = req.params;
      db.prepare("UPDATE payment_methods SET is_default = 0 WHERE user_id = ?").run(userId);
      db.prepare("UPDATE payment_methods SET is_default = 1 WHERE id = ? AND user_id = ?").run(id, userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update default payment method" });
    }
  });

  app.get("/api/user/:id/transactions", (req, res) => {
    try {
      const transactions = db.prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC").all(req.params.id);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch transactions" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
