import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// CORS configuration
const corsOptions = NODE_ENV === 'production' 
  ? { origin: ['http://localhost', 'http://localhost:80', 'http://frontend'] }
  : { origin: '*' };
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.static('public'));

// Root redirect to pin tool
app.get('/', (req, res) => {
  res.redirect('/pin-tool.html');
});

// Health check
app.get('/api/health', (req, res) => {
  console.log(`[${new Date().toISOString()}] GET /api/health`);
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all courses
app.get('/api/courses', async (req, res) => {
  console.log(`[${new Date().toISOString()}] GET /api/courses`);
  try {
    const courses = await prisma.course.findMany({
      orderBy: { adultPrice: 'desc' }
    });
    console.log(`[${new Date().toISOString()}] Returning ${courses.length} courses`);
    res.json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get courses with coordinates (geocoded only)
app.get('/api/courses/geocoded', async (req, res) => {
  console.log(`[${new Date().toISOString()}] GET /api/courses/geocoded`);
  try {
    const courses = await prisma.course.findMany({
      where: { geocoded: true },
      orderBy: { adultPrice: 'desc' }
    });
    console.log(`[${new Date().toISOString()}] Returning ${courses.length} geocoded courses`);
    res.json(courses);
  } catch (error) {
    console.error('Error fetching geocoded courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get single course
app.get('/api/courses/:id', async (req, res) => {
  console.log(`[${new Date().toISOString()}] GET /api/courses/${req.params.id}`);
  try {
    const course = await prisma.course.findUnique({
      where: { externalId: parseInt(req.params.id) }
    });
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    console.log(`[${new Date().toISOString()}] Returning course: ${course.name}`);
    res.json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Failed to fetch course' });
  }
});

// Update course coordinates (admin endpoint)
app.patch('/api/courses/:id', async (req, res) => {
  console.log(`[${new Date().toISOString()}] PATCH /api/courses/${req.params.id}`);
  try {
    const { lat, lng, geocoded } = req.body;
    const course = await prisma.course.update({
      where: { externalId: parseInt(req.params.id) },
      data: { lat, lng, geocoded }
    });
    console.log(`[${new Date().toISOString()}] Updated course: ${course.name} (${lat}, ${lng})`);
    res.json(course);
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Failed to update course' });
  }
});

// Manual pin tool - set coordinates directly
app.post('/api/admin/set-coordinates/:id', async (req, res) => {
  console.log(`[${new Date().toISOString()}] POST /api/admin/set-coordinates/${req.params.id}`);
  try {
    const { lat, lng } = req.body;
    
    if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'Invalid lat/lng' });
    }
    
    const course = await prisma.course.update({
      where: { externalId: parseInt(req.params.id) },
      data: { 
        lat: parseFloat(lat), 
        lng: parseFloat(lng), 
        geocoded: true 
      }
    });
    
    console.log(`[${new Date().toISOString()}] Manually set coordinates for ${course.name}: (${lat}, ${lng})`);
    res.json({ 
      success: true, 
      course: course.name, 
      lat: parseFloat(lat), 
      lng: parseFloat(lng) 
    });
  } catch (error) {
    console.error('Error setting coordinates:', error);
    res.status(500).json({ error: 'Failed to set coordinates' });
  }
});

// Manual coordinates placeholder - use pin tool to set accurate locations
const manualCoordinates = {};

// Sleep utility
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Geocode single query with retries
async function geocodeQuery(query, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
        {
          headers: {
            'User-Agent': 'GolfNorthMeetup/1.0 (golf-north-meetup-app)'
          }
        }
      );
      
      const text = await response.text();
      
      // Check if we got rate limited (XML error)
      if (text.startsWith('<?xml') || text.startsWith('<!DOCTYPE')) {
        console.log(`    Rate limited (XML response), waiting ${Math.pow(2, i + 1)}s before retry ${i + 1}/${retries}`);
        await sleep(Math.pow(2, i + 1) * 1000);
        continue;
      }
      
      const data = JSON.parse(text);
      if (data && data.length > 0) {
        return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
      }
      return null;
    } catch (err) {
      if (i === retries - 1) throw err;
      console.log(`    Error: ${err.message}, retry ${i + 1}/${retries}`);
      await sleep(Math.pow(2, i + 1) * 1000);
    }
  }
  return null;
}

// Extract city from address
function extractCity(address) {
  const match = address.match(/,\s*([A-Za-z\s]+),\s*ON/);
  return match ? match[1].trim() : null;
}

// Geocode with aggressive fallbacks
async function geocodeWithFallback(address, courseName) {
  const city = extractCity(address) || 'Ontario';
  const cleanName = courseName.replace(/Golf Club|Golf Course|Golf Resort|Golf Links/, '').trim();
  const streetMatch = address.match(/^([^,]+)/);
  const streetAddress = streetMatch ? streetMatch[1].trim() : '';
  
  const queries = [
    { q: address, type: 'address' },
    { q: `${courseName}, Ontario, Canada`, type: 'fallback-ontario' },
    { q: courseName, type: 'fallback-name' },
    { q: `${courseName}, ${city}, ON`, type: 'fallback-city' },
    { q: `${cleanName} Golf, ${city}, Ontario`, type: 'fallback-clean' },
    { q: `${cleanName}, ${city}, Ontario, Canada`, type: 'fallback-aggressive' },
    // Ultra-aggressive fallbacks for stubborn courses
    { q: `${streetAddress}, ${city}, ON`, type: 'fallback-street' },
    { q: `${cleanName.replace(/\s+/, ' ')} Golf Club`, type: 'fallback-spaces' },
    { q: `${city} Golf Club`, type: 'fallback-city-golf' },
    { q: streetAddress.replace(/\d+\s*/, ''), type: 'fallback-street-only' }
  ].filter(q => q.q && q.q.length > 3 && !q.q.includes('undefined'));
  
  for (const { q, type } of queries) {
    console.log(`    Trying [${type}]: "${q}"`);
    const result = await geocodeQuery(q);
    if (result) {
      return { ...result, query: q, method: type };
    }
    // Small delay between query attempts
    await sleep(800);
  }
  
  // Final fallback: manual coordinates
  if (manualCoordinates[courseName]) {
    console.log(`    Using manual coordinates for ${courseName}`);
    return { ...manualCoordinates[courseName], query: 'manual', method: 'manual' };
  }
  
  return null;
}

// Geocode all uncoded courses
app.post('/api/admin/geocode-all', async (req, res) => {
  try {
    const uncoded = await prisma.course.findMany({
      where: { geocoded: false }
    });
    
    console.log(`[${new Date().toISOString()}] Starting geocode for ${uncoded.length} courses`);
    
    const results = [];
    for (const course of uncoded) {
      try {
        console.log(`[${new Date().toISOString()}] Geocoding: ${course.name} - ${course.address}`);
        
        const coords = await geocodeWithFallback(course.address, course.name);
        
        if (coords) {
          const updated = await prisma.course.update({
            where: { id: course.id },
            data: {
              lat: coords.lat,
              lng: coords.lng,
              geocoded: true
            }
          });
          const methodLabel = coords.method === 'manual' ? 'manual-coords' : coords.method;
          console.log(`[${new Date().toISOString()}] ✓ ${course.name} found via [${methodLabel}] "${coords.query}"`);
          results.push({ course: updated.name, status: 'success', method: methodLabel });
        } else {
          console.log(`[${new Date().toISOString()}] ✗ ${course.name} - not found`);
          results.push({ course: course.name, status: 'not_found', address: course.address });
        }
        
        // Rate limit - wait 2 seconds between courses
        await sleep(2000);
      } catch (err) {
        console.error(`[${new Date().toISOString()}] ✗ ${course.name} - error:`, err.message);
        results.push({ course: course.name, status: 'error', error: err.message });
      }
    }
    
    const successCount = results.filter(r => r.status === 'success').length;
    console.log(`[${new Date().toISOString()}] Geocoding complete: ${successCount}/${uncoded.length} successful`);
    
    res.json({ geocoded: results.length, successful: successCount, results });
  } catch (error) {
    console.error('Error geocoding courses:', error);
    res.status(500).json({ error: 'Failed to geocode courses' });
  }
});

// Geocode a single course by ID
app.post('/api/courses/:id/geocode', async (req, res) => {
  console.log(`[${new Date().toISOString()}] POST /api/courses/${req.params.id}/geocode`);
  try {
    const course = await prisma.course.findUnique({
      where: { externalId: parseInt(req.params.id) }
    });
    
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    
    const coords = await geocodeWithFallback(course.address, course.name);
    
    if (coords) {
      const updated = await prisma.course.update({
        where: { id: course.id },
        data: {
          lat: coords.lat,
          lng: coords.lng,
          geocoded: true
        }
      });
      console.log(`[${new Date().toISOString()}] ✓ ${course.name} geocoded via "${coords.query}"`);
      res.json({ ...updated, method: coords.query === course.address ? 'address' : 'fallback' });
    } else {
      console.log(`[${new Date().toISOString()}] ✗ ${course.name} - not found`);
      res.status(404).json({ error: 'Address not found', course: course.name, address: course.address });
    }
  } catch (error) {
    console.error('Error geocoding course:', error);
    res.status(500).json({ error: 'Failed to geocode course' });
  }
});

// Startup: Check database and seed if empty
async function startup() {
  try {
    const count = await prisma.course.count();
    if (count === 0) {
      console.log('Database empty, seeding courses...');
      await import('./prisma/seed.js');
    }
    console.log(`Database ready: ${await prisma.course.count()} courses`);
  } catch (err) {
    console.error('Database check failed:', err.message);
  }
}

app.listen(PORT, async () => {
  await startup();
  
  if (NODE_ENV === 'production') {
    console.log(`Golf North API running on port ${PORT}`);
  } else {
    console.log(`[${new Date().toISOString()}] Server started on http://localhost:${PORT}`);
    console.log(`[${new Date().toISOString()}] Pin Tool: http://localhost:${PORT}/pin-tool.html`);
  }
});
