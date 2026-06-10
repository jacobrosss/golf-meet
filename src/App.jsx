import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Flag, Users, DollarSign, Navigation, X, ChevronRight, Crown, Medal, Award, Target } from 'lucide-react';
import { fetchGeocodedCourses } from './api.js';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon for golf courses
const golfIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom icon for user locations
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom icon for optimal course
const optimalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Geocoding function using OpenStreetMap Nominatim API
const geocodeAddress = async (address) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Ontario, Canada')}`
    );
    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
};

// Calculate distance between two points using Haversine formula
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Convert distance to estimated driving time (minutes)
// Assuming average 50 km/h driving speed for mixed urban/highway
const distanceToTime = (distanceKm) => {
  return Math.round(distanceKm * 1.2); // minutes
};

// Format time as "1h 15m" or "45m"
const formatTime = (minutes) => {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

// Find optimal courses that minimizes total travel distance for all users
// Returns top N courses sorted by total distance
const findOptimalCourses = (userLocations, courses, maxPrice = Infinity, topN = 4) => {
  if (userLocations.length === 0) return [];

  // Filter courses based on membership price (can play at or below price point)
  const eligibleCourses = courses.filter(course => course.adultPrice <= maxPrice);
  
  if (eligibleCourses.length === 0) return [];

  // Calculate scores for all courses
  const scoredCourses = eligibleCourses.map(course => {
    let totalDistance = 0;
    let totalTime = 0;
    const distances = userLocations.map(user => {
      const dist = calculateDistance(user.lat, user.lng, course.lat, course.lng);
      const time = distanceToTime(dist);
      totalDistance += dist;
      totalTime += time;
      return {
        address: user.address,
        distance: dist,
        time: time
      };
    });

    return {
      ...course,
      totalDistance,
      totalTime,
      averageDistance: totalDistance / userLocations.length,
      averageTime: totalTime / userLocations.length,
      distances
    };
  });

  // Sort by total time and return top N
  return scoredCourses.sort((a, b) => a.totalTime - b.totalTime).slice(0, topN);
};

// Keep for backward compatibility
const findOptimalCourse = (userLocations, courses, maxPrice = Infinity) => {
  const courses_list = findOptimalCourses(userLocations, courses, maxPrice, 1);
  return courses_list.length > 0 ? courses_list[0] : null;
};

// Calculate travel data for a single course
const calculateCourseTravel = (course, userLocations) => {
  if (!userLocations || userLocations.length === 0) return null;
  
  let totalDistance = 0;
  let totalTime = 0;
  const distances = userLocations.map(user => {
    const dist = calculateDistance(user.lat, user.lng, course.lat, course.lng);
    const time = distanceToTime(dist);
    totalDistance += dist;
    totalTime += time;
    return {
      address: user.address,
      distance: dist,
      time: time
    };
  });
  
  return {
    totalDistance,
    totalTime,
    averageDistance: totalDistance / userLocations.length,
    averageTime: totalTime / userLocations.length,
    distances
  };
};

function MapView({ center, zoom }) {
  const map = useMap();
  
  // Update view when center/zoom changes
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  
  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [map]);
  
  return null;
}

const rankIcons = [Crown, Medal, Award, ChevronRight];
const rankColors = ['text-amber-400', 'text-slate-400', 'text-orange-400', 'text-zinc-400'];
const rankBgColors = ['bg-amber-500/10 border-amber-500/30', 'bg-slate-500/10 border-slate-500/30', 'bg-orange-500/10 border-orange-500/30', 'bg-zinc-500/10 border-zinc-500/30'];

function App() {
  const [userLocations, setUserLocations] = useState([]);
  const [newAddress, setNewAddress] = useState('');
  const [optimalCourses, setOptimalCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [mapCenter, setMapCenter] = useState([43.5, -80.5]);
  const [mapZoom, setMapZoom] = useState(8);
  const [loading, setLoading] = useState(false);
  const [selectedMembership, setSelectedMembership] = useState('');
  const [courseSearch, setCourseSearch] = useState('');
  
  // Golf courses state - geocoded at runtime
  const [golfCourses, setGolfCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(null);

  // Saved addresses from localStorage
  const [savedAddresses, setSavedAddresses] = useState([]);

  // Fetch courses from backend
  const loadCourses = async () => {
    try {
      setCoursesLoading(true);
      const courses = await fetchGeocodedCourses();
      if (courses.length === 0) {
        setCoursesError('No geocoded courses available. Run backend geocoding.');
      } else {
        setGolfCourses(courses);
        setCoursesError(null);
      }
    } catch (err) {
      setCoursesError('Failed to connect to backend. Is the server running?');
    } finally {
      setCoursesLoading(false);
    }
  };

  // Load on mount
  useEffect(() => {
    loadCourses();
  }, []);

  // Refresh when window regains focus (in case pins were updated in pin tool)
  useEffect(() => {
    const handleFocus = () => {
      if (!coursesLoading && !coursesError) {
        loadCourses();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [coursesLoading, coursesError]);

  // Load saved addresses from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('golfNorth_savedAddresses');
    console.log('Loading saved addresses from localStorage:', saved);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        console.log('Parsed saved addresses:', parsed);
        setSavedAddresses(parsed);
      } catch (e) {
        console.error('Failed to parse saved addresses:', e);
      }
    }
  }, []);

  // Debug: log when savedAddresses changes
  useEffect(() => {
    console.log('savedAddresses state changed:', savedAddresses);
  }, [savedAddresses]);

  // Track initial mount to prevent overwriting localStorage
  const isInitialMount = useRef(true);

  // Save addresses to localStorage whenever they change (but not on initial mount)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    console.log('Saving to localStorage:', savedAddresses);
    localStorage.setItem('golfNorth_savedAddresses', JSON.stringify(savedAddresses));
  }, [savedAddresses]);

  // Save an address to favorites
  const saveAddress = (address) => {
    if (!address || savedAddresses.includes(address)) return;
    setSavedAddresses([...savedAddresses, address]);
  };

  // Remove an address from favorites
  const removeSavedAddress = (address) => {
    setSavedAddresses(savedAddresses.filter(a => a !== address));
  };

  // Quick add a saved address
  const quickAddAddress = async (address) => {
    setNewAddress(address);
    const coords = await geocodeAddress(address);
    if (coords) {
      const updated = [...userLocations, { address, ...coords }];
      setUserLocations(updated);
      if (updated.length >= 1) {
        const courses = findOptimalCourses(updated, golfCourses, maxPrice, 4);
        setOptimalCourses(courses);
        if (courses.length > 0) {
          setSelectedCourse(courses[0]);
          setMapCenter([courses[0].lat, courses[0].lng]);
          setMapZoom(10);
        }
      }
    }
  };

  const maxPrice = useMemo(() => {
    return selectedMembership ? golfCourses.find(c => c.name === selectedMembership)?.adultPrice : Infinity;
  }, [selectedMembership, golfCourses]);

  const eligibleCourses = useMemo(() => {
    return golfCourses.filter(course => course.adultPrice <= maxPrice);
  }, [maxPrice, golfCourses]);

  const filteredCourses = useMemo(() => {
    if (!courseSearch.trim()) return [];
    return eligibleCourses.filter(course =>
      course.name.toLowerCase().includes(courseSearch.toLowerCase()) ||
      course.address.toLowerCase().includes(courseSearch.toLowerCase())
    ).slice(0, 5);
  }, [courseSearch, eligibleCourses]);

  // Recalculate optimal courses when golfCourses changes (coordinates updated)
  useEffect(() => {
    if (userLocations.length >= 1 && golfCourses.length > 0) {
      const courses = findOptimalCourses(userLocations, golfCourses, maxPrice, 4);
      setOptimalCourses(courses);
    }
  }, [golfCourses, maxPrice, userLocations]);

  const handleAddAddress = async () => {
    if (!newAddress.trim()) return;

    setLoading(true);
    const coords = await geocodeAddress(newAddress);
    setLoading(false);

    if (coords) {
      const updated = [...userLocations, { address: newAddress, ...coords }];
      setUserLocations(updated);
      setNewAddress('');
      
      if (updated.length >= 1) {
        const courses = findOptimalCourses(updated, golfCourses, maxPrice, 4);
        setOptimalCourses(courses);
        if (courses.length > 0) {
          setSelectedCourse(courses[0]);
          setMapCenter([courses[0].lat, courses[0].lng]);
          setMapZoom(10);
        }
      }
    } else {
      alert('Could not find location for this address. Please try again.');
    }
  };

  const handleRemoveAddress = (index) => {
    const updated = userLocations.filter((_, i) => i !== index);
    setUserLocations(updated);
    if (updated.length >= 1) {
      const courses = findOptimalCourses(updated, golfCourses, maxPrice, 4);
      setOptimalCourses(courses);
      setSelectedCourse(courses[0] || null);
    } else {
      setOptimalCourses([]);
      setSelectedCourse(null);
    }
  };

  const handleFindOptimal = () => {
    if (userLocations.length < 1) {
      alert('Please add at least 1 address to find the optimal course.');
      return;
    }
    const courses = findOptimalCourses(userLocations, golfCourses, maxPrice, 4);
    setOptimalCourses(courses);
    if (courses.length > 0) {
      setSelectedCourse(courses[0]);
      setMapCenter([courses[0].lat, courses[0].lng]);
      setMapZoom(10);
    }
  };

  const handleMembershipChange = (courseName) => {
    setSelectedMembership(courseName);
    if (userLocations.length >= 1) {
      const newMaxPrice = courseName ? golfCourses.find(c => c.name === courseName)?.adultPrice : Infinity;
      const courses = findOptimalCourses(userLocations, golfCourses, newMaxPrice, 4);
      setOptimalCourses(courses);
      setSelectedCourse(courses[0] || null);
    }
  };

  const handleSelectCourse = (course) => {
    // Get fresh coordinates from golfCourses (may have been updated via pin tool)
    const freshCourse = golfCourses.find(c => c.id === course.id);
    const freshCoords = freshCourse ? { lat: freshCourse.lat, lng: freshCourse.lng } : { lat: course.lat, lng: course.lng };
    
    // Look up the scored course from optimalCourses to get distances data
    const scoredCourse = optimalCourses.find(c => c.id === course.id);
    
    // Merge: use fresh coordinates but keep distance/time data if available
    const mergedCourse = scoredCourse 
      ? { ...scoredCourse, ...freshCoords }
      : { ...course, ...freshCoords };
    
    setSelectedCourse(mergedCourse);
    setMapCenter([freshCoords.lat, freshCoords.lng]);
    setMapZoom(12);
  };

  // Loading state while geocoding courses
  if (coursesLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-zinc-400">Loading golf courses...</p>
        </div>
      </div>
    );
  }

  // Error state if geocoding failed
  if (coursesError) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{coursesError}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2 rounded-xl"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Flag className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white tracking-tight">Golf North Meetup</h1>
              <p className="text-xs text-zinc-500">Find your optimal course</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={loadCourses}
              disabled={coursesLoading}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 rounded-lg transition-colors"
              title="Refresh course locations from backend"
            >
              <svg className={`w-4 h-4 ${coursesLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <Users className="w-4 h-4" />
              <span>{userLocations.length} {userLocations.length === 1 ? 'location' : 'locations'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Panel */}
          <div className="xl:col-span-4 space-y-4">
            {/* Membership Filter */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
              <label className="flex items-center gap-2 text-sm font-medium text-zinc-300 mb-3">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Membership Filter
              </label>
              <select
                value={selectedMembership}
                onChange={(e) => handleMembershipChange(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
              >
                <option value="">All Courses Available</option>
                {golfCourses.map(course => (
                  <option key={course.id} value={course.name}>
                    {course.name} — ${course.adultPrice.toLocaleString()}
                  </option>
                ))}
              </select>
              {selectedMembership && (
                <p className="mt-2 text-xs text-zinc-500">
                  Showing courses up to ${maxPrice.toLocaleString()}
                </p>
              )}
            </div>

            {/* Course Search */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
              <label className="flex items-center gap-2 text-sm font-medium text-zinc-300 mb-3">
                <Flag className="w-4 h-4 text-emerald-400" />
                Find Golf Course
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Search courses..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                />
                {filteredCourses.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl overflow-hidden z-50">
                    {filteredCourses.map((course) => (
                      <button
                        key={course.id}
                        onClick={() => {
                          setMapCenter([course.lat, course.lng]);
                          setMapZoom(14);
                          setCourseSearch('');
                          setSelectedCourse(course);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-zinc-800 transition-colors border-b border-zinc-800/50 last:border-0"
                      >
                        <p className="text-sm text-zinc-200 font-medium">{course.name}</p>
                        <p className="text-xs text-zinc-500 truncate">{course.address}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {eligibleCourses.length} courses available
              </p>
            </div>

            {/* Add Address */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
              <label className="flex items-center gap-2 text-sm font-medium text-zinc-300 mb-3">
                <MapPin className="w-4 h-4 text-blue-400" />
                Add Location
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddAddress()}
                  placeholder="Enter address..."
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                />
                <button
                  onClick={handleAddAddress}
                  disabled={loading || !newAddress.trim()}
                  className="bg-blue-500 hover:bg-blue-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-white px-4 py-2 rounded-xl font-medium text-sm transition-all"
                >
                  {loading ? '...' : 'Add'}
                </button>
              </div>
            </div>

            {/* Locations List */}
            {userLocations.length > 0 && (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                    <Users className="w-4 h-4 text-violet-400" />
                    Your Group
                  </label>
                  <span className="text-xs text-zinc-500">{userLocations.length}</span>
                </div>
                <div className="space-y-2">
                  {userLocations.map((loc, index) => (
                    <div key={index} className="flex items-center gap-3 bg-zinc-950/50 rounded-xl p-3 group">
                      <div className="w-6 h-6 rounded-lg bg-violet-500/10 flex items-center justify-center text-xs font-medium text-violet-400">
                        {index + 1}
                      </div>
                      <span className="flex-1 text-sm text-zinc-300 truncate">{loc.address}</span>
                      <button
                        onClick={() => saveAddress(loc.address)}
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-amber-400 transition-all"
                        title="Save to favorites"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleRemoveAddress(index)}
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                    <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    Saved Addresses
                  </label>
                  <span className="text-xs text-zinc-500">{savedAddresses.length}</span>
                </div>
                <div className="space-y-2">
                  {savedAddresses.map((addr, index) => (
                    <div key={index} className="flex items-center gap-2 bg-zinc-950/50 rounded-xl p-2 group">
                      <button
                        onClick={() => quickAddAddress(addr)}
                        className="flex-1 text-left text-sm text-zinc-300 hover:text-white truncate px-2"
                        title={addr}
                      >
                        {addr}
                      </button>
                      <button
                        onClick={() => removeSavedAddress(addr)}
                        className="text-zinc-600 hover:text-red-400 p-1 transition-all"
                        title="Remove from saved"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Find Button */}
            <button
              onClick={handleFindOptimal}
              disabled={userLocations.length < 1}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-2xl transition-all shadow-lg shadow-emerald-500/20"
            >
              Find Optimal Courses
            </button>

            {/* Course Recommendations */}
            {optimalCourses.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider px-1">
                  Top Recommendations
                </h3>
                {optimalCourses.map((course, index) => {
                  const Icon = rankIcons[index] || ChevronRight;
                  const isSelected = selectedCourse?.id === course.id;
                  return (
                    <button
                      key={course.id}
                      onClick={() => handleSelectCourse(course)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        isSelected 
                          ? `${rankBgColors[index]} ring-1 ring-inset ring-white/10` 
                          : 'bg-zinc-900/30 border-zinc-800 hover:bg-zinc-900/60 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? 'bg-white/5' : 'bg-zinc-800'}`}>
                          <Icon className={`w-4 h-4 ${rankColors[index]}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-zinc-100 text-sm truncate">{course.name}</h4>
                          <p className="text-xs text-zinc-500 mt-0.5 truncate">{course.address}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-xs text-zinc-400">
                              <span className="text-emerald-400 font-medium">{formatTime(course.averageTime)}</span> avg
                            </span>
                            <span className="text-xs text-zinc-400">
                              ${course.adultPrice.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Course Details */}
            {selectedCourse?.distances && (
              <div className="bg-gradient-to-br from-zinc-900 to-zinc-900/50 border border-zinc-800 rounded-2xl p-5">
                <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-4">
                  Drive Time Breakdown
                </h3>
                <div className="space-y-2">
                  {selectedCourse.distances.map((dist, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b border-zinc-800/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-md bg-violet-500/10 flex items-center justify-center text-xs text-violet-400">
                          {index + 1}
                        </div>
                        <span className="text-sm text-zinc-400 truncate max-w-[180px]">{dist.address}</span>
                      </div>
                      <span className="text-sm font-medium text-zinc-200">{formatTime(dist.time)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-sm text-zinc-500">Total drive time</span>
                  <span className="text-lg font-semibold text-emerald-400">{formatTime(selectedCourse.totalTime)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Map */}
          <div className="xl:col-span-8">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 sticky top-24">
              <div className="rounded-xl overflow-hidden bg-zinc-950" style={{ height: '600px' }}>
                <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '600px', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapView center={mapCenter} zoom={mapZoom} />
                  
                  {/* Golf course markers */}
                  {eligibleCourses.map(course => {
                    const isOptimal = optimalCourses.some(c => c.id === course.id);
                    const isSelected = selectedCourse?.id === course.id;
                    const rank = optimalCourses.findIndex(c => c.id === course.id);
                    
                    return (
                      <Marker
                        key={course.id}
                        position={[course.lat, course.lng]}
                        icon={isOptimal ? optimalIcon : golfIcon}
                        eventHandlers={{
                          click: () => handleSelectCourse(course)
                        }}
                      >
                        <Popup>
                          <div className="text-sm">
                            <div className="flex items-center gap-2 mb-1">
                              {rank >= 0 && rank < 3 && React.createElement(rankIcons[rank], { className: `w-4 h-4 ${rankColors[rank]}` })}
                              <strong className={isOptimal ? 'text-emerald-600' : ''}>{course.name}</strong>
                            </div>
                            <p className="text-zinc-600">{course.address}</p>
                            <p className="text-emerald-600 font-medium mt-1">${course.adultPrice.toLocaleString()}</p>
                            
                            {/* Distance info - calculate on the fly if not in optimalCourses */}
                            {(() => {
                              if (userLocations.length === 0) return null;
                              
                              // Try to get from optimalCourses first
                              let travelData = optimalCourses.find(c => c.id === course.id);
                              
                              // If not found, calculate on the fly
                              if (!travelData) {
                                travelData = calculateCourseTravel(course, userLocations);
                              }
                              
                              if (!travelData) return null;
                              
                              return (
                                <div className="mt-2 pt-2 border-t border-zinc-200">
                                  <p className="text-blue-600 text-xs">
                                    <strong>Avg drive:</strong> {formatTime(travelData.averageTime)}
                                  </p>
                                  <p className="text-zinc-500 text-xs">
                                    Total: {formatTime(travelData.totalTime)} for {userLocations.length} people
                                  </p>
                                  {travelData.distances && (
                                    <div className="mt-1 text-xs text-zinc-400">
                                      {travelData.distances.map((d, i) => (
                                        <div key={i}>Loc {i+1}: {formatTime(d.time)}</div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}

                  {/* User location markers */}
                  {userLocations.map((loc, index) => (
                    <Marker
                      key={`user-${index}`}
                      position={[loc.lat, loc.lng]}
                      icon={userIcon}
                    >
                      <Popup>
                        <div className="text-sm">
                          <strong className="text-blue-600">Location {index + 1}</strong>
                          <p className="text-zinc-600">{loc.address}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
