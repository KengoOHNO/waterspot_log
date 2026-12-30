import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  if (!lat || !lng) {
    return NextResponse.json({ error: 'lat and lng are required' }, { status: 400 });
  }

  const gsjUrl = `https://gbank.gsj.jp/seamless/v2/api/1.3.1/legend.json?point=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`;
  const gsiElevUrl = `https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?lon=${encodeURIComponent(lng)}&lat=${encodeURIComponent(lat)}&outtype=JSON`;

  const [gsjRes, elevRes] = await Promise.allSettled([
    fetch(gsjUrl, { cache: 'no-store' }),
    fetch(gsiElevUrl, { cache: 'no-store' }),
  ]);

  let geology = null;
  if (gsjRes.status === 'fulfilled' && gsjRes.value.ok) {
    try {
      geology = await gsjRes.value.json();
    } catch {
      geology = null;
    }
  }

  let elevation_m: number | null = null;
  let elevation_hsrc: string | null = null;
  if (elevRes.status === 'fulfilled' && elevRes.value.ok) {
    try {
      const elevData = await elevRes.value.json();
      const rawElev = elevData?.elevation;
      if (rawElev !== undefined && rawElev !== null && rawElev !== '-----') {
        const parsed = Number(rawElev);
        if (!Number.isNaN(parsed)) {
          elevation_m = Number(parsed.toFixed(1));
        }
      }
      if (typeof elevData?.hsrc === 'string' && elevData.hsrc !== '-----') {
        elevation_hsrc = elevData.hsrc;
      }
    } catch {
      elevation_m = null;
    }
  }

  return NextResponse.json({
    geology,
    elevation_m,
    elevation_hsrc,
  });
}
