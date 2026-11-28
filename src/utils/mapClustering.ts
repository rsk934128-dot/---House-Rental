import { HouseRentalListing } from '../types';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface ListingCluster {
  id: string;
  lat: number;
  lng: number;
  listings: HouseRentalListing[];
  areaLabel: string;
  minRent: number;
  maxRent: number;
  avgRent: number;
  hasFeatured: boolean;
}

// Fallback coordinates for major Bangladesh areas when user-posted listings omit lat/lng
export const AREA_FALLBACK_COORDS: Record<string, Coordinates> = {
  'মিরপুর-১০': { lat: 23.8071, lng: 90.3686 },
  'মিরপুর-১': { lat: 23.7956, lng: 90.3537 },
  'মিরপুর-২': { lat: 23.8054, lng: 90.3612 },
  'ধানমন্ডি': { lat: 23.7461, lng: 90.3742 },
  'মোহাম্মদপুর': { lat: 23.7662, lng: 90.3589 },
  'উত্তরা': { lat: 23.8681, lng: 90.3986 },
  'গুলশান': { lat: 23.7925, lng: 90.4078 },
  'বনানী': { lat: 23.7937, lng: 90.4066 },
  'বসুন্ধরা আ/এ': { lat: 23.8191, lng: 90.4526 },
  'মতিঝিল': { lat: 23.733, lng: 90.4172 },
  'মালিবাগ': { lat: 23.7495, lng: 90.4126 },
  'রামপুরা': { lat: 23.7612, lng: 90.4208 },
  'খিলগাঁও': { lat: 23.7514, lng: 90.4263 },
  'লালমাটিয়া': { lat: 23.7556, lng: 90.3679 },
  'যাত্রাবাড়ী': { lat: 23.7104, lng: 90.4349 },
  'চট্টগ্রাম': { lat: 22.3569, lng: 91.7832 },
  'সিলেট': { lat: 24.8949, lng: 91.8687 },
};

const DEFAULT_DHAKA_CENTER: Coordinates = { lat: 23.7937, lng: 90.3915 };

/**
 * Deterministic tiny offset based on listing id so listings in the same area without explicit lat/lng
 * don't stack on top of the exact same coordinate when zoomed in.
 */
function getStableOffset(id: string): { dLat: number; dLng: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 10000;
  }
  const angle = ((hash % 360) * Math.PI) / 180;
  const dist = 0.0012 + ((hash % 15) * 0.00018);
  return {
    dLat: Math.sin(angle) * dist,
    dLng: Math.cos(angle) * dist,
  };
}

export function resolveListingCoords(listing: HouseRentalListing): Coordinates {
  if (
    typeof listing.latitude === 'number' &&
    typeof listing.longitude === 'number' &&
    Number.isFinite(listing.latitude) &&
    Number.isFinite(listing.longitude)
  ) {
    return { lat: listing.latitude, lng: listing.longitude };
  }

  const base = AREA_FALLBACK_COORDS[listing.area] || DEFAULT_DHAKA_CENTER;
  const offset = getStableOffset(listing.id);
  return {
    lat: base.lat + offset.dLat,
    lng: base.lng + offset.dLng,
  };
}

/**
 * Projects lat/lng to Web Mercator pixel space at a given zoom level (256px tile scale).
 */
export function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = 256 * Math.pow(2, zoom);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/**
 * Groups nearby house listings into spatial clusters based on screen pixel radius at the active zoom level.
 * At low zoom levels (11-13), listings in popular neighborhoods merge into clean cluster bubbles.
 * At high zoom levels (15+), clusters split into individual pins.
 */
export function clusterHouseListings(
  listings: HouseRentalListing[],
  zoom: number,
  radiusPx = 62
): ListingCluster[] {
  if (!listings.length) return [];

  // At high zoom (16+), show individual markers without merging unless practically identical
  const effectiveRadius = zoom >= 16 ? 12 : radiusPx;

  interface WorkingBucket {
    sumLat: number;
    sumLng: number;
    pxX: number;
    pxY: number;
    listings: HouseRentalListing[];
  }

  const buckets: WorkingBucket[] = [];

  for (const listing of listings) {
    const coords = resolveListingCoords(listing);
    const px = latLngToWorldPx(coords.lat, coords.lng, zoom);

    let matchedBucket: WorkingBucket | null = null;
    let bestDistSq = effectiveRadius * effectiveRadius;

    for (const bucket of buckets) {
      const dx = px.x - bucket.pxX;
      const dy = px.y - bucket.pxY;
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        matchedBucket = bucket;
      }
    }

    if (matchedBucket) {
      matchedBucket.listings.push(listing);
      matchedBucket.sumLat += coords.lat;
      matchedBucket.sumLng += coords.lng;
      const count = matchedBucket.listings.length;
      const centroidLat = matchedBucket.sumLat / count;
      const centroidLng = matchedBucket.sumLng / count;
      const updatedPx = latLngToWorldPx(centroidLat, centroidLng, zoom);
      matchedBucket.pxX = updatedPx.x;
      matchedBucket.pxY = updatedPx.y;
    } else {
      buckets.push({
        sumLat: coords.lat,
        sumLng: coords.lng,
        pxX: px.x,
        pxY: px.y,
        listings: [listing],
      });
    }
  }

  return buckets.map((bucket) => {
    const count = bucket.listings.length;
    const lat = bucket.sumLat / count;
    const lng = bucket.sumLng / count;

    const areaCounts: Record<string, number> = {};
    let minRent = Infinity;
    let maxRent = 0;
    let rentTotal = 0;
    let hasFeatured = false;

    for (const item of bucket.listings) {
      const safeArea = item.area || 'ঢাকা';
      const safeRent = Number.isFinite(Number(item.rentAmount)) ? Number(item.rentAmount) : 0;
      areaCounts[safeArea] = (areaCounts[safeArea] || 0) + 1;
      if (safeRent < minRent) minRent = safeRent;
      if (safeRent > maxRent) maxRent = safeRent;
      rentTotal += safeRent;
      if (item.isFeatured || (item.viewCount ?? 0) >= 140) {
        hasFeatured = true;
      }
    }

    let primaryArea = bucket.listings[0]?.area || 'ঢাকা';
    let topAreaCount = 0;
    for (const areaName of Object.keys(areaCounts)) {
      if (areaCounts[areaName] > topAreaCount) {
        topAreaCount = areaCounts[areaName];
        primaryArea = areaName;
      }
    }

    const areaCountTotal = Object.keys(areaCounts).length;
    const areaLabel =
      areaCountTotal > 1 ? `${primaryArea} ও আশপাশ` : primaryArea;

    const sortedIds = bucket.listings.map((l) => l.id).sort().join('_');

    return {
      id: `cluster-${sortedIds}`,
      lat,
      lng,
      listings: bucket.listings,
      areaLabel,
      minRent: Number.isFinite(minRent) ? minRent : 0,
      maxRent,
      avgRent: Math.round(rentTotal / count),
      hasFeatured,
    };
  });
}

export function getListingsBounds(listings: HouseRentalListing[]) {
  if (!listings.length) {
    return {
      centerLat: DEFAULT_DHAKA_CENTER.lat,
      centerLng: DEFAULT_DHAKA_CENTER.lng,
      minLat: DEFAULT_DHAKA_CENTER.lat - 0.04,
      maxLat: DEFAULT_DHAKA_CENTER.lat + 0.04,
      minLng: DEFAULT_DHAKA_CENTER.lng - 0.04,
      maxLng: DEFAULT_DHAKA_CENTER.lng + 0.04,
    };
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const item of listings) {
    const { lat, lng } = resolveListingCoords(item);
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  return {
    centerLat: (minLat + maxLat) / 2,
    centerLng: (minLng + maxLng) / 2,
    minLat,
    maxLat,
    minLng,
    maxLng,
  };
}

export function formatCompactRent(amount: number): string {
  if (amount >= 1000) {
    const k = amount / 1000;
    const formatted = Number.isInteger(k) ? k.toString() : k.toFixed(1);
    return `৳${formatted}k`;
  }
  return `৳${amount}`;
}
