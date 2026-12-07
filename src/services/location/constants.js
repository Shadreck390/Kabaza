// src/services/location/constants.js

// Location types
export const LOCATION_TYPES = {
  SAVED: 'saved',
  POPULAR: 'popular',
  RECENT: 'recent',
  GOOGLE: 'google',
  CURRENT: 'current'
};

// Default saved places (like home, work)
export const SAVED_PLACES = [
  {
    id: 'saved_home',
    name: 'Home',
    address: '123 Your Street, Lilongwe',
    latitude: -13.9626,
    longitude: 33.7741,
    icon: 'home',
    type: 'saved'
  },
  {
    id: 'saved_work',
    name: 'Work',
    address: '456 Office Road, Lilongwe',
    latitude: -13.9726,
    longitude: 33.7841,
    icon: 'briefcase',
    type: 'saved'
  }
];

// Popular locations in Malawi
export const POPULAR_MALAWI_LOCATIONS = [
  // ============ LILONGWE ============
  {
    id: 'popular_llw_center',
    name: 'Lilongwe City Center',
    address: 'Lilongwe, Malawi',
    latitude: -13.9626,
    longitude: 33.7741,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_llw_airport',
    name: 'Kamuzu International Airport',
    address: 'Lilongwe, Malawi',
    latitude: -13.7890,
    longitude: 33.7805,
    icon: 'flight',
    type: 'popular'
  },
  {
    id: 'popular_llw_mall',
    name: 'Crossroads Mall',
    address: 'Lilongwe, Malawi',
    latitude: -13.9750,
    longitude: 33.7867,
    icon: 'shopping',
    type: 'popular'
  },
  {
    id: 'popular_llw_hospital',
    name: 'Kamuzu Central Hospital',
    address: 'Lilongwe, Malawi',
    latitude: -13.9711,
    longitude: 33.7836,
    icon: 'hospital',
    type: 'popular'
  },
  {
    id: 'popular_llw_stadium',
    name: 'Bingu National Stadium',
    address: 'Lilongwe, Malawi',
    latitude: -13.9917,
    longitude: 33.7753,
    icon: 'stadium',
    type: 'popular'
  },
  {
    id: 'popular_llw_area3',
    name: 'Area 3 Shopping Complex',
    address: 'Lilongwe, Malawi',
    latitude: -13.9583,
    longitude: 33.7689,
    icon: 'shopping',
    type: 'popular'
  },
  // ============ BLANTYRE ============
  {
    id: 'popular_blantyre',
    name: 'Blantyre CBD',
    address: 'Blantyre, Malawi',
    latitude: -15.7861,
    longitude: 35.0058,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_blantyre_airport',
    name: 'Chileka International Airport',
    address: 'Blantyre, Malawi',
    latitude: -15.6790,
    longitude: 34.9714,
    icon: 'flight',
    type: 'popular'
  },
  {
    id: 'popular_blantyre_mall',
    name: 'Limbe Market',
    address: 'Blantyre, Malawi',
    latitude: -15.8032,
    longitude: 35.0470,
    icon: 'shopping',
    type: 'popular'
  },
  {
    id: 'popular_blantyre_queens',
    name: 'Queen Elizabeth Central Hospital',
    address: 'Blantyre, Malawi',
    latitude: -15.7963,
    longitude: 35.0119,
    icon: 'hospital',
    type: 'popular'
  },
  // ============ MZUZU ============
  {
    id: 'popular_mzuzu',
    name: 'Mzuzu',
    address: 'Mzuzu, Malawi',
    latitude: -11.4656,
    longitude: 34.0207,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_mzuzu_airport',
    name: 'Mzuzu Airport',
    address: 'Mzuzu, Malawi',
    latitude: -11.4430,
    longitude: 34.0128,
    icon: 'flight',
    type: 'popular'
  },
  {
    id: 'popular_mzuzu_university',
    name: 'Mzuzu University',
    address: 'Mzuzu, Malawi',
    latitude: -11.4433,
    longitude: 34.0333,
    icon: 'school',
    type: 'popular'
  },
  // ============ ZOMBA ============
  {
    id: 'popular_zomba',
    name: 'Zomba',
    address: 'Zomba, Malawi',
    latitude: -15.3766,
    longitude: 35.3356,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_zomba_plateau',
    name: 'Zomba Plateau',
    address: 'Zomba, Malawi',
    latitude: -15.3647,
    longitude: 35.3003,
    icon: 'mountain',
    type: 'popular'
  },
  // ============ OTHER CITIES ============
  {
    id: 'popular_karonga',
    name: 'Karonga',
    address: 'Karonga, Malawi',
    latitude: -9.9333,
    longitude: 33.9333,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_mangochi',
    name: 'Mangochi',
    address: 'Mangochi, Malawi',
    latitude: -14.4783,
    longitude: 35.2641,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_salima',
    name: 'Salima',
    address: 'Salima, Malawi',
    latitude: -13.7804,
    longitude: 34.4587,
    icon: 'city',
    type: 'popular'
  },
  {
    id: 'popular_lake_malawi',
    name: 'Lake Malawi (Cape Maclear)',
    address: 'Mangochi, Malawi',
    latitude: -14.0091,
    longitude: 34.8356,
    icon: 'lake',
    type: 'popular'
  },
  {
    id: 'popular_dedza',
    name: 'Dedza',
    address: 'Dedza, Malawi',
    latitude: -14.3780,
    longitude: 34.3333,
    icon: 'city',
    type: 'popular'
  }
];

// Search settings
export const SEARCH_DEBOUNCE_TIME = 500; // ms
export const MIN_SEARCH_CHARS = 2;