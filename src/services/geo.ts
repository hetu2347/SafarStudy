import type { DestinationPreset } from '../types';

/** Built-in directory of major transit hubs & landmarks for instant local + offline search */
export const BUILTIN_PLACES: DestinationPreset[] = [
  { id: 'hub-csmt', name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)', line: 'Central & Harbour Line', city: 'Mumbai', lat: 18.9398, lng: 72.8355, radiusMeters: 800, estimatedMinutes: 25 },
  { id: 'hub-bandra', name: 'Bandra Terminus / Station', line: 'Western & Harbour Line', city: 'Mumbai', lat: 19.0544, lng: 72.8402, radiusMeters: 800, estimatedMinutes: 18 },
  { id: 'hub-bkc', name: 'Bandra Kurla Complex (BKC)', line: 'Aqua Line 3 / Business Hub', city: 'Mumbai', lat: 19.0653, lng: 72.8682, radiusMeters: 800, estimatedMinutes: 20 },
  { id: 'hub-thane', name: 'Thane Railway Station', line: 'Central & Trans-Harbour Line', city: 'Thane', lat: 19.186, lng: 72.9759, radiusMeters: 800, estimatedMinutes: 25 },
  { id: 'hub-borivali', name: 'Borivali Station', line: 'Western Line', city: 'Mumbai', lat: 19.2291, lng: 72.8573, radiusMeters: 800, estimatedMinutes: 25 },
  { id: 'hub-kurla', name: 'Kurla Junction', line: 'Central & Harbour Line', city: 'Mumbai', lat: 19.0651, lng: 72.8794, radiusMeters: 800, estimatedMinutes: 15 },
  { id: 'hub-pune-stn', name: 'Pune Junction Railway Station', line: 'Aqua Line Metro / Rail', city: 'Pune', lat: 18.5289, lng: 73.8744, radiusMeters: 800, estimatedMinutes: 18 },
  { id: 'hub-shivajinagar', name: 'Shivajinagar Metro & Rail', line: 'Purple & Aqua Line', city: 'Pune', lat: 18.5314, lng: 73.8446, radiusMeters: 800, estimatedMinutes: 15 },
  { id: 'hub-kothrud', name: 'Vanaz / Kothrud Metro', line: 'Aqua Line Metro', city: 'Pune', lat: 18.5089, lng: 73.8077, radiusMeters: 800, estimatedMinutes: 20 },
  { id: 'hub-indiranagar', name: 'Indiranagar Metro Station', line: 'Purple Line', city: 'Bengaluru', lat: 12.9784, lng: 77.6408, radiusMeters: 800, estimatedMinutes: 16 },
  { id: 'hub-whitefield', name: 'Whitefield (Kadugodi) Metro', line: 'Purple Line', city: 'Bengaluru', lat: 12.9956, lng: 77.758, radiusMeters: 900, estimatedMinutes: 28 },
  { id: 'hub-ecity', name: 'Electronic City Phase 1', line: 'Yellow Line / IT Hub', city: 'Bengaluru', lat: 12.8452, lng: 77.6602, radiusMeters: 1000, estimatedMinutes: 30 },
  { id: 'hub-koramangala', name: 'Koramangala Water Tank / Hub', line: 'Inner Ring Road', city: 'Bengaluru', lat: 12.9352, lng: 77.6245, radiusMeters: 800, estimatedMinutes: 18 },
  { id: 'hub-kashmere', name: 'Kashmere Gate Metro', line: 'Red, Yellow & Violet Line', city: 'New Delhi', lat: 28.6675, lng: 77.2285, radiusMeters: 800, estimatedMinutes: 20 },
  { id: 'hub-hauz-khas', name: 'Hauz Khas Metro', line: 'Yellow & Magenta Line', city: 'New Delhi', lat: 28.5433, lng: 77.2066, radiusMeters: 800, estimatedMinutes: 18 },
  { id: 'hub-cybercity', name: 'Cyber City / Rapid Metro', line: 'DLF CyberHub', city: 'Gurugram', lat: 28.495, lng: 77.0895, radiusMeters: 900, estimatedMinutes: 22 },
  { id: 'hub-noida62', name: 'Noida Electronic City Metro', line: 'Blue Line', city: 'Noida', lat: 28.6279, lng: 77.3728, radiusMeters: 800, estimatedMinutes: 22 },
  { id: 'hub-hitech', name: 'HITEC City Metro Station', line: 'Blue Line', city: 'Hyderabad', lat: 17.4483, lng: 78.3834, radiusMeters: 900, estimatedMinutes: 20 },
  { id: 'hub-secunderabad', name: 'Secunderabad East / Junction', line: 'Blue & Green Line', city: 'Hyderabad', lat: 17.4337, lng: 78.5016, radiusMeters: 800, estimatedMinutes: 18 },
  { id: 'hub-chennai-central', name: 'Puratchi Thalaivar Dr. MGR Central', line: 'Blue & Green Metro', city: 'Chennai', lat: 13.0827, lng: 80.2755, radiusMeters: 800, estimatedMinutes: 20 },
  { id: 'hub-howrah', name: 'Howrah Junction / Metro', line: 'East-West Metro', city: 'Kolkata', lat: 22.5839, lng: 88.3426, radiusMeters: 800, estimatedMinutes: 20 },
];

/** Haversine distance in meters between two coordinates */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(0, Math.round(meters))} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function estimateTransitMinutes(meters: number): number {
  return Math.max(3, Math.round(meters / 466));
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

export function formatGeolocationError(err: GeolocationPositionError | Error | unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as GeolocationPositionError).code;
    if (code === 1) {
      return 'Location permission denied. Allow location access in your browser address bar, or use Timer/Demo mode.';
    }
    if (code === 2) {
      return 'Location signal unavailable right now. Ensure device Location Services are enabled.';
    }
    if (code === 3) {
      return 'GPS lock timed out. Try moving near a window or retry.';
    }
  }
  return 'Could not read live location from browser.';
}

export interface LivePositionResult {
  lat: number;
  lng: number;
  accuracy: number;
}

/** Robust current position reader: tries high accuracy, falls back to network/Wi-Fi location if timed out */
export function getCurrentPositionRobust(): Promise<LivePositionResult> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: Math.round(pos.coords.accuracy || 0),
              });
            },
            (fallbackErr) => reject(fallbackErr),
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
          );
        } else {
          reject(err);
        }
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 15000 }
    );
  });
}

/** Reverse geocode coordinates into a readable place label */
export async function reverseGeocode(lat: number, lng: number): Promise<{ name: string; line: string; city: string }> {
  const fallback = {
    name: `My Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    line: 'Live GPS Pickup',
    city: 'Current Position',
  };

  if (typeof navigator === 'undefined' || !navigator.onLine) return fallback;

  try {
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = (await res.json()) as {
        features?: Array<{
          properties?: {
            name?: string;
            street?: string;
            suburb?: string;
            district?: string;
            city?: string;
            state?: string;
          };
        }>;
      };
      const props = json.features?.[0]?.properties;
      if (props) {
        const primary = props.name || props.street || props.suburb || props.district;
        const area = [props.suburb, props.district, props.city].filter(Boolean).slice(0, 2).join(', ');
        if (primary) {
          return {
            name: primary,
            line: area || 'Live GPS Pickup',
            city: props.city || props.state || 'Current Position',
          };
        }
      }
    }
  } catch {
    // fallback to Nominatim below
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        name?: string;
        display_name?: string;
        address?: { suburb?: string; city?: string; town?: string; state?: string; road?: string };
      };
      const addr = data.address;
      const primary =
        data.name || addr?.suburb || addr?.road || data.display_name?.split(',')[0]?.trim();
      const city = addr?.city || addr?.town || addr?.state || 'Current Position';
      if (primary) {
        return {
          name: primary,
          line: [addr?.suburb, city].filter(Boolean).join(', ') || 'Live GPS Pickup',
          city,
        };
      }
    }
  } catch {
    // ignore
  }

  return fallback;
}

/** Parse raw "lat, lng" or Google Maps URLs pasted into search */
export function parseDirectCoordinates(query: string): DestinationPreset | null {
  const trimmed = query.trim();
  // Matches "@19.0760,72.8777" or "19.0760, 72.8777" or "q=19.076,72.8777"
  const match = trimmed.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return {
    id: `coord-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    name: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    line: 'Exact Coordinates',
    city: 'Custom Pin',
    lat,
    lng,
    radiusMeters: 800,
    estimatedMinutes: 15,
  };
}

/** Multi-source unlimited global place search: Coordinates + Local + Photon OSM + Nominatim OSM + Open-Meteo */
export async function searchPlaces(
  query: string,
  savedPresets: DestinationPreset[],
  biasCoords?: { lat: number; lng: number } | null
): Promise<DestinationPreset[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const directPin = parseDirectCoordinates(trimmed);
  const lower = trimmed.toLowerCase();

  const localPool = [...savedPresets, ...BUILTIN_PLACES];
  const localMatches = localPool.filter((p) => {
    const hay = `${p.name} ${p.line} ${p.city}`.toLowerCase();
    return hay.includes(lower);
  });

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!isOnline) {
    const base = directPin ? [directPin, ...localMatches] : localMatches;
    return deduplicatePlaces(base);
  }

  const biasParams = biasCoords ? `&lat=${biasCoords.lat}&lon=${biasCoords.lng}` : '';

  const photonPromise = fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=15${biasParams}`,
    { headers: { Accept: 'application/json' } }
  )
    .then(async (res) => {
      if (!res.ok) return [] as DestinationPreset[];
      const data = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            osm_id?: number;
            name?: string;
            street?: string;
            locality?: string;
            suburb?: string;
            district?: string;
            city?: string;
            state?: string;
            country?: string;
            osm_value?: string;
          };
        }>;
      };
      return (data.features || [])
        .filter((f) => f.geometry?.coordinates && f.properties)
        .map((f, idx) => {
          const [lng, lat] = f.geometry!.coordinates!;
          const p = f.properties!;
          const name = p.name || p.street || p.locality || p.suburb || p.city || trimmed;
          const lineParts = [p.street, p.suburb || p.locality, p.district, p.city].filter(
            (x) => x && x !== name
          );
          return {
            id: `photon-${p.osm_id || idx}-${lat.toFixed(4)}`,
            name,
            line: lineParts.slice(0, 2).join(', ') || p.osm_value || 'Place',
            city: p.city || p.state || p.country || 'Location',
            lat,
            lng,
            radiusMeters: 800,
            estimatedMinutes: 15,
          };
        });
    })
    .catch(() => [] as DestinationPreset[]);

  const nominatimPromise = fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=15&q=${encodeURIComponent(trimmed)}`,
    { headers: { Accept: 'application/json' } }
  )
    .then(async (res) => {
      if (!res.ok) return [] as DestinationPreset[];
      const data = (await res.json()) as Array<{
        place_id: number;
        name?: string;
        display_name: string;
        lat: string;
        lon: string;
        address?: {
          suburb?: string;
          city?: string;
          town?: string;
          village?: string;
          state_district?: string;
          state?: string;
          country?: string;
        };
      }>;
      return data.map((item) => {
        const parts = item.display_name.split(',').map((s) => s.trim());
        const addr = item.address;
        const primary = item.name || parts[0] || trimmed;
        const city =
          addr?.city || addr?.town || addr?.village || addr?.state_district || addr?.state || parts[parts.length - 2] || 'Location';
        const sub = parts.slice(1, 3).join(', ') || city;
        return {
          id: `osm-${item.place_id}`,
          name: primary,
          line: sub,
          city,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          radiusMeters: 800,
          estimatedMinutes: 15,
        };
      });
    })
    .catch(() => [] as DestinationPreset[]);

  const openMeteoPromise = fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=10&language=en&format=json`,
    { headers: { Accept: 'application/json' } }
  )
    .then(async (res) => {
      if (!res.ok) return [] as DestinationPreset[];
      const data = (await res.json()) as {
        results?: Array<{
          id: number;
          name: string;
          latitude: number;
          longitude: number;
          admin1?: string;
          admin2?: string;
          country?: string;
        }>;
      };
      return (data.results || []).map((r) => ({
        id: `om-${r.id}`,
        name: r.name,
        line: [r.admin2, r.admin1].filter(Boolean).join(', ') || r.country || 'Location',
        city: r.country || r.admin1 || 'Location',
        lat: r.latitude,
        lng: r.longitude,
        radiusMeters: 800,
        estimatedMinutes: 15,
      }));
    })
    .catch(() => [] as DestinationPreset[]);

  const [photonResults, nominatimResults, openMeteoResults] = await Promise.all([
    photonPromise,
    nominatimPromise,
    openMeteoPromise,
  ]);
  const combined = [
    ...(directPin ? [directPin] : []),
    ...localMatches,
    ...photonResults,
    ...nominatimResults,
    ...openMeteoResults,
  ];
  return deduplicatePlaces(combined).slice(0, 25);
}

function deduplicatePlaces(list: DestinationPreset[]): DestinationPreset[] {
  const unique: DestinationPreset[] = [];
  for (const item of list) {
    const normName = item.name.trim().toLowerCase();
    const isDup = unique.some((existing) => {
      const sameName = existing.name.trim().toLowerCase() === normName;
      const closeBy = haversineMeters(existing.lat, existing.lng, item.lat, item.lng) < 150;
      return sameName && closeBy;
    });
    if (!isDup && !Number.isNaN(item.lat) && !Number.isNaN(item.lng)) {
      unique.push(item);
    }
  }
  return unique;
}
