import { NextRequest, NextResponse } from 'next/server';

type CachedPlace = {
  expiresAt: number;
  payload: ReverseGeocodePayload;
};

type ReverseGeocodePayload = {
  displayName: string;
  landmark?: string;
  street?: string;
  city?: string;
  state?: string;
  county?: string;
  suburb?: string;
  road?: string;
  postcode?: string;
  country?: string;
  countryCode?: string;
  plusCode?: string;
  source: string;
  attribution: string;
};

type NominatimResponse = {
  name?: string;
  display_name?: string;
  error?: string;
  address?: Record<string, string | undefined>;
};

type BigDataCloudResponse = {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
  postcode?: string;
  plusCode?: string;
  continent?: string;
};

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const REQUEST_SPACING_MS = 1100;
const cache = new Map<string, CachedPlace>();
let lastNominatimRequestAt = 0;
let nominatimQueue: Promise<void> = Promise.resolve();

export const dynamic = 'force-dynamic';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withNominatimRateLimit<T>(task: () => Promise<T>): Promise<T> {
  const previous = nominatimQueue;
  let releaseQueue!: () => void;
  nominatimQueue = new Promise<void>((resolve) => {
    releaseQueue = resolve;
  });

  await previous;

  try {
    const elapsed = Date.now() - lastNominatimRequestAt;
    if (elapsed < REQUEST_SPACING_MS) {
      await sleep(REQUEST_SPACING_MS - elapsed);
    }
    lastNominatimRequestAt = Date.now();
    return await task();
  } finally {
    releaseQueue();
  }
}

function normalizeCoordinate(value: string | null, min: number, max: number) {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function pickCity(address: Record<string, string | undefined>) {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.hamlet ||
    address.locality ||
    address.county
  );
}

function encodePlusCode(latitude: number, longitude: number): string {
  const alphabet = '23456789CFGHJMPQRVWX';
  const clampedLat = Math.max(-90, Math.min(90, latitude));
  const normLon = ((((longitude + 180) % 360) + 360) % 360) - 180;
  let latInt = Math.min(180 * 8000 - 1, Math.floor((clampedLat + 90) * 8000 + 1e-9));
  let lonInt = Math.min(360 * 8000 - 1, Math.floor((normLon + 180) * 8000 + 1e-9));

  const pairs: string[] = [];
  for (let i = 0; i < 5; i++) {
    const latDigit = alphabet[latInt % 20];
    const lonDigit = alphabet[lonInt % 20];
    pairs.unshift(`${latDigit}${lonDigit}`);
    latInt = Math.floor(latInt / 20);
    lonInt = Math.floor(lonInt / 20);
  }
  return `${pairs.slice(0, 4).join('')}+${pairs[4]}`;
}

async function readJsonSafely<T>(response: Response, providerName: string): Promise<T> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawBody = await response.text();
  if (!response.ok) {
    throw new Error(`${providerName} returned HTTP ${response.status}`);
  }
  const trimmed = rawBody.trim();
  if (!trimmed || trimmed.startsWith('<') || (contentType && !contentType.includes('json') && !trimmed.startsWith('{'))) {
    throw new Error(`${providerName} returned a non-JSON response`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(`${providerName} returned invalid JSON`);
  }
}

function normalizePayload(data: NominatimResponse, lat: number, lon: number): ReverseGeocodePayload {
  const address = data.address || {};
  const street = [
    address.house_number,
    address.road || address.pedestrian || address.footway || address.path,
  ]
    .filter(Boolean)
    .join(' ');
  const landmark =
    (data.name && data.name !== street ? data.name : undefined) ||
    address.amenity ||
    address.building ||
    address.tourism ||
    address.shop ||
    undefined;

  return {
    displayName: data.display_name || 'Location found from embedded GPS coordinates',
    landmark,
    street: street || undefined,
    city: pickCity(address),
    state: address.state || address.region,
    county: address.county,
    suburb: address.neighbourhood || address.suburb || address.quarter || address.residential || address.hamlet,
    road: address.road || address.pedestrian || address.footway,
    postcode: address.postcode,
    country: address.country,
    countryCode: address.country_code?.toUpperCase(),
    plusCode: encodePlusCode(lat, lon),
    source: 'OpenStreetMap Nominatim',
    attribution: 'Place names © OpenStreetMap contributors',
  };
}

function normalizeBigDataCloud(data: BigDataCloudResponse, lat: number, lon: number): ReverseGeocodePayload {
  const suburb = data.locality && data.locality !== data.city ? data.locality : undefined;
  const city = data.city || data.locality;
  const state = data.principalSubdivision;
  const country = data.countryName;
  const displayParts = [suburb, city, state, country].filter(Boolean);

  return {
    displayName: displayParts.join(', ') || `Coordinates ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
    city,
    state,
    suburb,
    postcode: data.postcode || undefined,
    country,
    countryCode: data.countryCode?.toUpperCase(),
    plusCode: data.plusCode || encodePlusCode(lat, lon),
    source: 'BigDataCloud Reverse Geocode',
    attribution: 'Administrative area resolution via BigDataCloud',
  };
}

async function queryNominatim(lat: number, lon: number): Promise<ReverseGeocodePayload> {
  return withNominatimRateLimit(async () => {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
    url.searchParams.set('zoom', '18');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('accept-language', 'en');

    const response = await fetch(url, {
      signal: AbortSignal.timeout(5500),
      headers: {
        Accept: 'application/json',
        Referer: 'https://www.itservicesfreetown.com/digital-tools',
        'User-Agent': 'BridgeTechITServices/1.0 (https://www.itservicesfreetown.com; support@itservicesfreetown.com)',
      },
    });

    const data = await readJsonSafely<NominatimResponse>(response, 'OpenStreetMap Nominatim');
    if (data.error) throw new Error(data.error);
    return normalizePayload(data, lat, lon);
  });
}

async function queryBigDataCloud(lat: number, lon: number): Promise<ReverseGeocodePayload> {
  const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('localityLanguage', 'en');

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json' },
  });

  const data = await readJsonSafely<BigDataCloudResponse>(response, 'BigDataCloud');
  if (!data.city && !data.locality && !data.countryName) {
    throw new Error('BigDataCloud returned no matching place');
  }
  return normalizeBigDataCloud(data, lat, lon);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = normalizeCoordinate(searchParams.get('lat'), -90, 90);
  const lon = normalizeCoordinate(searchParams.get('lon'), -180, 180);

  if (lat === null || lon === null) {
    return NextResponse.json({ error: 'Valid lat and lon query parameters are required.' }, { status: 400 });
  }

  const cacheKey = `${lat.toFixed(6)},${lon.toFixed(6)}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload);
  }

  try {
    let payload: ReverseGeocodePayload;
    try {
      payload = await queryNominatim(lat, lon);
    } catch {
      payload = await queryBigDataCloud(lat, lon);
    }

    cache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });

    return NextResponse.json(payload);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Could not resolve city/country for these GPS coordinates.';
    console.error('Reverse geocode error:', message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
