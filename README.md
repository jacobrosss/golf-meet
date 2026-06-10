# Golf North Meetup Finder

A web application that helps you find the optimal Golf North golf course for meeting between multiple locations. Frontend + Backend architecture with SQLite database for caching geocoded course locations.

## Architecture

- **Frontend**: React + Vite + Leaflet (port 5173)
- **Backend**: Express + Prisma + SQLite (port 3001)
- **Geocoding**: OpenStreetMap Nominatim API (cached in database)

## Features

- **Interactive Map**: View all 37 Golf North courses on an interactive map
- **Multiple Address Input**: Add multiple addresses to find the best meeting point
- **Backend Geocoding**: Course coordinates cached in SQLite database
- **Optimal Course Calculation**: Finds courses that minimize total travel time
- **Drive Time Breakdown**: Shows estimated driving time from each location
- **Membership Filtering**: Filter by Golf North membership tier

## Golf North Courses Included

1. **Grey Silo Golf Course** - Waterloo, ON
2. **Foxwood Golf Club** - Baden, ON
3. **Hornby Glen Golf Club** - Halton Hills, ON
4. **Exeter Golf Club** - Centralia, ON
5. **Forest Golf Club & Inn** - Forest, ON

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm

### 1. Install Frontend Dependencies
```bash
cd golf-north-meetup
npm install
```

### 2. Setup Backend
```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run db:seed
```

### 3. Geocode Courses (One-time)
Start the backend server:
```bash
cd backend
npm run dev
```

In another terminal, geocode all courses:
```bash
curl -X POST http://localhost:3001/api/admin/geocode-all
```
This takes ~40 seconds. Coordinates are cached in SQLite.

### 4. Start Frontend
```bash
cd golf-north-meetup
npm run dev
```

5. Open `http://localhost:5173`

## Usage

1. **Add Addresses**: Enter your address in the input field and click "Add Address" (or press Enter)
2. **Add Multiple Locations**: Repeat for each person who will be meeting
3. **Find Optimal Course**: Click "Find Optimal Course" to calculate the best meeting point
4. **View Results**: The optimal course will be highlighted in red on the map, with distance breakdowns shown in the sidebar

## How It Works

The application uses the Haversine formula to calculate the great-circle distance between coordinates. For each golf course, it calculates the total distance from all user locations and selects the course with the minimum total distance.

**Distance Formula:**
```
d = 2 * R * arcsin(√(sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlng/2)))
```

Where R is Earth's radius (6371 km).

## Technologies Used

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Leaflet** - Open-source map library
- **React-Leaflet** - React components for Leaflet
- **Tailwind CSS** - Styling
- **OpenStreetMap Nominatim API** - Free geocoding service (no API key required)

## Adding More Golf Courses

To add more Golf North courses, edit the `golfCourses` array in `src/App.jsx`:

```javascript
const golfCourses = [
  // ... existing courses
  {
    id: 6,
    name: 'Course Name',
    address: 'Full Address',
    lat: latitude,
    lng: longitude
  }
];
```

## Building for Production

To create an optimized production build:

```bash
npm run build
```

The built files will be in the `dist` directory.

## License

This project is open source and available for personal use.
