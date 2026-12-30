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

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('.env.local の Supabase URL / Key が見つかりません');
  process.exit(1);
}

const SHOWA_100 = [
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
].map((x) => ({
  ...x,
  era: '昭和の名水百選',
  envUrl: `https://water-pub.env.go.jp/water-pub/mizu-site/meisui/data/index.asp?info=${x.no}`,
}));

const HEISEI_100 = [
  { no: 1, name: '大雪旭岳源水', area: '北海道上川郡東川町', cat: 'spring' },
  { no: 2, name: '仁宇布の冷水と十六滝', area: '北海道中川郡美深町', cat: 'stream_waterfall' },
  { no: 3, name: '沼袋の水', area: '青森県十和田市', cat: 'spring' },
  { no: 4, name: '沸壷池の清水', area: '青森県西津軽郡深浦町', cat: 'spring' },
  { no: 5, name: '湧つぼ', area: '青森県北津軽郡中泊町', cat: 'spring' },
  { no: 6, name: '大慈清水・青龍水', area: '岩手県盛岡市', cat: 'spring' },
  { no: 7, name: '中津川綱取ダム下流', area: '岩手県盛岡市', cat: 'riverside' },
  { no: 8, name: '須川岳秘水ぶなの恵み', area: '岩手県一関市', cat: 'spring' },
  { no: 9, name: '獅子ケ鼻湿原“出壷”', area: '秋田県にかほ市', cat: 'spring' },
  { no: 10, name: '元滝伏流水', area: '秋田県にかほ市', cat: 'stream_waterfall' },
  { no: 11, name: '立谷沢川', area: '山形県東田川郡庄内町', cat: 'riverside' },
  { no: 12, name: '荒川（福島市）', area: '福島県福島市', cat: 'riverside' },
  { no: 13, name: '栂峰渓流水', area: '福島県喜多方市', cat: 'stream_waterfall' },
  { no: 14, name: '右近清水', area: '福島県相馬郡新地町', cat: 'spring' },
  { no: 15, name: '泉が森湧水及びイトヨの里泉が森公園', area: '茨城県日立市', cat: 'spring' },
  { no: 16, name: '神流川源流', area: '群馬県多野郡上野村', cat: 'stream_waterfall' },
  { no: 17, name: '尾瀬の郷片品湧水群', area: '群馬県利根郡片品村', cat: 'spring' },
  { no: 18, name: '元荒川ムサシトミヨ生息地', area: '埼玉県熊谷市', cat: 'riverside' },
  { no: 19, name: '武甲山伏流水', area: '埼玉県秩父市', cat: 'spring' },
  { no: 20, name: '妙音沢', area: '埼玉県新座市', cat: 'stream_waterfall' },
  { no: 21, name: '毘沙門水', area: '埼玉県秩父郡小鹿野町', cat: 'spring' },
  { no: 22, name: '生きた水・久留里', area: '千葉県君津市', cat: 'spring' },
  { no: 23, name: '落合川と南沢湧水群', area: '東京都東久留米市', cat: 'spring' },
  { no: 24, name: '清左衛門地獄池', area: '神奈川県南足柄市', cat: 'spring' },
  { no: 25, name: '吉祥清水', area: '新潟県村上市', cat: 'spring' },
  { no: 26, name: '宇棚の清水', area: '新潟県妙高市', cat: 'spring' },
  { no: 27, name: '大出口泉水', area: '新潟県上越市', cat: 'spring' },
  { no: 28, name: '荒川（関川村・村上市・胎内市）', area: '新潟県岩船郡関川村', cat: 'riverside' },
  { no: 29, name: 'いたち川の水辺と清水', area: '富山県富山市', cat: 'riverside' },
  { no: 30, name: '弓の清水', area: '富山県高岡市', cat: 'spring' },
  { no: 31, name: '行田の沢清水', area: '富山県滑川市', cat: 'spring' },
  { no: 32, name: '不動滝の霊水', area: '富山県南砺市', cat: 'spring' },
  { no: 33, name: '藤瀬の水', area: '石川県七尾市', cat: 'spring' },
  { no: 34, name: '桜生水', area: '石川県小松市', cat: 'spring' },
  { no: 35, name: '白山美川伏流水群', area: '石川県白山市', cat: 'spring' },
  { no: 36, name: '遣水観音霊水', area: '石川県能美市', cat: 'spring' },
  { no: 37, name: '雲城水', area: '福井県小浜市', cat: 'spring' },
  { no: 38, name: '本願清水', area: '福井県大野市', cat: 'spring' },
  { no: 39, name: '熊川宿前川', area: '福井県三方上中郡若狭町', cat: 'canal' },
  { no: 40, name: '御岳昇仙峡', area: '山梨県甲府市', cat: 'stream_waterfall' },
  { no: 41, name: '十日市場・夏狩湧水群', area: '山梨県都留市', cat: 'spring' },
  { no: 42, name: '西沢渓谷', area: '山梨県山梨市', cat: 'stream_waterfall' },
  { no: 43, name: '金峰山・瑞牆山源流', area: '山梨県北杜市', cat: 'stream_waterfall' },
  { no: 44, name: 'まつもと城下町湧水群', area: '長野県松本市', cat: 'spring' },
  { no: 45, name: '観音霊水', area: '長野県飯田市', cat: 'spring' },
  { no: 46, name: '木曽川源流の里 水木沢', area: '長野県木曽郡木祖村', cat: 'stream_waterfall' },
  { no: 47, name: '龍興寺清水', area: '長野県下高井郡木島平村', cat: 'spring' },
  { no: 48, name: '達目洞（逆川上流）', area: '岐阜県岐阜市', cat: 'riverside' },
  { no: 49, name: '加賀野八幡神社井戸', area: '岐阜県大垣市', cat: 'spring' },
  { no: 50, name: '和良川', area: '岐阜県郡上市', cat: 'riverside' },
  { no: 51, name: '馬瀬川上流', area: '岐阜県下呂市', cat: 'riverside' },
  { no: 52, name: '安倍川', area: '静岡県静岡市', cat: 'riverside' },
  { no: 53, name: '阿多古川', area: '静岡県浜松市', cat: 'riverside' },
  { no: 54, name: '源兵衛川', area: '静岡県三島市', cat: 'canal' },
  { no: 55, name: '湧玉池・神田川', area: '静岡県富士宮市', cat: 'spring' },
  { no: 56, name: '鳥川ホタルの里湧水群', area: '愛知県岡崎市', cat: 'spring' },
  { no: 57, name: '八曽滝', area: '愛知県犬山市', cat: 'stream_waterfall' },
  { no: 58, name: '赤目四十八滝', area: '三重県名張市', cat: 'stream_waterfall' },
  { no: 59, name: '堂来清水', area: '滋賀県長浜市', cat: 'spring' },
  { no: 60, name: '針江の生水', area: '滋賀県高島市', cat: 'spring' },
  { no: 61, name: '居醒の清水', area: '滋賀県米原市', cat: 'spring' },
  { no: 62, name: '山比古湧水', area: '滋賀県愛知郡愛荘町', cat: 'spring' },
  { no: 63, name: '大杉の清水', area: '京都府舞鶴市', cat: 'spring' },
  { no: 64, name: '真名井の清水', area: '京都府舞鶴市', cat: 'spring' },
  { no: 65, name: '玉川', area: '京都府綴喜郡井手町', cat: 'riverside' },
  { no: 66, name: '松か井の水', area: '兵庫県多可郡多可町', cat: 'spring' },
  { no: 67, name: 'かつらの千年水', area: '兵庫県美方郡香美町', cat: 'spring' },
  { no: 68, name: '曽爾高原湧水群', area: '奈良県宇陀郡曽爾村', cat: 'spring' },
  { no: 69, name: '七滝八壷', area: '奈良県吉野郡東吉野村', cat: 'stream_waterfall' },
  { no: 70, name: '熊野川（川の古道）', area: '和歌山県新宮市', cat: 'riverside' },
  { no: 71, name: '那智の滝', area: '和歌山県東牟婁郡那智勝浦町', cat: 'stream_waterfall' },
  { no: 72, name: '古座川', area: '和歌山県東牟婁郡古座川町', cat: 'riverside' },
  { no: 73, name: '布勢の清水', area: '鳥取県鳥取市', cat: 'spring' },
  { no: 74, name: '宇野地蔵ダキ', area: '鳥取県東伯郡湯梨浜町', cat: 'spring' },
  { no: 75, name: '地蔵滝の泉', area: '鳥取県西伯郡伯耆町', cat: 'spring' },
  { no: 76, name: '浜山湧水群', area: '島根県出雲市', cat: 'spring' },
  { no: 77, name: '鷹入の滝', area: '島根県安来市', cat: 'stream_waterfall' },
  { no: 78, name: '一本杉の湧水', area: '島根県鹿足郡吉賀町', cat: 'spring' },
  { no: 79, name: '夏日の極上水', area: '岡山県新見市', cat: 'spring' },
  { no: 80, name: '桂の滝', area: '広島県呉市', cat: 'stream_waterfall' },
  { no: 81, name: '八王子よみがえりの水', area: '広島県山県郡北広島町', cat: 'spring' },
  { no: 82, name: '三明戸湧水・阿字雄の滝', area: '山口県萩市', cat: 'spring' },
  { no: 83, name: '潮音洞・清流通り', area: '山口県周南市', cat: 'canal' },
  { no: 84, name: '海部川', area: '徳島県海部郡海陽町', cat: 'riverside' },
  { no: 85, name: '楠井の泉', area: '香川県高松市', cat: 'spring' },
  { no: 86, name: 'つづら淵', area: '愛媛県新居浜市', cat: 'spring' },
  { no: 87, name: '鏡川', area: '高知県高知市', cat: 'riverside' },
  { no: 88, name: '黒尊川', area: '高知県四万十市', cat: 'riverside' },
  { no: 89, name: '岩屋湧水', area: '福岡県朝倉郡東峰村', cat: 'spring' },
  { no: 90, name: '水前寺江津湖湧水群', area: '熊本県熊本市', cat: 'spring' },
  { no: 91, name: '金峰山湧水群', area: '熊本県熊本市', cat: 'spring' },
  { no: 92, name: '南阿蘇村湧水群', area: '熊本県阿蘇郡南阿蘇村', cat: 'spring' },
  { no: 93, name: '六嘉湧水群・浮島', area: '熊本県上益城郡嘉島町', cat: 'spring' },
  { no: 94, name: '下園妙見様湧水', area: '大分県玖珠郡玖珠町', cat: 'spring' },
  { no: 95, name: '妙見神水', area: '宮崎県西臼杵郡五ヶ瀬町', cat: 'spring' },
  { no: 96, name: '甲突池', area: '鹿児島県鹿児島市', cat: 'spring' },
  { no: 97, name: '唐船峡京田湧水', area: '鹿児島県指宿市', cat: 'spring' },
  { no: 98, name: '普現堂湧水源', area: '鹿児島県志布志市', cat: 'spring' },
  { no: 99, name: 'ジッキョヌホー', area: '鹿児島県大島郡知名町', cat: 'spring' },
  { no: 100, name: '荻道大城湧水群', area: '沖縄県中頭郡北中城村', cat: 'spring' },
].map((x) => ({
  ...x,
  era: '平成の名水百選',
  envUrl: `https://water-pub.env.go.jp/water-pub/mizu-site/newmeisui/data/index.asp?info=${x.no}`,
}));

const MEISUI_200 = [...SHOWA_100, ...HEISEI_100];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = {
  'User-Agent': 'MiotsukushiFieldMapBot/3.0 (https://github.com/KengoOHNO/waterspot_log)',
};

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

function normalizeTitle(str) {
  return str
    .replace(/（.*?）/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[“”"「」]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function getPrefecture(area) {
  const m = area.match(/^(北海道|東京都|(?:京都|大阪)府|.{2,3}県)/);
  return m ? m[1] : '';
}

function decodeHtmlSmart(buffer) {
  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (utf8Text.includes('名水百選')) return utf8Text;
  try {
    const sjisText = new TextDecoder('shift_jis', { fatal: false }).decode(buffer);
    if (sjisText.includes('名水百選')) return sjisText;
  } catch {}
  return utf8Text;
}

function htmlToLines(html) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const withBreaks = withoutScripts.replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/dd|\/dt)[^>]*>/gi, '\n');
  const stripped = withBreaks
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  return stripped
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// 環境省詳細ページから「埋め込み座標」「大字・番地レベルの所在地」「アクセス欄駅名」を抽出
async function fetchEnvDetailInfo(item) {
  try {
    const res = await fetch(item.envUrl, { headers: UA });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const html = decodeHtmlSmart(buf);

    // 1. HTML内に埋め込み地図（iframe等）の緯度・経度パラメータがあるか確認
    let embeddedCoords = null;
    const coordPatterns = [
      /(?:ll|q|center|latlng)=([2-4]\d\.\d{4,})[,%2C]+(1[2-5]\d\.\d{4,})/i,
      /"lat"\s*:\s*([2-4]\d\.\d{4,})\s*,\s*"(?:lng|lon)"\s*:\s*(1[2-5]\d\.\d{4,})/i,
    ];
    for (const pat of coordPatterns) {
      const m = html.match(pat);
      if (m) {
        const lat = Number(Number(m[1]).toFixed(6));
        const lng = Number(Number(m[2]).toFixed(6));
        if (lat >= 24 && lat <= 46 && lng >= 122 && lng <= 154) {
          embeddedCoords = { lat, lng };
          break;
        }
      }
    }

    // 2. 「お問い合わせ」（自治体役場の住所）より前の本文から詳細所在地を抽出
    const mainHtml = html.split(/お問い合わせ/)[0] || html;
    const mainLines = htmlToLines(mainHtml);
    const pref = getPrefecture(item.area);

    let detailAddress = null;
    for (const line of mainLines) {
      if (!pref || !line.includes(pref)) continue;
      // 郵便番号行や「北海道 東北 関東...」ナビ行を除外
      if (line.includes('〒') || line.includes('北海道 東北')) continue;

      // 「都道府県＋市区町村＋大字/町名/番地」のパターン抽出
      const addrRegex = new RegExp(
        `(${pref}[^\\s（(「」【】、。]{2,35})`
      );
      const m = line.match(addrRegex);
      if (m && m[1]) {
        const candidate = m[1].trim();
        // 市町村名より長い（＝大字・町字・番地が含まれている）ものを優先採用
        if (candidate.length > item.area.length + 1) {
          detailAddress = candidate;
          break;
        } else if (!detailAddress) {
          detailAddress = candidate;
        }
      }
    }

    // 3. 「アクセス」欄から最寄り駅・バス停を抽出（詳細住所が市町村止まりの場合の補助用）
    const accessPart = html.split(/アクセス/)[1]?.split(/お問い合わせ/)[0] || '';
    const accessLines = htmlToLines(accessPart);
    const transitStops = [];
    for (const l of accessLines) {
      const m = l.match(/「([^」]{2,20})」\s*(?:下車|駅)/);
      if (m && m[1]) {
        transitStops.push(m[1]);
      }
    }

    return {
      embeddedCoords,
      detailAddress,
      transitStops,
    };
  } catch {
    return null;
  }
}

// 国土地理院 AddressSearch API 単発クエリ
async function queryGsiAddress(q) {
  try {
    const res = await fetch(
      `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`
    );
    if (!res.ok) return null;
    const list = await res.json();
    if (Array.isArray(list) && list.length > 0 && list[0]?.geometry?.coordinates) {
      const [lng, lat] = list[0].geometry.coordinates;
      return {
        lat: Number(Number(lat).toFixed(6)),
        lng: Number(Number(lng).toFixed(6)),
        title: list[0]?.properties?.title || q,
      };
    }
  } catch {}
  return null;
}

// 市区町村の中心座標（市役所位置の判定基準）
const muniCenterCache = new Map();
async function getMuniCenter(area) {
  if (muniCenterCache.has(area)) return muniCenterCache.get(area);
  const hit = await queryGsiAddress(area);
  muniCenterCache.set(area, hit);
  return hit;
}

// 大字・番地レベルの所在地を段階的に正規化して国土地理院APIでジオコーディング
async function geocodeDetailAddress(detailAddress, area) {
  if (!detailAddress) return null;
  const muniCenter = await getMuniCenter(area);

  // 「地先」「周辺」「付近」「他」などのsuffixを除去した段階クエリを生成
  const base = detailAddress
    .replace(/(?:地先|周辺|付近|一帯|ほか|他|外)$/g, '')
    .replace(/～.*$/, '')
    .replace(/・.*$/, '')
    .trim();

  const candidates = new Set([
    base,
    base.replace(/大字|字/g, ''),
    base.replace(/\d+番地.*$/, '').replace(/\d+[-－]\d+.*$/, '').replace(/\d+$/, '').trim(),
    base
      .replace(/大字|字/g, '')
      .replace(/\d+番地.*$/, '')
      .replace(/\d+[-－]\d+.*$/, '')
      .replace(/\d+$/, '')
      .trim(),
  ]);

  for (const q of candidates) {
    if (!q || q.length <= area.length) continue;
    const hit = await queryGsiAddress(q);
    if (!hit) continue;

    if (muniCenter) {
      const distFromCityHallKm = haversineKm(hit.lat, hit.lng, muniCenter.lat, muniCenter.lng);
      // 市区町村中心と100m以内の場合は市役所フォールバックとみなしてスキップ
      if (distFromCityHallKm < 0.1) continue;
      // 同じ自治体から35km以上離れた誤爆を除外
      if (distFromCityHallKm > 35) continue;
    }

    return {
      lat: hit.lat,
      lng: hit.lng,
      source: `環境省所在地(${q} -> ${hit.title})`,
    };
  }
  return null;
}

// 補完用：Wikidata / Wikipedia カテゴリ座標プール
async function loadWikiFallbackPool() {
  const map = new Map();
  for (const cat of ['Category:名水百選', 'Category:平成の名水百選']) {
    let gcmcontinue = '';
    do {
      const url = new URL('https://ja.wikipedia.org/w/api.php');
      url.searchParams.set('action', 'query');
      url.searchParams.set('format', 'json');
      url.searchParams.set('generator', 'categorymembers');
      url.searchParams.set('gcmtitle', cat);
      url.searchParams.set('gcmtype', 'page');
      url.searchParams.set('gcmlimit', '500');
      url.searchParams.set('prop', 'coordinates');
      if (gcmcontinue) url.searchParams.set('gcmcontinue', gcmcontinue);

      const res = await fetch(url, { headers: UA });
      if (!res.ok) break;
      const data = await res.json();
      for (const p of Object.values(data?.query?.pages || {})) {
        if (Array.isArray(p.coordinates) && p.coordinates.length > 0 && !map.has(p.title)) {
          map.set(p.title, {
            title: p.title,
            norm: normalizeTitle(p.title),
            lat: Number(p.coordinates[0].lat.toFixed(6)),
            lng: Number(p.coordinates[0].lon.toFixed(6)),
          });
        }
      }
      gcmcontinue = data?.continue?.gcmcontinue || '';
    } while (gcmcontinue);
  }
  return Array.from(map.values());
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
  console.log('環境省・名水百選／平成の名水百選 公式詳細ページ（全200件）から所在地を取得中...\n');
  const wikiPool = await loadWikiFallbackPool();

  let updatedByEnvAddr = 0;
  let updatedByFallback = 0;
  const unresolved = [];
  let failed = 0;

  for (const item of MEISUI_200) {
    const muniCenter = await getMuniCenter(item.area);
    const envInfo = await fetchEnvDetailInfo(item);
    let resolved = null;

    // 1. 環境省ページ内の埋め込み地図座標
    if (envInfo?.embeddedCoords) {
      const { lat, lng } = envInfo.embeddedCoords;
      if (!muniCenter || haversineKm(lat, lng, muniCenter.lat, muniCenter.lng) <= 35) {
        resolved = { lat, lng, source: '環境省埋め込み座標', isDirectEnv: true };
      }
    }

    // 2. 環境省ページの大字・番地レベルの所在地をジオコーディング
    if (!resolved && envInfo?.detailAddress) {
      const geo = await geocodeDetailAddress(envInfo.detailAddress, item.area);
      if (geo) {
        resolved = { ...geo, isDirectEnv: true };
      }
    }

    // 3. Wikipediaカテゴリ（同じ市区町村から35km以内）で補完
    if (!resolved) {
      const norm = normalizeTitle(item.name);
      const parts = norm.split('・').filter((p) => p.length >= 3);
      const wikiHit = wikiPool.find(
        (w) =>
          (!muniCenter || haversineKm(w.lat, w.lng, muniCenter.lat, muniCenter.lng) <= 35) &&
          (w.norm === norm || parts.some((p) => w.norm.includes(p)))
      );
      if (wikiHit) {
        resolved = {
          lat: wikiHit.lat,
          lng: wikiHit.lng,
          source: `Wikipedia補完(${wikiHit.title})`,
          isDirectEnv: false,
        };
      }
    }

    // 4. 環境省「アクセス」欄の最寄り駅・バス停地名で補完
    if (!resolved && envInfo?.transitStops?.length > 0) {
      const pref = getPrefecture(item.area);
      for (const stop of envInfo.transitStops) {
        const cleanStop = stop.replace(/(?:駅|バス停)$/, '');
        const hit = await queryGsiAddress(`${pref} ${cleanStop}`);
        if (hit && muniCenter) {
          const d = haversineKm(hit.lat, hit.lng, muniCenter.lat, muniCenter.lng);
          if (d >= 0.1 && d <= 25) {
            resolved = {
              lat: hit.lat,
              lng: hit.lng,
              source: `環境省アクセス最寄(${stop})`,
              isDirectEnv: false,
            };
            break;
          }
        }
      }
    }

    if (!resolved) {
      unresolved.push(
        `${item.era} No.${item.no} ${item.name}（記載所在地: ${envInfo?.detailAddress || item.area}）`
      );
      await sleep(250);
      continue;
    }

    const meta = await fetchElevationAndGeology(resolved.lat, resolved.lng);
    const description = `環境省選定 ${item.era}（No.${item.no}／${item.area}）`;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fix_meisui_spot_location`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_name: item.name,
        p_description: description,
        p_lat: resolved.lat,
        p_lng: resolved.lng,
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
      console.error(`[DB更新エラー] ${item.name}: ${errText}`);
      failed++;
    } else {
      if (resolved.isDirectEnv) updatedByEnvAddr++;
      else updatedByFallback++;

      console.log(
        `[更新 ${updatedByEnvAddr + updatedByFallback}/200] ${item.era} No.${item.no} ${item.name} -> (${resolved.lat}, ${resolved.lng}) [${resolved.source}]`
      );
    }

    await sleep(300);
  }

  console.log('\n================ 完了レポート ================');
  console.log(`・環境省詳細所在地から直接ジオコーディング成功: ${updatedByEnvAddr}件`);
  console.log(`・アクセス最寄駅/Wikipediaから距離検証補完成功: ${updatedByFallback}件`);
  console.log(`・未一致（市役所誤爆防止のためスキップ）: ${unresolved.length}件`);
  console.log(`・DBエラー: ${failed}件`);

  if (unresolved.length > 0) {
    console.log('\n--- 未一致リスト（アプリ画面の「位置・情報を調整」で手動調整可） ---');
    unresolved.forEach((u) => console.log('・' + u));
  }
}

main();
