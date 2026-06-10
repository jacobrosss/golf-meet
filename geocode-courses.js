const addresses = [
  { id: 1, name: 'The Club at Bond Head', address: '4805 7th Line, Bond Head, ON L0G 1A0' },
  { id: 2, name: 'Rebel Creek Golf Club', address: '1517 Snyder\'s Rd E, Petersburg, ON N0B 2H0' },
  { id: 3, name: 'Grey Silo Golf Course', address: '2001 University Ave E, Waterloo, ON N2J 4A8' },
  { id: 5, name: 'Batteaux Creek Golf Club', address: '7422 Sideroad 30 & 31, Nottawa, ON L0M 1H0' },
  { id: 6, name: 'Mystic Golf Club', address: '1707 Jerseyville Rd W, Ancaster, ON L0R 1R0' },
  { id: 7, name: 'Conestoga Golf & Conference Centre', address: '400 Golf Course Rd, Conestogo, ON N0B 1N0' },
  { id: 8, name: 'Dundee Golf Club', address: '1801 Queen St, New Dundee, ON N0B 2E0' },
  { id: 9, name: 'Foxwood Golf Club', address: '2777 Erb\'s Road, Baden, ON N3A 4J3' },
  { id: 10, name: 'The Oaks of St. George Golf Club', address: '269 German School Rd, Paris, ON N3L 3E1' },
  { id: 12, name: 'Settlers\' Ghost Golf Club', address: '3421 Line 1 N, Oro-Medonte, ON L0L 2L0' },
  { id: 15, name: 'Calerin Golf Club', address: '9521 10th Sideroad, Erin, ON N0B 1T0' },
  { id: 16, name: 'Scenic Woods Golf Club', address: '185 Golf Club Rd, Hannon, ON L0R 1P0' },
  { id: 17, name: 'Uplands Golf & Ski Club', address: '46 Uplands Ave, Thornhill, ON L4J 1K8' },
  { id: 18, name: 'Brookfield Golf Club', address: '3700 Beaverdale Rd, Cambridge, ON N3H 4R6' },
  { id: 19, name: 'Arkona Fairways Golf Club', address: '8562 Townsend Line, Arkona, ON N0M 1B0' },
  { id: 20, name: 'Ironwood Golf Club', address: '70969 Morrison Line, Exeter, ON N0M 1S3' },
  { id: 21, name: 'Orangeville Golf Club', address: '20485 Willoughby Rd, Orangeville, ON L9W 2Z7' },
  { id: 22, name: 'The Fox Golf Club', address: '15058 Elginfield Rd, Granton, ON N0M 1V0' },
  { id: 23, name: 'Westminster Trails Golf Club', address: '2465 Westminster Dr, London, ON N6N 1L7' },
  { id: 24, name: 'Tamarack Ridge Golf Club', address: '3950 Cromarty Dr, Putnam, ON N0L 2B0' },
  { id: 25, name: 'Beaverdale Golf Club', address: '1171 Kossuth Rd, Cambridge, ON N3H 4R6' },
  { id: 26, name: 'Maple Ridge Golf Club', address: '3950 Dundas St E, London, ON N5V 5C6' },
  { id: 27, name: 'Oshawa Airport Golf Club', address: '1145 Thornton Rd N, Oshawa, ON L1H 7K4' },
  { id: 28, name: 'Brant Valley Golf Club', address: '128 Governors Rd E, St George, ON N0E 1N0' },
  { id: 29, name: 'Burford Golf Links', address: '120 Golf Links Rd, Burford, ON N0E 1A0' },
  { id: 30, name: 'Cobble Hills Golf Club', address: '5714 Cobble Hills Rd, Thamesford, ON N0M 2M0' },
  { id: 31, name: 'Kingswell Glen Golf Club', address: '4300 Garden Crescent, Petrolia, ON N0N 1R0' },
  { id: 32, name: 'Acton Golf Club', address: '4955 Dublin Line, Acton, ON L7J 2M2' },
  { id: 33, name: 'Exeter Golf Club', address: '40374 Kirkton Rd, Centralia, ON N0M 1K0' },
  { id: 34, name: 'Forest Golf Club & Inn', address: '102 Main St S, Forest, ON' },
  { id: 35, name: 'Ridgetown Golf & Curling Club', address: '12438 Golf Course Line, Ridgetown, ON N0P 2C0' },
  { id: 36, name: 'Sand Hills Golf Resort', address: '9767 Port Franks Rd, Thedford, ON N0M 2N0' },
  { id: 37, name: 'Hornby Glen Golf Club', address: '8286 Hornby Rd, Halton Hills, ON L7G 4S5' }
];

async function geocodeAddress(address) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Ontario, Canada')}`;
  const response = await fetch(url);
  const data = await response.json();
  if (data && data.length > 0) {
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon)
    };
  }
  return null;
}

async function geocodeAll() {
  const results = [];
  for (const course of addresses) {
    console.log(`Geocoding: ${course.name}`);
    const coords = await geocodeAddress(course.address);
    if (coords) {
      results.push({
        id: course.id,
        name: course.name,
        address: course.address,
        lat: coords.lat,
        lng: coords.lng
      });
      console.log(`  -> ${coords.lat}, ${coords.lng}`);
    } else {
      console.log(`  -> FAILED`);
    }
    // Rate limiting - wait 1 second between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n=== RESULTS ===');
  console.log(JSON.stringify(results, null, 2));
}

geocodeAll();
