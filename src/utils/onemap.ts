// OneMap Singapore Postal Code Geocoding Helper
// Path: src/utils/onemap.ts

export interface GeocodeResult {
  postalCode: string;
  address: string;
  latitude: number;
  longitude: number;
}

/**
 * Resolves a Singapore 6-digit postal code to coordinates and an address using the official OneMap search API.
 * @param postalCode 6-digit postal code.
 * @returns GeocodeResult object if matched, or throws an error.
 */
export async function geocodePostalCode(postalCode: string): Promise<GeocodeResult> {
  const cleaned = postalCode.trim();
  
  // Validation: must be exactly 6 digits
  if (!/^\d{6}$/.test(cleaned)) {
    throw new Error('Singapore postal codes must be exactly 6 numeric digits.');
  }

  try {
    const url = `https://www.onemap.gov.sg/api/common/elastic/search?searchVal=${cleaned}&returnGeom=Y&getAddrDetails=Y`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`OneMap API responded with HTTP status ${response.status}`);
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      throw new Error(`Postal code "${cleaned}" could not be found in Singapore database.`);
    }

    // Filter results to find an exact matching postal code or choose first
    const match = data.results.find(
      (res: any) => res.POSTAL === cleaned
    ) || data.results[0];

    if (!match.LATITUDE || !match.LONGITUDE) {
      throw new Error(`Coordinates missing in OneMap lookup for postal code "${cleaned}".`);
    }

    // Capitalize and clean up address format (e.g. BUILDING, ROAD_NAME, BLOCK)
    const block = match.BLK_NO ? `Blk ${match.BLK_NO} ` : '';
    const road = match.ROAD_NAME || '';
    const building = match.BUILDING && match.BUILDING !== 'NIL' ? `, ${match.BUILDING}` : '';
    const address = `${block}${road}${building}, Singapore ${cleaned}`.trim();

    return {
      postalCode: cleaned,
      address,
      latitude: parseFloat(match.LATITUDE),
      longitude: parseFloat(match.LONGITUDE),
    };

  } catch (error: any) {
    throw new Error(error.message || 'OneMap Search API request failed.');
  }
}
