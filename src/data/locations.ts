// Rough geographic coordinates (lat / lon in degrees) for each entity's
// primary headquarters or the individual's primary base. Not precise enough
// for address-level mapping — intended for world-map display only.

export interface GeoLocation {
  city: string
  country: string
  lat: number
  lon: number
}

export const LOCATIONS: Record<string, GeoLocation> = {
  "ed-zitron": { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  "better-offline": { city: "San Antonio", country: "USA", lat: 29.42, lon: -98.49 },
  "paris-marx": { city: "Montréal", country: "Canada", lat: 45.5, lon: -73.57 },
  "tech-wont-save-us": { city: "Montréal", country: "Canada", lat: 45.5, lon: -73.57 },
  "brian-merchant": { city: "Los Angeles", country: "USA", lat: 34.05, lon: -118.24 },
  "cory-doctorow": { city: "Los Angeles", country: "USA", lat: 34.05, lon: -118.24 },
  "404-media": { city: "Brooklyn", country: "USA", lat: 40.68, lon: -73.94 },
  iheart: { city: "San Antonio", country: "USA", lat: 29.42, lon: -98.49 },
  "timnit-gebru": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  dair: { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "emily-bender": { city: "Seattle", country: "USA", lat: 47.61, lon: -122.33 },
  "alex-hanna": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  mahht: { city: "Seattle", country: "USA", lat: 47.61, lon: -122.33 },
  "meredith-whittaker": { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  signal: { city: "Mountain View", country: "USA", lat: 37.39, lon: -122.08 },
  "ai-now": { city: "New York", country: "USA", lat: 40.73, lon: -73.99 },
  "safiya-noble": { city: "Los Angeles", country: "USA", lat: 34.07, lon: -118.44 },
  "karen-hao": { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  "gary-marcus": { city: "New York", country: "USA", lat: 40.73, lon: -73.99 },
  "melanie-mitchell": { city: "Santa Fe", country: "USA", lat: 35.69, lon: -105.94 },
  "erik-hoel": { city: "Boston", country: "USA", lat: 42.36, lon: -71.06 },
  "eliezer-yudkowsky": { city: "Berkeley", country: "USA", lat: 37.87, lon: -122.27 },
  miri: { city: "Berkeley", country: "USA", lat: 37.87, lon: -122.27 },
  fli: { city: "Cambridge (MA)", country: "USA", lat: 42.37, lon: -71.11 },
  "pause-ai": { city: "Utrecht", country: "Netherlands", lat: 52.09, lon: 5.12 },
  cais: { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "open-phil": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "sag-aftra": { city: "Los Angeles", country: "USA", lat: 34.05, lon: -118.24 },
  wga: { city: "Los Angeles", country: "USA", lat: 34.05, lon: -118.24 },
  nwu: { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  "authors-guild": { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  "matthew-butterick": { city: "Los Angeles", country: "USA", lat: 34.05, lon: -118.24 },
  nyt: { city: "New York", country: "USA", lat: 40.76, lon: -73.99 },
  getty: { city: "Seattle", country: "USA", lat: 47.61, lon: -122.33 },
  eff: { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  // News outlets
  guardian: { city: "London", country: "UK", lat: 51.51, lon: -0.13 },
  futurism: { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  wired: { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  bloomberg: { city: "New York", country: "USA", lat: 40.76, lon: -73.97 },
  ft: { city: "London", country: "UK", lat: 51.51, lon: -0.09 },
  "goldman-sachs": { city: "New York", country: "USA", lat: 40.71, lon: -74.01 },
  "mit-tech-review": { city: "Cambridge (MA)", country: "USA", lat: 42.37, lon: -71.11 },
  sequoia: { city: "Menlo Park", country: "USA", lat: 37.45, lon: -122.18 },
  // CHT / humane-tech cluster
  "tristan-harris": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "aza-raskin": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  cht: { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "your-undivided-attention": { city: "San Francisco", country: "USA", lat: 37.77, lon: -122.42 },
  "yuval-harari": { city: "Jerusalem", country: "Israel", lat: 31.78, lon: 35.22 },
  "mo-gawdat": { city: "Dubai", country: "UAE", lat: 25.2, lon: 55.27 },
  // AI researchers / ex-lab
  "geoffrey-hinton": { city: "Toronto", country: "Canada", lat: 43.65, lon: -79.38 },
  "stuart-russell": { city: "Berkeley", country: "USA", lat: 37.87, lon: -122.27 },
  "yoshua-bengio": { city: "Montréal", country: "Canada", lat: 45.5, lon: -73.57 },
  "helen-toner": { city: "Washington DC", country: "USA", lat: 38.9, lon: -77.04 },
  "daniel-schmachtenberger": { city: "Austin", country: "USA", lat: 30.27, lon: -97.74 },
}

export function locationFor(id: string): GeoLocation | undefined {
  return LOCATIONS[id]
}
