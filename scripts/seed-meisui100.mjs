import fs from 'node:fs';
import path from 'node:path';

// .env.local から Supabase 接続情報を読み込み
const envPath = path.join(process.cwd(), '.env.local');
const envRaw = fs.readFileSync(envPath, 'utf8');
const env = {};
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('.env.local の Supabase URL / Key が見つかりません');
  process.exit(1);
}

// 環境省選定 昭和の名水百選（全100選）
const MEISUI_100 = [
  { no: 1, name: '羊蹄のふきだし湧水', area: '北海道虻田郡京極町', cat: 'spring' },
  { no: 2, name: '甘露泉水', area: '北海道利尻郡利尻富士町', cat: 'spring' },
  { no: 3, name: 'ナイベツ川湧水', area: '北海道千歳市', cat: 'spring' },
  { no: 4, name: '富田の清水', area: '青森県弘前市', cat: 'spring' },
  { no: 5, name: '渾神の清水', area: '青森県平川市', cat: 'spring' },
  { no: 6, name: '金沢清水', area: '岩手県八幡平市', cat: 'spring' },
  { no: 7, name: '龍泉洞地底湖の水', area: '岩手県下閉伊郡岩泉町', cat: 'spring' },
  { no: 8, name: '桂葉清水', area: '宮城県栗原市', cat: 'spring' },
  { no: 9, name: '広瀬川', area: '宮城県仙台市', cat: 'riverside' },
  { no: 10, name: '六郷湧水群', area: '秋田県仙北郡美郷町', cat: 'spring' },
  { no: 11, name: '力水', area: '秋田県湯沢市', cat: 'spring' },
  { no: 12, name: '月山山麓湧水群', area: '山形県西村山郡西川町', cat: 'spring' },
  { no: 13, name: '小見川', area: '山形県東根市', cat: 'spring' },
  { no: 14, name: '磐梯西山麓湧水群', area: '福島県耶麻郡磐梯町', cat: 'spring' },
  { no: 15, name: '小野川湧水', area: '福島県耶麻郡北塩原村', cat: 'spring' },
  { no: 16, name: '八溝川湧水群', area: '茨城県久慈郡大子町', cat: 'spring' },
  { no: 17, name: '出流原弁天池湧水', area: '栃木県佐野市', cat: 'spring' },
  { no: 18, name: '尚仁沢湧水', area: '栃木県塩谷郡塩谷町', cat: 'spring' },
  { no: 19, name: '雄川堰', area: '群馬県甘楽郡甘楽町', cat: 'canal' },
  { no: 20, name: '箱島湧水', area: '群馬県吾妻郡東吾妻町', cat: 'spring' },
  { no: 21, name: '風布川・日本水', area: '埼玉県大里郡寄居町', cat: 'spring' },
  { no: 22, name: '熊野の清水', area: '千葉県長生郡長南町', cat: 'spring' },
  { no: 23, name: 'お鷹の道・真姿の池湧水群', area: '東京都国分寺市', cat: 'spring' },
  { no: 24, name: '御岳渓流', area: '東京都青梅市', cat: 'stream_waterfall' },
  { no: 25, name: '秦野盆地湧水群', area: '神奈川県秦野市', cat: 'spring' },
  { no: 26, name: '洒水の滝・滝沢川', area: '神奈川県足柄上郡山北町', cat: 'stream_waterfall' },
  { no: 27, name: '竜ヶ窪の水', area: '新潟県中魚沼郡津南町', cat: 'spring' },
  { no: 28, name: '杜々の森湧水', area: '新潟県長岡市', cat: 'spring' },
  { no: 29, name: '黒部川扇状地湧水群', area: '富山県黒部市', cat: 'spring' },
  { no: 30, name: '穴の谷の霊水', area: '富山県中新川郡上市町', cat: 'spring' },
  { no: 31, name: '立山玉殿の湧水', area: '富山県中新川郡立山町', cat: 'spring' },
  { no: 32, name: '瓜裂の清水', area: '富山県砺波市', cat: 'spring' },
  { no: 33, name: '弘法池の水', area: '石川県白山市', cat: 'spring' },
  { no: 34, name: '古和秀水', area: '石川県輪島市', cat: 'spring' },
  { no: 35, name: '御手洗池', area: '石川県七尾市', cat: 'spring' },
  { no: 36, name: '瓜割の滝', area: '福井県三方上中郡若狭町', cat: 'stream_waterfall' },
  { no: 37, name: '御清水', area: '福井県大野市', cat: 'spring' },
  { no: 38, name: '鵜の瀬', area: '福井県小浜市', cat: 'riverside' },
  { no: 39, name: '忍野八海', area: '山梨県南都留郡忍野村', cat: 'spring' },
  { no: 40, name: '八ヶ岳南麓高原湧水群', area: '山梨県北杜市', cat: 'spring' },
  { no: 41, name: '白州・尾白川', area: '山梨県北杜市', cat: 'stream_waterfall' },
  { no: 42, name: '猿庫の泉', area: '長野県飯田市', cat: 'spring' },
  { no: 43, name: '安曇野わさび田湧水群', area: '長野県安曇野市', cat: 'spring' },
  { no: 44, name: '姫川源流湧水', area: '長野県北安曇郡白馬村', cat: 'spring' },
  { no: 45, name: '宗祇水（白雲水）', area: '岐阜県郡上市', cat: 'spring' },
  { no: 46, name: '長良川（中流域）', area: '岐阜県美濃市', cat: 'riverside' },
  { no: 47, name: '養老の滝・菊水泉', area: '岐阜県養老郡養老町', cat: 'stream_waterfall' },
  { no: 48, name: '柿田川湧水群', area: '静岡県駿東郡清水町', cat: 'spring' },
  { no: 49, name: '木曽川（中流域）', area: '愛知県犬山市', cat: 'riverside' },
  { no: 50, name: '智積養水', area: '三重県四日市市', cat: 'canal' },
  { no: 51, name: '恵利原の水穴（天の岩戸）', area: '三重県志摩市', cat: 'spring' },
  { no: 52, name: '十王村の水', area: '滋賀県彦根市', cat: 'spring' },
  { no: 53, name: '泉神社湧水', area: '滋賀県米原市', cat: 'spring' },
  { no: 54, name: '伏見の御香水', area: '京都府京都市伏見区', cat: 'spring' },
  { no: 55, name: '磯清水', area: '京都府宮津市', cat: 'spring' },
  { no: 56, name: '離宮の水', area: '大阪府三島郡島本町', cat: 'spring' },
  { no: 57, name: '宮水', area: '兵庫県西宮市', cat: 'spring' },
  { no: 58, name: '布引渓流', area: '兵庫県神戸市中央区', cat: 'stream_waterfall' },
  { no: 59, name: '千種川', area: '兵庫県宍粟市', cat: 'riverside' },
  { no: 60, name: '洞川湧水群', area: '奈良県吉野郡天川村', cat: 'spring' },
  { no: 61, name: '野中の清水', area: '和歌山県田辺市', cat: 'spring' },
  { no: 62, name: '紀三井寺の三井水', area: '和歌山県和歌山市', cat: 'spring' },
  { no: 63, name: '天の真名井', area: '鳥取県米子市', cat: 'spring' },
  { no: 64, name: '天川の水', area: '島根県隠岐郡海士町', cat: 'spring' },
  { no: 65, name: '壇鏡の滝湧水', area: '島根県隠岐郡隠岐の島町', cat: 'stream_waterfall' },
  { no: 66, name: '塩釜の冷泉', area: '岡山県真庭市', cat: 'spring' },
  { no: 67, name: '雄町の冷泉', area: '岡山県岡山市中区', cat: 'spring' },
  { no: 68, name: '岩井', area: '岡山県苫田郡鏡野町', cat: 'spring' },
  { no: 69, name: '太田川（中流域）', area: '広島県広島市安佐北区', cat: 'riverside' },
  { no: 70, name: '今出川清水（出合清水）', area: '広島県安芸郡府中町', cat: 'spring' },
  { no: 71, name: '別府弁天池湧水', area: '山口県美祢市', cat: 'spring' },
  { no: 72, name: '桜井戸', area: '山口県岩国市', cat: 'spring' },
  { no: 73, name: '寂地川', area: '山口県岩国市', cat: 'stream_waterfall' },
  { no: 74, name: '江川の湧水', area: '徳島県吉野川市', cat: 'spring' },
  { no: 75, name: '剣山御神水', area: '徳島県三好市', cat: 'spring' },
  { no: 76, name: '湯船の水', area: '香川県小豆郡小豆島町', cat: 'spring' },
  { no: 77, name: 'うちぬき', area: '愛媛県西条市', cat: 'spring' },
  { no: 78, name: '杖の淵', area: '愛媛県松山市', cat: 'spring' },
  { no: 79, name: '観音水', area: '愛媛県西予市', cat: 'spring' },
  { no: 80, name: '四万十川', area: '高知県四万十市', cat: 'riverside' },
  { no: 81, name: '安徳水', area: '高知県高岡郡越知町', cat: 'spring' },
  { no: 82, name: '清水湧水', area: '福岡県うきは市', cat: 'spring' },
  { no: 83, name: '不老水', area: '福岡県福岡市西区', cat: 'spring' },
  { no: 84, name: '竜門の清水', area: '佐賀県西松浦郡有田町', cat: 'stream_waterfall' },
  { no: 85, name: '清水川', area: '佐賀県小城市', cat: 'riverside' },
  { no: 86, name: '島原湧水群', area: '長崎県島原市', cat: 'spring' },
  { no: 87, name: '轟渓流', area: '長崎県諫早市', cat: 'stream_waterfall' },
  { no: 88, name: '轟水源', area: '熊本県宇土市', cat: 'spring' },
  { no: 89, name: '白川水源', area: '熊本県阿蘇郡南阿蘇村', cat: 'spring' },
  { no: 90, name: '菊池水源', area: '熊本県菊池市', cat: 'stream_waterfall' },
  { no: 91, name: '池山水源', area: '熊本県阿蘇郡産山村', cat: 'spring' },
  { no: 92, name: '男池湧水群', area: '大分県由布市', cat: 'spring' },
  { no: 93, name: '竹田湧水群', area: '大分県竹田市', cat: 'spring' },
  { no: 94, name: '白山川', area: '大分県豊後大野市', cat: 'riverside' },
  { no: 95, name: '出の山湧水', area: '宮崎県小林市', cat: 'spring' },
  { no: 96, name: '綾川湧水群', area: '宮崎県東諸県郡綾町', cat: 'riverside' },
  { no: 97, name: '屋久島宮之浦岳流水', area: '鹿児島県熊毛郡屋久島町', cat: 'stream_waterfall' },
  { no: 98, name: '霧島山麓丸池湧水', area: '鹿児島県姶良郡湧水町', cat: 'spring' },
  { no: 99, name: '清水の湧水', area: '鹿児島県南九州市', cat: 'spring' },
  { no: 100, name: '垣花樋川', area: '沖縄県南城市', cat: 'spring' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 国土地理院 ジオコーディングAPIで代表座標を取得
async function geocodeSpot(name, area) {
  const cleanName = name.replace(/（.*?）/g, '').split('・')[0].trim();
  const queries = [`${area} ${cleanName}`, cleanName, area];

  for (const q of queries) {
    try {
      const res = await fetch(
        `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`
      );
      if (!res.ok) continue;
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0 && list[0]?.geometry?.coordinates) {
        const [lng, lat] = list[0].geometry.coordinates;
        return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      }
    } catch {
      // 次のフォールバッククエリへ
    }
  }
  return null;
}

// 地理院標高 ＆ 産総研地質図V2 を取得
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
  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  console.log('名水百選（100件）の座標・標高・地質取得と登録を開始します...');

  for (const item of MEISUI_100) {
    const coords = await geocodeSpot(item.name, item.area);
    if (!coords) {
      console.warn(`[座標取得失敗] No.${item.no} ${item.name}`);
      failed++;
      continue;
    }

    const meta = await fetchElevationAndGeology(coords.lat, coords.lng);

    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/seed_meisui_spot`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_name: item.name,
        p_topography_type: item.cat,
        p_description: `環境省選定 名水百選（No.${item.no}／${item.area}）`,
        p_lat: coords.lat,
        p_lng: coords.lng,
        p_elevation_m: meta.elevation_m,
        p_geology_symbol: meta.geology_symbol,
        p_geology_age: meta.geology_age,
        p_geology_group: meta.geology_group,
        p_geology_lithology: meta.geology_lithology,
        p_geology_color: meta.geology_color,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[登録失敗] No.${item.no} ${item.name}: ${errText}`);
      failed++;
    } else {
      const status = await res.json();
      if (status === 'skipped') {
        skipped++;
        console.log(`[スキップ済] No.${item.no} ${item.name}`);
      } else {
        inserted++;
        console.log(
          `[登録完了 ${inserted}/100] No.${item.no} ${item.name} (標高:${meta.elevation_m ?? '--'}m / ${meta.geology_lithology ?? '--'})`
        );
      }
    }

    await sleep(250);
  }

  console.log(`\n完了！ 新規登録: ${inserted}件 / 重複スキップ: ${skipped}件 / 失敗: ${failed}件`);
}

main();
