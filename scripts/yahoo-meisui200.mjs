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

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('.env.local の Supabase URL / Key が見つかりません');
  process.exit(1);
}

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
].map((x) => ({ ...x, era: '昭和の名水百選' }));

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
].map((x) => ({ ...x, era: '平成の名水百選' }));

const MEISUI_200 = [...SHOWA_100, ...HEISEI_100];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getPrefInfo(area) {
  const m = area.match(/^(北海道|東京都|(?:京都|大阪)府|.{2,3}県)(.*)$/);
  if (!m) return { pref: '', muni: area, code: null };
  return { pref: m[1], muni: m[2].replace(/^.+郡/, ''), code: PREF_CODES[m[1]] || null };
}

function normalizeName(str) {
  return str
    .replace(/（.*?）/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[“”"「」]/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function scoreYahooFeature(feature, item, muni) {
  const name = feature?.Name || '';
  const addr = feature?.Property?.Address || '';
  const genres = Array.isArray(feature?.Property?.Genre) ? feature.Property.Genre : [];
  const genreCodes = genres.map((g) => String(g.Code || ''));

  if (genreCodes.some((c) => c.startsWith('01'))) return -100;
  if (genreCodes.some((c) => c.startsWith('0405'))) return -100;
  if (genreCodes.some((c) => c.startsWith('0402') || c.startsWith('0403'))) return -100;
  if (/(?:そば|うどん|ラーメン|食堂|カフェ|喫茶|レストラン|旅館|ホテル|民宿|駅|バス停|駐車場)$/.test(name)) {
    return -50;
  }

  let score = 0;
  const cleanTarget = normalizeName(item.name);
  const normHit = normalizeName(name);

  if (normHit === cleanTarget) score += 100;
  else if (normHit.includes(cleanTarget) || cleanTarget.includes(normHit)) score += 60;
  else {
    const parts = cleanTarget.split('・').filter((p) => p.length >= 2);
    if (parts.some((p) => normHit.includes(p))) score += 45;
  }

  if (muni && addr.includes(muni)) score += 30;
  if (genreCodes.some((c) => c.startsWith('03') || c.startsWith('0406') || c.startsWith('0407'))) {
    score += 25;
  }
  if (/(?:湧水|清水|名水|水源|冷泉|霊水|泉|滝|渓谷|渓流|川|池|堰|井戸|水穴|水場)/.test(name)) {
    score += 20;
  }

  return score;
}

async function searchYahooLocal(item) {
  const { pref, muni, code } = getPrefInfo(item.area);
  const cleanName = normalizeName(item.name);
  const parts = cleanName.split('・').filter((p) => p.length >= 2);

  const queries = Array.from(
    new Set([`${cleanName} ${muni}`, cleanName, ...parts.map((p) => `${p} ${muni}`), ...parts])
  );

  for (const q of queries) {
    const url = new URL('https://map.yahooapis.jp/search/local/V1/localSearch');
    url.searchParams.set('appid', YAHOO_APP_ID);
    url.searchParams.set('query', q);
    if (code) url.searchParams.set('ac', code);
    url.searchParams.set('results', '10');
    url.searchParams.set('output', 'json');

    try {
      const res = await fetch(url);
      if (!res.ok) {
        const errBody = await res.text();
        if (res.status === 401 || res.status === 403) {
          throw new Error(`Yahoo API認証エラー(${res.status}): ${errBody}`);
        }
        continue;
      }

      const data = await res.json();
      const features = Array.isArray(data?.Feature) ? data.Feature : [];
      if (features.length === 0) continue;

      let best = null;
      let bestScore = 0;

      for (const f of features) {
        const s = scoreYahooFeature(f, item, muni);
        if (s > bestScore && f?.Geometry?.Coordinates) {
          const [lngStr, latStr] = String(f.Geometry.Coordinates).split(',');
          const lat = Number(Number(latStr).toFixed(6));
          const lng = Number(Number(lngStr).toFixed(6));
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            bestScore = s;
            best = {
              lat,
              lng,
              hitName: f.Name,
              hitAddr: f?.Property?.Address || pref,
            };
          }
        }
      }

      if (best && bestScore >= 35) return best;
    } catch (e) {
      if (String(e.message).includes('認証エラー')) throw e;
    }

    await sleep(120);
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
  console.log('Yahoo! ローカルサーチ API で名水百選（全200地点）の現地座標を取得中...\n');

  let updated = 0;
  const unresolved = [];
  let failed = 0;

  for (const item of MEISUI_200) {
    const hit = await searchYahooLocal(item);
    if (!hit) {
      unresolved.push(`${item.era} No.${item.no} ${item.name}（${item.area}）`);
      continue;
    }

    const meta = await fetchElevationAndGeology(hit.lat, hit.lng);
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
        p_lat: hit.lat,
        p_lng: hit.lng,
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
      updated++;
      console.log(
        `[修正完了 ${updated}/200] ${item.name} -> (${hit.lat}, ${hit.lng}) [Yahoo: ${hit.hitName} / ${hit.hitAddr}]`
      );
    }

    await sleep(100);
  }

  console.log('\n================ Yahoo! API 完了レポート ================');
  console.log(`・正確な座標へ修正: ${updated}件`);
  console.log(`・未一致（手動微調整対象）: ${unresolved.length}件`);
  console.log(`・DBエラー: ${failed}件`);

  if (unresolved.length > 0) {
    console.log('\n--- 未一致リスト ---');
    unresolved.forEach((u) => console.log('・' + u));
  }
}

main();
