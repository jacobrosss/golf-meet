import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const courses = [
  { externalId: 1, name: 'The Club at Bond Head', address: '4805 7th Line, Bond Head, ON L0G 1A0', adultPrice: 4650 },
  { externalId: 2, name: 'Rebel Creek Golf Club', address: '1517 Snyder\'s Rd E, Petersburg, ON N0B 2H0', adultPrice: 4650 },
  { externalId: 3, name: 'Grey Silo Golf Course', address: '2001 University Ave E, Waterloo, ON N2J 4A8', adultPrice: 3900 },
  { externalId: 4, name: 'Shuswap Lake Golf Course', address: '2633 Golf Course Rd, Blind Bay, BC V0E 1H1', adultPrice: 3400 },
  { externalId: 5, name: 'Batteaux Creek Golf Club', address: '7422 Sideroad 30 & 31, Nottawa, ON L0M 1H0', adultPrice: 3250 },
  { externalId: 6, name: 'Mystic Golf Club', address: '1707 Jerseyville Rd W, Ancaster, ON L0R 1R0', adultPrice: 2995 },
  { externalId: 7, name: 'Conestoga Golf & Conference Centre', address: '400 Golf Course Rd, Conestogo, ON N0B 1N0', adultPrice: 2750 },
  { externalId: 8, name: 'Dundee Golf Club', address: '1801 Queen St, New Dundee, ON N0B 2E0', adultPrice: 2750 },
  { externalId: 9, name: 'Foxwood Golf Club', address: '2777 Erb\'s Road, Baden, ON N3A 4J3', adultPrice: 2750 },
  { externalId: 10, name: 'The Oaks of St. George Golf Club', address: '269 German School Rd, Paris, ON N3L 3E1', adultPrice: 2750 },
  { externalId: 11, name: 'Salmon Arm Golf Club (Champions)', address: '2811 10 Ave NE, Salmon Arm, BC V1E 2S4', adultPrice: 2650 },
  { externalId: 12, name: 'Settlers\' Ghost Golf Club', address: '3421 Line 1 N, Oro-Medonte, ON L0L 2L0', adultPrice: 2530 },
  { externalId: 13, name: 'Wolf Creek Golf Resort', address: '55049 Range Rd 253, Ponoka, AB T4J 1R2', adultPrice: 2350 },
  { externalId: 14, name: 'MaraHills Golf Resort', address: '1911 Shuswap Ave, Sicamous, BC V0E 2V1', adultPrice: 2000 },
  { externalId: 15, name: 'Calerin Golf Club', address: '9521 10th Sideroad, Erin, ON N0B 1T0', adultPrice: 1950 },
  { externalId: 16, name: 'Scenic Woods Golf Club', address: '185 Golf Club Rd, Hannon, ON L0R 1P0', adultPrice: 1950 },
  { externalId: 17, name: 'Uplands Golf & Ski Club', address: '46 Uplands Ave, Thornhill, ON L4J 1K8', adultPrice: 1850 },
  { externalId: 18, name: 'Brookfield Golf Club', address: '3700 Beaverdale Rd, Cambridge, ON N3H 4R6', adultPrice: 1850 },
  { externalId: 19, name: 'Arkona Fairways Golf Club', address: '8562 Townsend Line, Arkona, ON N0M 1B0', adultPrice: 1700 },
  { externalId: 20, name: 'Ironwood Golf Club', address: '70969 Morrison Line, Exeter, ON N0M 1S3', adultPrice: 1700 },
  { externalId: 21, name: 'Orangeville Golf Club', address: '20485 Willoughby Rd, Orangeville, ON L9W 2Z7', adultPrice: 1700 },
  { externalId: 22, name: 'The Fox Golf Club', address: '15058 Elginfield Rd, Granton, ON N0M 1V0', adultPrice: 1700 },
  { externalId: 23, name: 'Westminster Trails Golf Club', address: '2465 Westminster Dr, London, ON N6N 1L7', adultPrice: 1700 },
  { externalId: 24, name: 'Tamarack Ridge Golf Club', address: '3950 Cromarty Dr, Putnam, ON N0L 2B0', adultPrice: 1700 },
  { externalId: 25, name: 'Beaverdale Golf Club', address: '1171 Kossuth Rd, Cambridge, ON N3H 4R6', adultPrice: 1630 },
  { externalId: 26, name: 'Maple Ridge Golf Club', address: '3950 Dundas St E, London, ON N5V 5C6', adultPrice: 1630 },
  { externalId: 27, name: 'Oshawa Airport Golf Club', address: '1145 Thornton Rd N, Oshawa, ON L1H 7K4', adultPrice: 1595 },
  { externalId: 28, name: 'Brant Valley Golf Club', address: '128 Governors Rd E, St George, ON N0E 1N0', adultPrice: 1470 },
  { externalId: 29, name: 'Burford Golf Links', address: '120 Golf Links Rd, Burford, ON N0E 1A0', adultPrice: 1470 },
  { externalId: 30, name: 'Cobble Hills Golf Club', address: '5714 Cobble Hills Rd, Thamesford, ON N0M 2M0', adultPrice: 1470 },
  { externalId: 31, name: 'Kingswell Glen Golf Club', address: '4300 Garden Crescent, Petrolia, ON N0N 1R0', adultPrice: 1470 },
  { externalId: 32, name: 'Acton Golf Club', address: '4955 Dublin Line, Acton, ON L7J 2M2', adultPrice: 1400 },
  { externalId: 33, name: 'Exeter Golf Club', address: '40374 Kirkton Rd, Centralia, ON N0M 1K0', adultPrice: 1210 },
  { externalId: 34, name: 'Forest Golf Club & Inn', address: '102 Main St S, Forest, ON', adultPrice: 1210 },
  { externalId: 35, name: 'Ridgetown Golf & Curling Club', address: '12438 Golf Course Line, Ridgetown, ON N0P 2C0', adultPrice: 1210 },
  { externalId: 36, name: 'Sand Hills Golf Resort', address: '9767 Port Franks Rd, Thedford, ON N0M 2N0', adultPrice: 1210 },
  { externalId: 37, name: 'Hornby Glen Golf Club', address: '8286 Hornby Rd, Halton Hills, ON L7G 4S5', adultPrice: 1210 }
];

async function main() {
  console.log('Seeding courses...');
  
  for (const course of courses) {
    await prisma.course.upsert({
      where: { externalId: course.externalId },
      update: course,
      create: course
    });
  }
  
  console.log(`Seeded ${courses.length} courses`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
