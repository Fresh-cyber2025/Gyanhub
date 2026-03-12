# Gyanhub Backend Deployment Guide

This guide provides step-by-step instructions for deploying the Gyanhub full-stack application (Express + Vite + SQLite) to a production environment.

## 1. Prerequisites
- A server (VPS like DigitalOcean, Linode, AWS EC2) or a PaaS (Render, Railway, Fly.io).
- Node.js (v18+) installed on the target environment.
- Git for version control.

## 2. Environment Configuration
Create a `.env` file on your production server with the following variables:
```env
NODE_ENV=production
PORT=3000
GEMINI_API_KEY=your_actual_api_key_here
```

## 3. Deployment Options

### Option A: VPS Deployment (Manual)
This is the most flexible method using a Linux server (Ubuntu recommended).

#### Step 1: Install Node.js and PM2
```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 (Process Manager)
sudo npm install -g pm2
```

#### Step 2: Clone and Build
```bash
git clone <your-repo-url>
cd gyanhub
npm install
npm run build
```

#### Step 3: Start the Server
```bash
pm2 start server.ts --interpreter tsx --name gyanhub
pm2 save
pm2 startup
```

#### Step 4: Configure Nginx (Reverse Proxy)
Install Nginx:
```bash
sudo apt install nginx
```
Create a config file `/etc/nginx/sites-available/gyanhub`:
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/gyanhub /etc/nginx/sites-enabled/
sudo systemctl restart nginx
```

---

### Option B: PaaS Deployment (Render / Railway)
These platforms are easier but require specific configuration for SQLite.

1. **Connect your GitHub Repository**.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npx tsx server.ts`
4. **Environment Variables**: Add `NODE_ENV=production` and `GEMINI_API_KEY`.
5. **CRITICAL (SQLite Persistence)**: 
   - PaaS environments are usually "ephemeral" (files are deleted on restart).
   - On **Render**, you must add a **Disk** and mount it to the directory where `gyanhub.db` is stored.
   - On **Railway**, use a **Volume**.

---

## 4. Database Management
Since Gyanhub uses SQLite (`gyanhub.db`):
- **Backup**: Regularly copy the `gyanhub.db` file to a safe location.
- **Migration**: If you change the schema in `server.ts`, the database will automatically update on the next start due to the `db.exec` calls, but existing data remains.

## 5. Security Checklist
- [ ] Use HTTPS (SSL/TLS) via Let's Encrypt (`certbot`).
- [ ] Ensure `GEMINI_API_KEY` is never committed to Git.
- [ ] Set `NODE_ENV` to `production` to enable optimized asset serving.
- [ ] Configure a firewall (UFW) to only allow ports 80, 443, and 22.
