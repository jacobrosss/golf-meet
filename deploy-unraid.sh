#!/bin/bash
# Deploy script for Unraid
# Run this on your Unraid server

APP_NAME="golf-north"
DATA_DIR="/mnt/user/appdata/${APP_NAME}"

echo "Setting up Golf North on Unraid..."

# Create data directory
mkdir -p "${DATA_DIR}/data"

# Copy docker-compose if not exists
if [ ! -f "${DATA_DIR}/docker-compose.yml" ]; then
    echo "Copying docker-compose.yml..."
    cp docker-compose.yml "${DATA_DIR}/"
fi

# Start containers
cd "${DATA_DIR}"
docker-compose down
docker-compose up --build -d

echo ""
echo "Golf North deployed!"
echo "Access at: http://your-unraid-ip"
echo ""
echo "To view logs:"
echo "  docker-compose logs -f"
echo ""
echo "To update:"
echo "  cd ${DATA_DIR}"
echo "  docker-compose down"
echo "  docker-compose up --build -d"
