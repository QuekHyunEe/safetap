import { NextResponse } from 'next/server';

// Common Singapore Postal Codes for Sandbox / Simulation Mode fallback
const POSTAL_CODE_MOCK: Record<string, { name: string; latitude: number; longitude: number; address: string }> = {
  '569830': {
    name: 'Nanyang Polytechnic',
    latitude: 1.380068,
    longitude: 103.848937,
    address: '180 Ang Mo Kio Ave 8, Singapore 569830',
  },
  '569814': {
    name: 'Ang Mo Kio Block 510',
    latitude: 1.370214,
    longitude: 103.848293,
    address: '510 Ang Mo Kio Ave 8, Singapore 569814',
  },
  '018972': {
    name: 'Marina Bay Sands',
    latitude: 1.282582,
    longitude: 103.858564,
    address: '10 Bayfront Ave, Singapore 018972',
  },
  '188065': {
    name: 'Singapore Management University',
    latitude: 1.296273,
    longitude: 103.852179,
    address: '81 Victoria St, Singapore 188065',
  },
  '308215': {
    name: 'Novena Square',
    latitude: 1.320448,
    longitude: 103.843659,
    address: '238 Thomson Rd, Singapore 308215',
  },
  '098585': {
    name: 'Resorts World Sentosa',
    latitude: 1.25621,
    longitude: 103.8219,
    address: '8 Sentosa Gateway, Singapore 098585',
  },
  '738600': {
    name: 'Woodlands Checkpoint',
    latitude: 1.442998,
    longitude: 103.7694,
    address: '21 Woodlands Crossing, Singapore 738600',
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const postalCode = searchParams.get('postal_code')?.trim();

  if (!postalCode) {
    return NextResponse.json({ error: 'postal_code query parameter is required' }, { status: 400 });
  }

  // 1. Check if mock data is available for instant response (useful for testing & offline sandbox mode)
  if (POSTAL_CODE_MOCK[postalCode]) {
    const mock = POSTAL_CODE_MOCK[postalCode];
    return NextResponse.json({
      source: 'sandbox',
      name: mock.name,
      postal_code: postalCode,
      latitude: mock.latitude,
      longitude: mock.longitude,
      address: mock.address,
    });
  }

  // 2. Query SLA OneMap API
  try {
    const oneMapUrl = `https://www.onemap.gov.sg/api/common/elastic/search?searchVal=${postalCode}&returnGeom=Y&getAddrDetails=Y&pageNum=1`;
    
    // Set a short timeout for the external API fetch to fallback to sandbox quickly if offline
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(oneMapUrl, { signal: controller.signal });
    clearTimeout(id);

    if (response.ok) {
      const data = await response.json();
      if (data.results && data.results.length > 0) {
        const firstResult = data.results[0];
        return NextResponse.json({
          source: 'onemap_api',
          name: firstResult.BUILDING !== 'NIL' ? firstResult.BUILDING : firstResult.ROAD_NAME,
          postal_code: postalCode,
          latitude: parseFloat(firstResult.LATITUDE),
          longitude: parseFloat(firstResult.LONGITUDE),
          address: firstResult.ADDRESS,
        });
      }
    }
  } catch (err) {
    console.warn(`OneMap API fetch failed or timed out: ${err}. Falling back to sandbox generator.`);
  }

  // 3. Fallback: If not in mock list and API fails/has no results, generate pseudo-random coordinates
  // representing a point in Singapore bounds to ensure the app never crashes during demos
  const seed = postalCode.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const pseudoRandom = (min: number, max: number) => {
    const x = Math.sin(seed) * 10000;
    return min + (x - Math.floor(x)) * (max - min);
  };

  // Singapore bounds: Lat 1.25 to 1.44, Lng 103.62 to 103.98
  const latitude = pseudoRandom(1.28, 1.43);
  const longitude = pseudoRandom(103.65, 103.95);

  return NextResponse.json({
    source: 'sandbox_generated',
    name: `Simulated Location (${postalCode})`,
    postal_code: postalCode,
    latitude,
    longitude,
    address: `Block ${postalCode.substring(0, 3)}, Street ${postalCode.substring(3)}, Singapore ${postalCode}`,
  });
}
