import { matchLaunchPlace, placeById, type PlaceRecord } from './placeCatalog';

export type EstimatedPlace = {
  place: PlaceRecord;
  source: 'network' | 'locale';
};

type IpWhoResponse = {
  success?: boolean;
  country_code?: string;
  region?: string;
  region_code?: string;
};

function usStateFromRegion(region?: string, regionCode?: string): PlaceRecord | null {
  if (regionCode) {
    const fromCode = placeById(`US-${regionCode.toUpperCase()}`);
    if (fromCode) return fromCode;
  }
  if (region) return matchLaunchPlace(region);
  return null;
}

function placeFromCountry(countryCode?: string | null, region?: string, regionCode?: string): PlaceRecord | null {
  const code = countryCode?.trim().toUpperCase();
  if (!code) return null;
  if (code === 'US') return usStateFromRegion(region, regionCode);
  return placeById(code);
}

async function estimateFromNetwork(): Promise<PlaceRecord | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as IpWhoResponse;
    if (json.success === false) return null;
    return placeFromCountry(json.country_code, json.region, json.region_code);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function estimateFromLocale(): PlaceRecord | null {
  const lang = typeof navigator === 'undefined' ? '' : navigator.language;
  const region = lang.split('-')[1]?.toUpperCase() ?? null;
  return placeFromCountry(region);
}

/**
 * Suggest a general place. Never returns coordinates.
 * US estimates stay at state grain; other countries stay at country grain.
 */
export async function estimateLaunchPlace(): Promise<EstimatedPlace | null> {
  const network = await estimateFromNetwork();
  if (network) return { place: network, source: 'network' };
  const locale = estimateFromLocale();
  if (locale) return { place: locale, source: 'locale' };
  return null;
}
