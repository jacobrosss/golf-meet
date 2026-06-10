#!/bin/bash
# Deploy Golf North with Cloudflare Tunnel
# Usage: ./deploy-cloudflare.sh your_tunnel_token

set -e

TUNNEL_TOKEN=$1

if [ -z "$TUNNEL_TOKEN" ]; then
    echo "Error: Cloudflare Tunnel token required"
    echo "Usage: ./deploy-cloudflare.sh eyJh...your_token"
    echo ""
    echo "Get your token from: https://dash.teams.cloudflare.com"
    echo "Networks > Tunnels > Create tunnel"
    exit 1
fi

echo "Deploying Golf North with Cloudflare Tunnel..."

# Create .env file
echo "CLOUDFLARE_TUNNEL_TOKEN=${TUNNEL_TOKEN}" > .env
echo "Created .env file"

# Build and start
docker-compose -f docker-compose.cloudflare.yml down 2>/dev/null || true
docker-compose -f docker-compose.cloudflare.yml build --no-cache
docker-compose -f docker-compose.cloudflare.yml up -d

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Checking tunnel status..."
sleep 3
docker logs golf-tunnel 2>&1 | head -20

echo ""
echo "Your app will be available at your configured Cloudflare domain"
echo "Check tunnel status: https://dash.teams.cloudflare.com"
echo ""
echo "View logs:"
echo "  docker logs -f golf-tunnel"
echo "  docker logs -f golf-frontend"
echo "  docker logs -f golf-backend"
