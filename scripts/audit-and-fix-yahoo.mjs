import fs from 'node:fs';
import path from 'node:path';

const envPath = path.join(process.cwd(), '.env.local');
const envRaw = fs.readFileSync(envPath, 'utf8');
const env = {};
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const YAHOO_APP_ID =
  env.YAHOO_CLIENT_ID ||
  'dmVyPTIwMjUwNyZpZD11UHFsYzV0VkRrJmhhc2g9TkRFeE1HWTBNakU0WmpkbE1UWmpZUQ';

const PREF_CODES = {
  北海道: '01', 青森県: '02', 岩手県: '03', 宮城県: '04', 秋田県: '05',
  山形県: '06', 福島県: '07', 茨城県: '08', 栃木県: '09', 群馬県: '10',
  埼玉県: '11', 千葉県: '12', 東京都: '13', 神奈川県: '14', 新潟県: '15',
  富山県: '16', 石川県: '17', 福井県: '18', 山梨県: '19', 長野県: '20',
  岐阜県: '21', 静岡県: '22', 愛知県: '23', 三重県: '24', 滋賀県: '25',
  京都府: '26', 大阪府: '27', 兵庫県: '28', 奈良県: '29', 和歌山県: '30',
  鳥取県: '31', 島根県: '32', 岡山県: '33', 広島県: '34', 山口県: '35',
  徳島県: '36', 香川県: '37', 愛媛県: '38', 高知県: '39', 福岡県: '40',
  佐賀県: '41', 長崎県: '42', 熊本県: '43', 大分県: '44', 宮崎県: '45',
  鹿児島県: '46', 沖縄県: '47',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function normalizeName(str) {
  return str
    .replace(/（.*?）/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[“”"「」]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function parseAreaFromDesc(desc) {
  if (!desc) return null;
  const m = desc.match(/No\.\d+／([^）)]+)/);
  return m ? m[1].trim() : null;
}

function getPrefInfo(area) {
  const m = area.match(/^(北海道|東京都|(?:京都|大阪)府|.{2,3}県)(.*)$/);
  if (!m) return { pref: '', muni: area, code: null };
  return { pref: m[1], muni: m[2].replace(/^.+郡/, ''), code: PREF_CODES[m[1]] || null };
}

// 企業(0404)・官公庁(0401)・商業販売(02)・飲食(01)・宿泊(0405)・医療(0402)・交通(0408)を厳格除外
function scoreStrictYahooFeature(feature, spotName, muni) {
  const name = feature?.Name || '';
  const addr = feature?.Property?.Address || '';
  const genres = Array.isArray(feature?.Property?.Genre) ? feature.Property.Genre : [];
  const genreCodes = genres.map((g) => String(g.Code || ''));

  const blockedPrefixes = ['01', '02', '0401', '0402', '0403', '0404', '0405', '0408', '0409'];
  if (genreCodes.some((c) => blockedPrefixes.some((p) => c.startsWith(p)))) {
    return -100;
  }

  // 社名・店舗名・役所名らしい文字列を除外
  if (
    /(?:株式会社|有限会社|合同会社|工場|営業所|支店|本社|事務所|組合|協同組合|役場|市役所|区役所|町役場|村役場|支所|公民館|センター|販売|ストア|ショップ|そば|うどん|ラーメン|食堂|カフェ|喫茶|旅館|ホテル|駅|バス停|駐車場)/.test(
      name
    )
  ) {
    return -100;
  }

  let score = 0;
  const cleanTarget = normalizeName(spotName);
  const normHit = normalizeName(name);

  if (normHit === cleanTarget) score += 100;
  else if (normHit.includes(cleanTarget) || cleanTarget.includes(normHit)) score += 60;
  else {
    const parts = cleanTarget.split('・').filter((p) => p.length >= 2);
    if (parts.some((p) => normHit.includes(p))) score += 45;
  }

  if (muni && addr.includes(muni)) score += 30;
  // 名所・観光・自然・公園・寺社ジャンル(03系 / 0406 / 0407)のみ加点
  if (genreCodes.some((c) => c.startsWith('03') || c.startsWith('0406') || c.startsWith('0407'))) {
    score += 30;
  }
  if (/(?:湧水|清水|名水|水源|冷泉|霊水|泉|滝|渓谷|渓流|川|池|堰|井戸|水穴|水場)/.test(name)) {
    score += 20;
  }

  return score;
}

async function getMuniCenter(area) {
  try {
    const res = await fetch(
      `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(area)}`
    );
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0 && list[0]?.geometry?.coordinates) {
        const [lng, lat] = list[0].geometry.coordinates;
        return { lat: Number(lat), lng: Number(lng) };
      }
    }
  } catch {}
  return null;
}

async function searchStrictYahoo(spotName, area) {
  const { muni, code } = getPrefInfo(area);
  const cleanName = normalizeName(spotName);
  const parts = cleanName.split('・').filter((p) => p.length >= 2);
  const queries = Array.from(new Set([`${cleanName} ${muni}`, cleanName, ...parts]));

  for (const q of queries) {
    const url = new URL('https://map.yahooapis.jp/search/local/V1/localSearch');
    url.searchParams.set('appid', YAHOO_APP_ID);
    url.searchParams.set('query', q);
    if (code) url.searchParams.set('ac', code);
    url.searchParams.set('results', '10');
    url.searchParams.set('output', 'json');

    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const features = Array.isArray(data?.Feature) ? data.Feature : [];

      let best = null;
      let bestScore = 0;

      for (const f of features) {
        const s = scoreStrictYahooFeature(f, spotName, muni);
        if (s > bestScore && f?.Geometry?.Coordinates) {
          const [lngStr, latStr] = String(f.Geometry.Coordinates).split(',');
          const lat = Number(Number(latStr).toFixed(6));
          const lng = Number(Number(lngStr).toFixed(6));
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            bestScore = s;
            best = { lat, lng, hitName: f.Name };
          }
        }
      }

      if (best && bestScore >= 40) return best;
    } catch {}
    await sleep(100);
  }
  return null;
}

async function fetchElevationAndGeology(lat, lng) {
  const gsjUrl = `https://gbank.gsj.jp/seamless/v2/api/1.3.1/legend.json?point=${lat},${lng}`;
  const elevUrl = `https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?lon=${lng}&lat=${lat}&outtype=JSON`;

  const [gsjRes, elevRes] = await Promise.allSettled([fetch(gsjUrl), fetch(elevUrl)]);

  let geology = null;
  if (gsjRes.status === 'fulfilled' && gsjRes.value.ok) {
    try {
      geology = await gsjRes.value.json();
    } catch {}
  }

  let elevation_m = null;
  if (elevRes.status === 'fulfilled' && elevRes.value.ok) {
    try {
      const eData = await elevRes.value.json();
      if (eData?.elevation !== undefined && eData?.elevation !== '-----') {
        const n = Number(eData.elevation);
        if (!Number.isNaN(n)) elevation_m = Number(n.toFixed(1));
      }
    } catch {}
  }

  const hasRgb =
    geology &&
    typeof geology.r === 'number' &&
    typeof geology.g === 'number' &&
    typeof geology.b === 'number';

  return {
    elevation_m,
    geology_symbol: geology?.symbol || null,
    geology_age: geology?.formationAge_ja || null,
    geology_group: geology?.group_ja || null,
    geology_lithology: geology?.lithology_ja || null,
    geology_color: hasRgb ? `rgb(${geology.r}, ${geology.g}, ${geology.b})` : null,
  };
}

async function main() {
  const listRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_all_springs`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  const spots = await listRes.json();
  const meisuiSpots = spots.filter((s) => (s.description || '').includes('名水百選'));

  console.log(`名水百選 ${meisuiSpots.length} 件の座標を点検・再補正しています...\n`);

  let fixedCount = 0;
  const stillAtCityHall = [];

  for (const spot of meisuiSpots) {
    const area = parseAreaFromDesc(spot.description);
    if (!area) continue;

    const strictHit = await searchStrictYahoo(spot.name, area);
    if (strictHit) {
      const movedKm = haversineKm(spot.lat, spot.lng, strictHit.lat, strictHit.lng);
      if (movedKm > 0.05) {
        const meta = await fetchElevationAndGeology(strictHit.lat, strictHit.lng);
        await fetch(`${SUPABASE_URL}/rest/v1/rpc/fix_meisui_spot_location`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            p_name: spot.name,
            p_description: spot.description,
            p_lat: strictHit.lat,
            p_lng: strictHit.lng,
            p_elevation_m: meta.elevation_m,
            p_geology_symbol: meta.geology_symbol,
            p_geology_age: meta.geology_age,
            p_geology_group: meta.geology_group,
            p_geology_lithology: meta.lithology_ja,
            p_geology_color: meta.geology_color,
          }),
        });
        fixedCount++;
        console.log(
          `[企業除外・再修正] ${spot.name} -> (${strictHit.lat}, ${strictHit.lng}) [${strictHit.hitName}]`
        );
      }
      continue;
    }

    // 厳格検索でも見つからない地点が「役場付近(300m以内)」にあるかチェック
    const muniCenter = await getMuniCenter(area);
    if (muniCenter) {
      const distKm = haversineKm(spot.lat, spot.lng, muniCenter.lat, muniCenter.lng);
      if (distKm < 0.3) {
        stillAtCityHall.push({ name: spot.name, area });
      }
    }
    await sleep(80);
  }

  console.log('\n================ 点検・再修正結果 ================');
  console.log(`・企業/会社誤爆を除外して本来の名所へ修正: ${fixedCount}件`);
  console.log(`・現在も役場付近(300m以内)に残っている要手動調整地点: ${stillAtCityHall.length}件`);
  if (stillAtCityHall.length > 0) {
    console.log('\n--- 役場付近に残っている地点（下の解決策2の1行コピペ欄ですぐ直せます） ---');
    stillAtCityHall.forEach((x) => console.log(`・${x.name}（${x.area}）`));
  }
}

main();
