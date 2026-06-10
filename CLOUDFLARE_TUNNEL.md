# Cloudflare Tunnel Deployment Guide

## Overview

Using Cloudflare Tunnel means:
- **No open ports** on your router/firewall
- **No port forwarding** needed
- **HTTPS by default** (SSL certificate handled by Cloudflare)
- **DDoS protection** included
- **Access from anywhere** via your custom domain

## Setup Steps

### 1. Create Cloudflare Tunnel

1. Go to [Cloudflare Zero Trust Dashboard](https://dash.teams.cloudflare.com)
2. Navigate to **Networks** > **Tunnels**
3. Click **Create a tunnel**
4. Select **Cloudflared** as the connector
5. Name your tunnel (e.g., `golf-north`)
6. Copy the **token** (long string starting with `eyJ`)

### 2. Configure Public Hostname

In the tunnel settings:

1. Go to **Public Hostnames** tab
2. Click **Add a public hostname**
3. Configure:
   - **Subdomain**: `golf` (or leave blank for root)
   - **Domain**: Select your domain
   - **Type**: HTTP
   - **URL**: `http://frontend:80` (this is the Docker service name)

### 3. Set Environment Variable

Create `.env` file in project root:

```bash
cp .env.example .env
```

Edit `.env` and paste your tunnel token:

```env
CLOUDFLARE_TUNNEL_TOKEN=eyJh...your_token_here
```

### 4. Deploy

#### Local/Docker Desktop:

```bash
docker-compose -f docker-compose.cloudflare.yml up --build
```

#### Unraid:

1. Install **Docker Compose** plugin (if not already installed)
2. Create folder: `/mnt/user/appdata/golf-north`
3. Upload files:
   - `docker-compose.cloudflare.yml`
   - `.env`
   - `backend/` folder
4. In Docker Compose settings:
   - **Compose File**: `docker-compose.cloudflare.yml`
   - **Working Directory**: `/mnt/user/appdata/golf-north`
5. Click **Compose Up**

### 5. Access Your App

Your app will be available at:
```
https://golf.yourdomain.com
```

Or if you used root domain:
```
https://yourdomain.com
```

## Verify Tunnel Status

Check tunnel status in Cloudflare dashboard:
- Green checkmark = Connected
- Health status shows "Healthy"

Or check container logs:

```bash
docker logs golf-tunnel
```

## Updating

When you update the code:

```bash
# Pull latest
git pull

# Rebuild and restart
docker-compose -f docker-compose.cloudflare.yml down
docker-compose -f docker-compose.cloudflare.yml up --build -d
```

## Troubleshooting

### Tunnel shows "Down" in dashboard

```bash
docker logs golf-tunnel
```

Common issues:
- **Invalid token**: Check `CLOUDFLARE_TUNNEL_TOKEN` in `.env`
- **Network issues**: Ensure outbound HTTPS (443) is allowed

### App not loading

Check frontend can reach backend:

```bash
docker exec golf-tunnel wget -qO- http://frontend:80
docker exec golf-backend wget -qO- http://backend:3001/api/health
```

### DNS not resolving

In Cloudflare dashboard:
1. Go to your domain's **DNS** settings
2. Ensure the hostname (e.g., `golf`) has a **CNAME** pointing to the tunnel
3. Proxy status should be **Proxied** (orange cloud)

## Security Benefits

| Feature | Benefit |
|---------|---------|
| No open ports | Router firewall stays closed |
| Zero trust | Only Cloudflare IPs can reach your origin |
| HTTPS | Auto SSL certificate |
| Access policies | Add authentication if needed |
| Bot protection | Cloudflare filters malicious traffic |

## Optional: Add Authentication

In Cloudflare Access:
1. Go to **Access** > **Applications**
2. Add your domain
3. Configure identity providers (Google, GitHub, etc.)
4. Now users must login before accessing your app

## Free Tier Limits

Cloudflare's free tier includes:
- **Unlimited** data transfer
- **Up to 50** users for Access
- **Full** DDoS protection
- **Always** available

Perfect for personal/friend use!
