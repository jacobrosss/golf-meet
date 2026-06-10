#!/bin/bash
# Build script for Docker deployment

echo "Building Golf North Meetup Docker images..."

# Build backend
echo "Building backend..."
cd backend
docker build -t golf-north-backend:latest .
cd ..

# Build frontend
echo "Building frontend..."
docker build -f Dockerfile.frontend -t golf-north-frontend:latest .

echo "Build complete!"
echo ""
echo "To run locally:"
echo "  docker-compose up -d"
echo ""
echo "To push to registry (optional):"
echo "  docker tag golf-north-backend:latest your-registry/golf-north-backend:latest"
echo "  docker tag golf-north-frontend:latest your-registry/golf-north-frontend:latest"
echo "  docker push your-registry/golf-north-backend:latest"
echo "  docker push your-registry/golf-north-frontend:latest"
