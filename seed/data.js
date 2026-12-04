// Initial destination and package records for local setup. All people and companies are fictional.
const destinations = [
  {
    name: 'Goa',
    location: 'Goa, India',
    category: 'Beach',
    bestSeason: 'November to February',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=82',
    description:
      'Long sandy beaches, Portuguese-era churches and relaxed seaside cafes. North Goa is lively while the south stays quiet.',
  },
  {
    name: 'Manali',
    location: 'Himachal Pradesh, India',
    category: 'Mountain',
    bestSeason: 'March to June',
    image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=82',
    description:
      'A mountain town beside the Beas river with pine forests, snow points and easy access to Solang Valley.',
  },
  {
    name: 'Jaipur',
    location: 'Rajasthan, India',
    category: 'Heritage',
    bestSeason: 'October to March',
    image: 'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1200&q=82',
    description:
      'The pink city of forts, palaces and busy bazaars. Amber Fort and Hawa Mahal are the usual first stops.',
  },
  {
    name: 'Munnar',
    location: 'Kerala, India',
    category: 'Mountain',
    bestSeason: 'September to March',
    image: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=82',
    description:
      'Rolling tea estates, cool mornings and winding roads through the Western Ghats, with waterfalls along the way.',
  },
  {
    name: 'Varanasi',
    location: 'Uttar Pradesh, India',
    category: 'Spiritual',
    bestSeason: 'October to March',
    image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=82',
    description:
      'One of the oldest living cities, known for its river ghats, evening aarti, narrow lanes and silk weaving.',
  },
  {
    name: 'Ranthambore',
    location: 'Rajasthan, India',
    category: 'Wildlife',
    bestSeason: 'October to April',
    image: 'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=1200&q=82',
    description:
      'A national park where dry forest surrounds an old hill fort. Morning and evening safaris look for tigers.',
  },
  {
    name: 'Andaman Islands',
    location: 'Andaman and Nicobar, India',
    category: 'Beach',
    bestSeason: 'November to April',
    image: 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=82',
    description:
      'Clear water, coral reefs and forested islands. Havelock is popular for snorkelling and quiet beaches.',
  },
  {
    name: 'Mumbai',
    location: 'Maharashtra, India',
    category: 'City',
    bestSeason: 'November to February',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=82',
    description:
      'A fast coastal city with colonial architecture, Marine Drive evenings, local markets and street food.',
  },
];

const packages = [
  [
    'Goa',
    'Goa beach weekend',
    'Tour',
    8999,
    3,
    20,
    ['2 nights stay', 'Breakfast', 'Airport transfer'],
  ],
  [
    'Manali',
    'Manali snow and valley tour',
    'Tour',
    14500,
    5,
    16,
    ['4 nights stay', 'Breakfast and dinner', 'Solang Valley day trip'],
  ],
  [
    'Jaipur',
    'Jaipur forts and bazaars',
    'Tour',
    7200,
    3,
    25,
    ['2 nights stay', 'Guided fort visit', 'Breakfast'],
  ],
  [
    'Munnar',
    'Tea estate cottage stay',
    'Hotel',
    5400,
    2,
    8,
    ['Cottage room', 'Breakfast', 'Estate walk'],
  ],
  [
    'Varanasi',
    'Sunrise boat ride and old city walk',
    'Activity',
    1200,
    1,
    12,
    ['Boat ride', 'Local guide', 'Tea'],
  ],
  [
    'Ranthambore',
    'Ranthambore safari break',
    'Tour',
    11800,
    3,
    12,
    ['2 nights stay', '2 jeep safaris', 'All meals'],
  ],
  [
    'Andaman Islands',
    'Havelock snorkelling day',
    'Activity',
    2600,
    1,
    15,
    ['Boat transfer', 'Snorkelling gear', 'Instructor'],
  ],
  [
    'Mumbai',
    'Harbour view city hotel',
    'Hotel',
    6800,
    2,
    10,
    ['Deluxe room', 'Breakfast', 'Late checkout'],
  ],
];

module.exports = { destinations, packages };
