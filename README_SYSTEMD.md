# Ubuntu Deployment Guide (systemd + nginx)

## Prerequisites
- Ubuntu 20.04+ server
- Root or sudo access
- Domain/IP address
- Postgres 15

## Step 1: Prepare server environment

```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install nginx
sudo apt install -y nginx

# Install build essentials
sudo apt install -y build-essential git
```

## Step 2: Clone & setup application

```bash
# Create app directory
sudo mkdir -p /opt/veniflow
sudo chown $USER:$USER /opt/veniflow

# Clone repository
cd /opt/veniflow
git clone <your-repo> .

# Install dependencies
npm ci --only=production

# Build application
npm run build

# Copy .env template and configure
cp .env.example .env
nano .env
# Fill in: DATABASE_URL, AI_INTEGRATIONS_GEMINI_API_KEY, AI_INTEGRATIONS_GEMINI_BASE_URL
```

## Step 3: Create PostgreSQL database

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE ROLE veniflow WITH PASSWORD 'venipass' LOGIN;
CREATE DATABASE veniflow OWNER veniflow;

# Exit psql
\q

# Run migrations
npx drizzle-kit push
```

## Step 4: Create systemd service

```bash
# Copy service file
sudo cp veniflow.service /etc/systemd/system/veniflow.service

# Create veniflow user
sudo useradd -r -s /bin/false veniflow

# Set ownership
sudo chown -R veniflow:veniflow /opt/veniflow

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable veniflow
sudo systemctl start veniflow

# Check status
sudo systemctl status veniflow
sudo journalctl -u veniflow -f
```

## Step 5: Configure nginx reverse proxy

Create `/etc/nginx/sites-available/veniflow`:

```nginx
server {
    listen 80;
    server_name your-domain.com;  # Update this

    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site & test nginx:

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/veniflow /etc/nginx/sites-enabled/veniflow

# Remove default site
sudo rm -f /etc/nginx/sites-enabled/default

# Test config
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## Step 6: SSL/TLS with Let's Encrypt (recommended)

```bash
# Install certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal should be enabled automatically
sudo systemctl enable certbot.timer
```

## Monitoring & Logs

```bash
# View app logs
sudo journalctl -u veniflow -f

# Check service status
sudo systemctl status veniflow

# Restart service
sudo systemctl restart veniflow

# View nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## Backup Strategy

Create `/opt/veniflow/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/backups/veniflow"
mkdir -p $BACKUP_DIR

# Backup database
sudo -u postgres pg_dump veniflow | gzip > $BACKUP_DIR/db_$(date +%Y%m%d_%H%M%S).sql.gz

# Backup app files (if needed)
tar -czf $BACKUP_DIR/app_$(date +%Y%m%d_%H%M%S).tar.gz /opt/veniflow

echo "Backup completed"
```

Add to crontab for daily backups:

```bash
sudo crontab -e
# Add: 0 2 * * * /opt/veniflow/backup.sh >> /var/log/veniflow-backup.log 2>&1
```

## Troubleshooting

**Port 5000 in use?**
```bash
lsof -i :5000
kill -9 <PID>
```

**Database connection failed?**
```bash
# Check Postgres is running
sudo systemctl status postgresql

# Check credentials in .env
cat /opt/veniflow/.env | grep DATABASE_URL
```

**Nginx not proxying?**
```bash
sudo nginx -t  # Check config syntax
sudo journalctl -u nginx -f  # Check logs
```

**Application won't start?**
```bash
# Check full error
sudo journalctl -u veniflow -n 50

# Try running manually to see error
cd /opt/veniflow && node dist/index.cjs
```
