// Use relative URL in production (nginx proxies /api to backend)
// Use localhost in development
const API_URL = import.meta.env.PROD ? '/api' : 'http://localhost:3001/api';

export async function fetchCourses() {
  const response = await fetch(`${API_URL}/courses`);
  if (!response.ok) throw new Error('Failed to fetch courses');
  return response.json();
}

export async function fetchGeocodedCourses() {
  const response = await fetch(`${API_URL}/courses/geocoded`);
  if (!response.ok) throw new Error('Failed to fetch courses');
  return response.json();
}

export async function geocodeCourse(id) {
  const response = await fetch(`${API_URL}/courses/${id}/geocode`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to geocode course');
  return response.json();
}
