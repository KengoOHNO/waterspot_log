'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import DischargeChart from '@/components/DischargeChart';
import {
  Plus,
  Timer,
  Layers,
  X,
  Map as MapIcon,
  Satellite,
  TrainFront,
  Loader2,
  Mountain,
  CalendarClock,
  Gauge,
  User as UserIcon,
  LogOut,
  History,
  Pencil,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  LocateFixed,
  Navigation,
  Sparkles,
  Info,
  Trophy,
  Footprints,
  Bookmark,
  Eye,
  Compass,
  Gem,
  Droplets,
  MapPin,
  RotateCcw,
  RefreshCw,
  Trash2,
  ArrowUp,
  ArrowDown,
  Flame,
} from 'lucide-react';

type ReactionKey =
  | 'visited'
  | 'want_to_go'
  | 'scenic'
  | 'tourism'
  | 'geology_interest'
  | 'pure_water';

type ReactionCounts = {
  visited_count: number;
  want_to_go_count: number;
  scenic_count: number;
  tourism_count: number;
  geology_interest_count: number;
  pure_water_count: number;
  total_reactions: number;
};

type SpringSpot = ReactionCounts & {
  id: string;
  name: string;
  topography_type: string;
  description: string | null;
  lat: number;
  lng: number;
  elevation_m: number | null;
  geology_symbol: string | null;
  geology_age: string | null;
  geology_group: string | null;
  geology_lithology: string | null;
  geology_color: string | null;
  created_at: string | null;
  updated_at: string | null;
  created_by: string | null;
  created_by_name: string | null;
  updated_by_name: string | null;
  latest_flow_status: string | null;
  latest_discharge_l_min: number | null;
  latest_observed_at: string | null;
};

type DischargeLog = {
  id: string;
  measurement_level: number;
  flow_status: string;
  bottle_volume_ml: number | null;
  fill_seconds: number | null;
  discharge_l_min: number | null;
  meter_reading_m3: number | null;
  water_temp_c: number | null;
  ec_us_cm: number | null;
  ph: number | null;
  comment: string | null;
  observed_at: string;
  author_name: string | null;
};

type GeologyInfo = {
  symbol: string | null;
  formationAge_ja: string | null;
  group_ja: string | null;
  lithology_ja: string | null;
  color: string | null;
};

type ElevationInfo = {
  elevation_m: number | null;
  elevation_hsrc: string | null;
};

type UserGpsLocation = {
  lat: number;
  lng: number;
  accuracy: number | null;
};

type RankingTab =
  | 'total'
  | 'visited'
  | 'want_to_go'
  | 'scenic'
  | 'tourism'
  | 'geology_interest'
  | 'pure_water';

type RankingPeriod = 'all' | '7d' | '24h';

const RANKING_PERIODS: { key: RankingPeriod; label: string }[] = [
  { key: 'all', label: '全期間' },
  { key: '7d', label: '今週 (7日)' },
  { key: '24h', label: '急上昇 (24h)' },
];

const RANKING_TABS: { key: RankingTab; label: string }[] = [
  { key: 'total', label: '総合人気' },
  { key: 'visited', label: '行った！' },
  { key: 'want_to_go', label: '行ってみたい' },
  { key: 'scenic', label: '絶景・景観' },
  { key: 'tourism', label: '散策・観光' },
  { key: 'geology_interest', label: '地形・地質' },
  { key: 'pure_water', label: '水が清らか' },
];

const EVALUATION_TAGS: {
  key: Exclude<ReactionKey, 'visited' | 'want_to_go'>;
  label: string;
  countField: keyof ReactionCounts;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'scenic', label: '絶景・景観', countField: 'scenic_count', Icon: Eye },
  { key: 'tourism', label: '散策・観光', countField: 'tourism_count', Icon: Compass },
  {
    key: 'geology_interest',
    label: '地形・地質が面白い',
    countField: 'geology_interest_count',
    Icon: Gem,
  },
  { key: 'pure_water', label: '水が清らか', countField: 'pure_water_count', Icon: Droplets },
];

const WATER_CATEGORIES: Record<
  string,
  { label: string; shortLabel: string; badgeClass: string; defaultPinColor: string }
> = {
  spring: {
    label: '湧水・自噴水',
    shortLabel: '湧水',
    badgeClass: 'bg-[#e8f1f8] text-[#16325c] border-[#b7cde0]',
    defaultPinColor: '#16325c',
  },
  stream_waterfall: {
    label: '沢・滝',
    shortLabel: '沢・滝',
    badgeClass: 'bg-[#e6f4f6] text-[#005f73] border-[#b2d8df]',
    defaultPinColor: '#007791',
  },
  riverside: {
    label: '川辺・親水',
    shortLabel: '川辺',
    badgeClass: 'bg-[#e7f3ef] text-[#1b5e4b] border-[#b4d6cb]',
    defaultPinColor: '#1e6f5c',
  },
  canal: {
    label: '水路・用水',
    shortLabel: '水路',
    badgeClass: 'bg-[#ecebf6] text-[#2e2d6b] border-[#c5c2e2]',
    defaultPinColor: '#3a3880',
  },
  water_station: {
    label: '山・街の水場',
    shortLabel: '水場',
    badgeClass: 'bg-[#eef3e6] text-[#3a5a28] border-[#c4d4b2]',
    defaultPinColor: '#486b32',
  },
  other: {
    label: 'その他の水辺',
    shortLabel: 'その他',
    badgeClass: 'bg-[#f0ede6] text-[#4a463f] border-[#d3cbbd]',
    defaultPinColor: '#5c574f',
  },
};

function getCategorySvg(categoryKey: string, size = 16): string {
  const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"`;
  switch (categoryKey) {
    case 'spring':
      return `<svg ${common}>
        <path d="M12 15V6" />
        <path d="M8.5 9.5C8.5 7 10.2 5.5 12 5.5C13.8 5.5 15.5 7 15.5 9.5" />
        <ellipse cx="12" cy="16.5" rx="7.5" ry="2.8" />
        <path d="M7.5 19.5C9 20.3 15 20.3 16.5 19.5" />
      </svg>`;
    case 'stream_waterfall':
      return `<svg ${common}>
        <path d="M4 5h6v11" />
        <path d="M7 5v12" />
        <path d="M10 5v13" />
        <path d="M13 18c1.5-1.5 3.5-1.5 5 0" />
        <path d="M4 19.5c2 1.2 4.5 1.2 6.5 0s4.5-1.2 6.5 0 3 .8 3 .8" />
      </svg>`;
    case 'riverside':
      return `<svg ${common}>
        <path d="M3 8c3-2 6-2 9 0s6 2 9 0" />
        <path d="M3 13c3-2 6-2 9 0s6 2 9 0" />
        <path d="M3 18c3-2 6-2 9 0s6 2 9 0" />
      </svg>`;
    case 'canal':
      return `<svg ${common}>
        <path d="M5 4v16" />
        <path d="M19 4v16" />
        <path d="M9.5 6v12" />
        <path d="M14.5 6v12" />
        <path d="M12 9v6" />
      </svg>`;
    case 'water_station':
      return `<svg ${common}>
        <path d="M4 7l10 2.5" />
        <path d="M14 9.5v2" />
        <path d="M14 14.5c0 1.1-.9 2-2 2s-2-.9-2-2c0-.9 2-2.8 2-2.8s2 1.9 2 2.8z" />
        <path d="M6 19.5h12" />
      </svg>`;
    default:
      return `<svg ${common}>
        <path d="M12 3.5C12 3.5 6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3.5 12 3.5z" />
      </svg>`;
  }
}

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  cliff: 'spring',
  yatsu: 'spring',
  mountain: 'water_station',
  fan: 'spring',
};

const LEGACY_CATEGORY_LABELS: Record<string, string> = {
  cliff: '湧水・自噴水（崖線）',
  yatsu: '湧水・自噴水（谷津）',
  mountain: '山・街の水場',
  fan: '湧水・自噴水（扇状地）',
};

function normalizeCategoryKey(raw: string | null | undefined): string {
  if (!raw) return 'spring';
  if (WATER_CATEGORIES[raw]) return raw;
  return LEGACY_CATEGORY_MAP[raw] || 'other';
}

function getCategoryMeta(raw: string | null | undefined) {
  const key = normalizeCategoryKey(raw);
  const base = WATER_CATEGORIES[key] || WATER_CATEGORIES.other;
  const label = (raw && LEGACY_CATEGORY_LABELS[raw]) || base.label;
  return { key, ...base, label };
}

function getMeisuiEra(description: string | null): '昭和の名水百選' | '平成の名水百選' | null {
  if (!description) return null;
  if (description.includes('昭和の名水百選')) return '昭和の名水百選';
  if (description.includes('平成の名水百選')) return '平成の名水百選';
  if (description.includes('名水百選')) return '昭和の名水百選';
  return null;
}

const STATUS_META: Record<string, { label: string; color: string }> = {
  abundant: { label: '豊富・勢いあり', color: '#16325c' },
  steady: { label: '心地よい流れ', color: '#007791' },
  trickle: { label: 'ちょろちょろ', color: '#c48a1a' },
  dry: { label: '渇水・わずか', color: '#c53d43' },
};

const VECTOR_OVERLAY_IDS = [
  'gsi-road-casing',
  'gsi-road',
  'gsi-rail-base',
  'gsi-rail-dash',
  'gsi-anno',
];

function getNowLocalInput(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return '不明';
  const target = new Date(isoString).getTime();
  if (Number.isNaN(target)) return '不明';
  const diffSec = Math.floor((Date.now() - target) / 1000);
  if (diffSec < 60) return 'たった今';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}時間前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}日前`;
  return new Date(isoString).toLocaleDateString('ja-JP');
}

function formatDateTime(isoString: string | null): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatClockTime(isoString: string | null): string {
  if (!isoString) return '--:--:--';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '--:--:--';
  return d.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function isRecentlyUpdated(isoString: string | null): boolean {
  if (!isoString) return false;
  const target = new Date(isoString).getTime();
  return Date.now() - target < 24 * 60 * 60 * 1000;
}

function getUserDisplayName(user: User | null): string {
  if (!user) return '';
  const metaName = user.user_metadata?.display_name;
  if (typeof metaName === 'string' && metaName.trim()) return metaName.trim();
  if (user.email) return user.email.split('@')[0];
  return '旅人';
}

function getOrCreateVoterToken(): string {
  if (typeof window === 'undefined') return '';
  const storageKey = 'mizube_voter_token_v1';
  let token = window.localStorage.getItem(storageKey);
  if (!token || token.length < 8) {
    token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `anon_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(storageKey, token);
  }
  return token;
}

function createSpotMarkerElement(spot: SpringSpot, isBeingEdited = false): HTMLElement {
  const catMeta = getCategoryMeta(spot.topography_type);
  const meisuiEra = getMeisuiEra(spot.description);
  const isMeisui = meisuiEra !== null;
  const recent = isRecentlyUpdated(spot.updated_at);
  const statusColor = spot.latest_flow_status
    ? STATUS_META[spot.latest_flow_status]?.color || null
    : null;

  const root = document.createElement('div');
  root.style.cursor = 'pointer';
  root.style.userSelect = 'none';
  root.style.zIndex = isMeisui ? '5' : '2';
  root.title = `${isMeisui ? `【${meisuiEra}】` : ''}[${catMeta.shortLabel}] ${spot.name}`;

  const inner = document.createElement('div');
  inner.style.position = 'relative';
  inner.style.display = 'flex';
  inner.style.flexDirection = 'column';
  inner.style.alignItems = 'center';
  inner.style.transition = 'transform 150ms ease, filter 150ms ease, opacity 150ms ease';
  if (isBeingEdited) {
    inner.style.opacity = '0.45';
  }

  root.addEventListener('mouseenter', () => {
    inner.style.transform = 'scale(1.16) translateY(-2px)';
    root.style.zIndex = '20';
  });
  root.addEventListener('mouseleave', () => {
    inner.style.transform = 'scale(1) translateY(0)';
    root.style.zIndex = isMeisui ? '5' : '2';
  });

  if (isMeisui) {
    const outerRing = document.createElement('div');
    outerRing.style.width = '40px';
    outerRing.style.height = '40px';
    outerRing.style.borderRadius = '9999px';
    outerRing.style.padding = '3px';
    outerRing.style.background =
      meisuiEra === '平成の名水百選'
        ? 'linear-gradient(135deg, #f7df8b 0%, #c89624 55%, #8c6218 100%)'
        : 'linear-gradient(135deg, #fbe285 0%, #b8860b 55%, #78520c 100%)';
    outerRing.style.boxShadow = recent
      ? '0 0 0 3px rgba(197, 61, 67, 0.55), 0 4px 10px rgba(15, 35, 60, 0.45)'
      : '0 0 0 2px #faf7f0, 0 4px 10px rgba(15, 35, 60, 0.45)';

    const circle = document.createElement('div');
    circle.style.width = '100%';
    circle.style.height = '100%';
    circle.style.borderRadius = '9999px';
    circle.style.backgroundColor = catMeta.defaultPinColor;
    circle.style.border = '1.5px solid #fef9ec';
    circle.style.display = 'flex';
    circle.style.alignItems = 'center';
    circle.style.justifyContent = 'center';
    circle.style.color = '#fef9ec';
    circle.innerHTML = getCategorySvg(catMeta.key, 18);

    outerRing.appendChild(circle);
    inner.appendChild(outerRing);

    const seal = document.createElement('span');
    seal.textContent = '百選';
    seal.style.position = 'absolute';
    seal.style.top = '-5px';
    seal.style.right = '-8px';
    seal.style.backgroundColor = '#8c1d24';
    seal.style.color = '#fbe7a1';
    seal.style.border = '1.5px solid #f5d061';
    seal.style.borderRadius = '4px';
    seal.style.padding = '0px 3px';
    seal.style.fontSize = '8px';
    seal.style.fontWeight = '800';
    seal.style.lineHeight = '1.25';
    seal.style.letterSpacing = '-0.03em';
    seal.style.boxShadow = '0 1px 3px rgba(0,0,0,0.35)';
    inner.appendChild(seal);

    const pointer = document.createElement('div');
    pointer.style.width = '0';
    pointer.style.height = '0';
    pointer.style.borderLeft = '6px solid transparent';
    pointer.style.borderRight = '6px solid transparent';
    pointer.style.borderTop = '8px solid #b8860b';
    pointer.style.marginTop = '-1px';
    inner.appendChild(pointer);
  } else {
    const circle = document.createElement('div');
    circle.style.width = '32px';
    circle.style.height = '32px';
    circle.style.borderRadius = '9999px';
    circle.style.backgroundColor = catMeta.defaultPinColor;
    circle.style.border = '2.5px solid #faf7f0';
    circle.style.boxShadow = recent
      ? '0 0 0 3px rgba(197, 61, 67, 0.55), 0 3px 8px rgba(15, 35, 60, 0.35)'
      : '0 3px 8px rgba(15, 35, 60, 0.35)';
    circle.style.display = 'flex';
    circle.style.alignItems = 'center';
    circle.style.justifyContent = 'center';
    circle.style.color = '#faf7f0';
    circle.innerHTML = getCategorySvg(catMeta.key, 16);
    inner.appendChild(circle);

    const pointer = document.createElement('div');
    pointer.style.width = '0';
    pointer.style.height = '0';
    pointer.style.borderLeft = '5px solid transparent';
    pointer.style.borderRight = '5px solid transparent';
    pointer.style.borderTop = `7px solid ${catMeta.defaultPinColor}`;
    pointer.style.marginTop = '-1px';
    inner.appendChild(pointer);
  }

  if (statusColor) {
    const statusDot = document.createElement('span');
    statusDot.style.position = 'absolute';
    statusDot.style.bottom = '6px';
    statusDot.style.left = '-2px';
    statusDot.style.width = '10px';
    statusDot.style.height = '10px';
    statusDot.style.borderRadius = '9999px';
    statusDot.style.backgroundColor = statusColor;
    statusDot.style.border = '1.5px solid #faf7f0';
    statusDot.style.boxShadow = '0 1px 2px rgba(0,0,0,0.3)';
    inner.appendChild(statusDot);
  }

  root.appendChild(inner);
  return root;
}

function createEditPreviewMarkerElement(): HTMLElement {
  const root = document.createElement('div');
  root.style.cursor = 'grab';
  root.style.userSelect = 'none';
  root.style.zIndex = '30';
  root.title = 'ドラッグまたは地図クリックで位置を調整';

  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.alignItems = 'center';

  const badge = document.createElement('div');
  badge.textContent = '移動先（ドラッグ可）';
  badge.style.backgroundColor = '#c53d43';
  badge.style.color = '#ffffff';
  badge.style.fontSize = '10px';
  badge.style.fontWeight = '800';
  badge.style.padding = '2px 7px';
  badge.style.borderRadius = '9999px';
  badge.style.border = '1.5px solid #ffffff';
  badge.style.boxShadow = '0 2px 6px rgba(0,0,0,0.35)';
  badge.style.marginBottom = '3px';
  badge.style.whiteSpace = 'nowrap';
  wrap.appendChild(badge);

  const circle = document.createElement('div');
  circle.style.width = '36px';
  circle.style.height = '36px';
  circle.style.borderRadius = '9999px';
  circle.style.backgroundColor = '#c53d43';
  circle.style.border = '3px solid #ffffff';
  circle.style.boxShadow = '0 0 0 4px rgba(197, 61, 67, 0.35), 0 4px 12px rgba(0,0,0,0.4)';
  circle.style.display = 'flex';
  circle.style.alignItems = 'center';
  circle.style.justifyContent = 'center';
  circle.style.color = '#ffffff';
  circle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>`;
  wrap.appendChild(circle);

  const pointer = document.createElement('div');
  pointer.style.width = '0';
  pointer.style.height = '0';
  pointer.style.borderLeft = '6px solid transparent';
  pointer.style.borderRight = '6px solid transparent';
  pointer.style.borderTop = '8px solid #c53d43';
  pointer.style.marginTop = '-1px';
  wrap.appendChild(pointer);

  root.appendChild(wrap);
  return root;
}

export default function SuimyakuMapPage() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const geolocateControlRef = useRef<maplibregl.GeolocateControl | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const editPreviewMarkerRef = useRef<maplibregl.Marker | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  // Realtime 同期用 ref
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedSpotIdRef = useRef<string | null>(null);
  const rankingPeriodRef = useRef<RankingPeriod>('all');
  const prevRanksRef = useRef<Record<string, Record<string, number>>>({});

  // 認証・管理者権限ステート
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // 1クリック投票（匿名＋ログイン共通）ステート
  const [voterToken, setVoterToken] = useState<string>('');
  const [myReactions, setMyReactions] = useState<Record<string, boolean>>({});
  const [pendingReactionKey, setPendingReactionKey] = useState<string | null>(null);

  // GPS現在地ステート
  const [userLocation, setUserLocation] = useState<UserGpsLocation | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // スポット・履歴・リアルタイムランキング・フィルタ・凡例ステート
  const [spots, setSpots] = useState<SpringSpot[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [onlyMeisui, setOnlyMeisui] = useState<boolean>(false);
  const [selectedSpot, setSelectedSpot] = useState<SpringSpot | null>(null);
  const [spotLogs, setSpotLogs] = useState<DischargeLog[]>([]);
  const [showRecentUpdates, setShowRecentUpdates] = useState(false);
  const [showRanking, setShowRanking] = useState(false);
  const [rankingTab, setRankingTab] = useState<RankingTab>('total');
  const [rankingPeriod, setRankingPeriod] = useState<RankingPeriod>('all');
  const [recentReactionMap, setRecentReactionMap] = useState<Record<string, ReactionCounts>>({});
  const [isLoadingRecentRanks, setIsLoadingRecentRanks] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'live' | 'offline'>(
    'connecting'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [liveFlashBanner, setLiveFlashBanner] = useState<string | null>(null);
  const [rankDeltas, setRankDeltas] = useState<Record<string, number>>({});
  const [highlightedSpotIds, setHighlightedSpotIds] = useState<Record<string, boolean>>({});
  const [showLegend, setShowLegend] = useState(true);

  // スポット情報＆位置調整編集＆削除用ステート（管理者限定）
  const [isEditingSpot, setIsEditingSpot] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('spring');
  const [editDesc, setEditDesc] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLng, setEditLng] = useState('');
  const [editElevationInfo, setEditElevationInfo] = useState<ElevationInfo | null>(null);
  const [editGeologyInfo, setEditGeologyInfo] = useState<GeologyInfo | null>(null);
  const [isLoadingEditMeta, setIsLoadingEditMeta] = useState(false);
  const [isLocatingEditGps, setIsLocatingEditGps] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdatingSpot, setIsUpdatingSpot] = useState(false);
  const [isDeletingSpot, setIsDeletingSpot] = useState(false);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);

  // ベース地図・レイヤー表示ステート
  const [baseMap, setBaseMap] = useState<'pale' | 'photo'>('pale');
  const [showHillshade, setShowHillshade] = useState(true);
  const [showVectorOverlay, setShowVectorOverlay] = useState(true);
  const [geologyOpacity, setGeologyOpacity] = useState(0.45);

  // 新規スポット登録・地質＆標高自動取得用ステート
  const [isAddingSpot, setIsAddingSpot] = useState(false);
  const [newCoords, setNewCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordSource, setCoordSource] = useState<'map' | 'gps'>('map');
  const [geologyInfo, setGeologyInfo] = useState<GeologyInfo | null>(null);
  const [elevationInfo, setElevationInfo] = useState<ElevationInfo | null>(null);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isSavingSpot, setIsSavingSpot] = useState(false);
  const [spotError, setSpotError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('spring');
  const [newDesc, setNewDesc] = useState('');

  // クイック記録 ＆ 折りたたみ詳細計測ステート
  const [showLogForm, setShowLogForm] = useState(false);
  const [showAdvancedMetrics, setShowAdvancedMetrics] = useState(false);
  const [observedAtInput, setObservedAtInput] = useState('');
  const [flowStatus, setFlowStatus] = useState('steady');
  const [detailFlowMode, setDetailFlowMode] = useState<'none' | 'bottle' | 'direct'>('none');
  const [bottleMl, setBottleMl] = useState(500);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [directDischargeLMin, setDirectDischargeLMin] = useState('');
  const [meterReadingM3, setMeterReadingM3] = useState('');
  const [waterTemp, setWaterTemp] = useState('');
  const [ecUsCm, setEcUsCm] = useState('');
  const [phVal, setPhVal] = useState('');
  const [comment, setComment] = useState('');
  const [logError, setLogError] = useState<string | null>(null);
  const [isSavingLog, setIsSavingLog] = useState(false);

  useEffect(() => {
    selectedSpotIdRef.current = selectedSpot?.id ?? null;
  }, [selectedSpot]);

  useEffect(() => {
    rankingPeriodRef.current = rankingPeriod;
  }, [rankingPeriod]);

  // 匿名投票トークン初期化＆自分の押下履歴読み込み
  useEffect(() => {
    const token = getOrCreateVoterToken();
    setVoterToken(token);
    if (!token) return;

    supabase
      .rpc('get_my_spot_reactions', { p_voter_token: token })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) {
          const map: Record<string, boolean> = {};
          data.forEach((row: { spot_id: string; reaction_type: string }) => {
            map[`${row.spot_id}:${row.reaction_type}`] = true;
          });
          setMyReactions(map);
        }
      });
  }, []);

  // 認証状態の監視
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setCurrentUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // ログインユーザーが管理者かどうかをDB側関数で判定
  useEffect(() => {
    if (!currentUser) {
      setIsAdmin(false);
      setIsEditingSpot(false);
      return;
    }

    supabase.rpc('is_admin').then(({ data, error }) => {
      if (!error && data === true) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
        setIsEditingSpot(false);
      }
    });
  }, [currentUser]);

  // スポット一覧取得
  const fetchSpots = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_all_springs');
    if (!error && data) {
      const normalized: SpringSpot[] = data.map((item: SpringSpot) => ({
        ...item,
        visited_count: Number(item.visited_count ?? 0),
        want_to_go_count: Number(item.want_to_go_count ?? 0),
        scenic_count: Number(item.scenic_count ?? 0),
        tourism_count: Number(item.tourism_count ?? 0),
        geology_interest_count: Number(item.geology_interest_count ?? 0),
        pure_water_count: Number(item.pure_water_count ?? 0),
        total_reactions: Number(item.total_reactions ?? 0),
      }));
      setSpots(normalized);
      setLastSyncedAt(new Date().toISOString());
      setSelectedSpot((prev) =>
        prev ? normalized.find((item) => item.id === prev.id) || null : null
      );
    }
  }, []);

  // 直近24時間 / 7日間の期間別集計取得
  const fetchRecentReactions = useCallback(async (period: RankingPeriod) => {
    if (period === 'all') return;
    setIsLoadingRecentRanks(true);
    try {
      const hours = period === '24h' ? 24 : 168;
      const { data, error } = await supabase.rpc('get_recent_reaction_counts', {
        p_hours: hours,
      });
      if (!error && Array.isArray(data)) {
        const nextMap: Record<string, ReactionCounts> = {};
        data.forEach(
          (row: {
            spot_id: string;
            visited_count: number;
            want_to_go_count: number;
            scenic_count: number;
            tourism_count: number;
            geology_interest_count: number;
            pure_water_count: number;
            total_reactions: number;
          }) => {
            nextMap[row.spot_id] = {
              visited_count: Number(row.visited_count ?? 0),
              want_to_go_count: Number(row.want_to_go_count ?? 0),
              scenic_count: Number(row.scenic_count ?? 0),
              tourism_count: Number(row.tourism_count ?? 0),
              geology_interest_count: Number(row.geology_interest_count ?? 0),
              pure_water_count: Number(row.pure_water_count ?? 0),
              total_reactions: Number(row.total_reactions ?? 0),
            };
          }
        );
        setRecentReactionMap(nextMap);
      }
    } finally {
      setIsLoadingRecentRanks(false);
    }
  }, []);

  // 選択スポットの履歴取得
  const fetchLogs = useCallback(async (spotId: string) => {
    const { data } = await supabase
      .from('discharge_logs')
      .select('*')
      .eq('spot_id', spotId)
      .order('observed_at', { ascending: false });
    if (data) setSpotLogs(data);
  }, []);

  // 期間切り替え時に急上昇データを取得
  useEffect(() => {
    if (rankingPeriod !== 'all') {
      fetchRecentReactions(rankingPeriod);
    }
  }, [rankingPeriod, fetchRecentReactions]);

  // 番付パネルを開いた瞬間に最新データを同期＋20秒ごとのフォールバックポーリング
  useEffect(() => {
    if (!showRanking) return;
    fetchSpots();
    if (rankingPeriod !== 'all') {
      fetchRecentReactions(rankingPeriod);
    }
    const intervalId = setInterval(() => {
      fetchSpots();
      if (rankingPeriodRef.current !== 'all') {
        fetchRecentReactions(rankingPeriodRef.current);
      }
    }, 20000);
    return () => clearInterval(intervalId);
  }, [showRanking, rankingPeriod, fetchSpots, fetchRecentReactions]);

  // Supabase Realtime で他ユーザーの投票・スポット更新・観測記録を即時購読
  useEffect(() => {
    const scheduleRealtimeSync = (changedSpotId?: string, label?: string) => {
      if (changedSpotId) {
        setHighlightedSpotIds((prev) => ({ ...prev, [changedSpotId]: true }));
        setTimeout(() => {
          setHighlightedSpotIds((prev) => {
            const copy = { ...prev };
            delete copy[changedSpotId];
            return copy;
          });
        }, 2600);
      }

      if (label) {
        setLiveFlashBanner(label);
        setTimeout(() => {
          setLiveFlashBanner((prev) => (prev === label ? null : prev));
        }, 3000);
      }

      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        fetchSpots();
        if (rankingPeriodRef.current !== 'all') {
          fetchRecentReactions(rankingPeriodRef.current);
        }
        if (changedSpotId && selectedSpotIdRef.current === changedSpotId) {
          fetchLogs(changedSpotId);
        }
      }, 250);
    };

    const channel = supabase
      .channel('mizube-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'spot_reactions' },
        (payload) => {
          const rec = (payload.new || payload.old) as { spot_id?: string } | undefined;
          scheduleRealtimeSync(
            rec?.spot_id,
            payload.eventType === 'INSERT' ? '新しい投票が入りました' : undefined
          );
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'spring_spots' },
        (payload) => {
          const rec = (payload.new || payload.old) as { id?: string } | undefined;
          scheduleRealtimeSync(rec?.id, '水辺データが更新されました');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'discharge_logs' },
        (payload) => {
          const rec = (payload.new || payload.old) as { spot_id?: string } | undefined;
          scheduleRealtimeSync(rec?.spot_id, '新しい観測記録が投稿されました');
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('live');
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setRealtimeStatus('offline');
        }
      });

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      supabase.removeChannel(channel);
    };
  }, [fetchSpots, fetchRecentReactions, fetchLogs]);

  // 誰でも1クリックで押せるリアクション＆評価トグル
  const handleToggleReaction = async (spot: SpringSpot, reactionType: ReactionKey) => {
    const token = voterToken || getOrCreateVoterToken();
    if (!token) return;

    const stateKey = `${spot.id}:${reactionType}`;
    if (pendingReactionKey === stateKey) return;

    const wasActive = Boolean(myReactions[stateKey]);
    const nextActive = !wasActive;
    const delta = nextActive ? 1 : -1;

    const fieldMap: Record<ReactionKey, keyof ReactionCounts> = {
      visited: 'visited_count',
      want_to_go: 'want_to_go_count',
      scenic: 'scenic_count',
      tourism: 'tourism_count',
      geology_interest: 'geology_interest_count',
      pure_water: 'pure_water_count',
    };
    const targetField = fieldMap[reactionType];

    setPendingReactionKey(stateKey);
    setMyReactions((prev) => ({ ...prev, [stateKey]: nextActive }));

    const applyDelta = (target: SpringSpot): SpringSpot => {
      if (target.id !== spot.id) return target;
      const currentVal = Number(target[targetField] ?? 0);
      const nextVal = Math.max(0, currentVal + delta);
      const nextTotal = Math.max(0, Number(target.total_reactions ?? 0) + delta);
      return {
        ...target,
        [targetField]: nextVal,
        total_reactions: nextTotal,
      };
    };

    setSpots((prev) => prev.map(applyDelta));
    setSelectedSpot((prev) => (prev ? applyDelta(prev) : null));

    // 期間別マップにも即時反映
    setRecentReactionMap((prev) => {
      const cur = prev[spot.id] || {
        visited_count: 0,
        want_to_go_count: 0,
        scenic_count: 0,
        tourism_count: 0,
        geology_interest_count: 0,
        pure_water_count: 0,
        total_reactions: 0,
      };
      return {
        ...prev,
        [spot.id]: {
          ...cur,
          [targetField]: Math.max(0, cur[targetField] + delta),
          total_reactions: Math.max(0, cur.total_reactions + delta),
        },
      };
    });

    try {
      const { data, error } = await supabase.rpc('toggle_spot_reaction', {
        p_spot_id: spot.id,
        p_reaction_type: reactionType,
        p_voter_token: token,
      });

      if (error) {
        setMyReactions((prev) => ({ ...prev, [stateKey]: wasActive }));
        await fetchSpots();
      } else if (typeof data === 'boolean' && data !== nextActive) {
        setMyReactions((prev) => ({ ...prev, [stateKey]: data }));
        await fetchSpots();
      }
    } catch {
      setMyReactions((prev) => ({ ...prev, [stateKey]: wasActive }));
      await fetchSpots();
    } finally {
      setPendingReactionKey(null);
    }
  };

  // 指定座標の地質凡例と標高を並列取得（新規登録用）
  const fetchSpotMetadata = useCallback(async (lat: number, lng: number) => {
    setIsLoadingMeta(true);
    setGeologyInfo(null);
    setElevationInfo(null);
    setSpotError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(`/api/geology?lat=${lat}&lng=${lng}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Failed to load spot metadata');
      const data = await res.json();

      const g = data.geology;
      if (g) {
        const hasRgb =
          typeof g.r === 'number' && typeof g.g === 'number' && typeof g.b === 'number';
        const color = hasRgb ? `rgb(${g.r}, ${g.g}, ${g.b})` : null;
        setGeologyInfo({
          symbol: g.symbol || null,
          formationAge_ja: g.formationAge_ja || null,
          group_ja: g.group_ja || null,
          lithology_ja: g.lithology_ja || null,
          color,
        });
      }

      setElevationInfo({
        elevation_m: typeof data.elevation_m === 'number' ? data.elevation_m : null,
        elevation_hsrc: data.elevation_hsrc || null,
      });
    } catch {
      setGeologyInfo(null);
      setElevationInfo(null);
    } finally {
      clearTimeout(timeoutId);
      setIsLoadingMeta(false);
    }
  }, []);

  // 編集中の位置変更に伴う標高・地質の再取得
  const fetchEditSpotMetadata = useCallback(async (lat: number, lng: number) => {
    setIsLoadingEditMeta(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(`/api/geology?lat=${lat}&lng=${lng}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Failed to load spot metadata');
      const data = await res.json();

      const g = data.geology;
      if (g) {
        const hasRgb =
          typeof g.r === 'number' && typeof g.g === 'number' && typeof g.b === 'number';
        const color = hasRgb ? `rgb(${g.r}, ${g.g}, ${g.b})` : null;
        setEditGeologyInfo({
          symbol: g.symbol || null,
          formationAge_ja: g.formationAge_ja || null,
          group_ja: g.group_ja || null,
          lithology_ja: g.lithology_ja || null,
          color,
        });
      } else {
        setEditGeologyInfo(null);
      }

      setEditElevationInfo({
        elevation_m: typeof data.elevation_m === 'number' ? data.elevation_m : null,
        elevation_hsrc: data.elevation_hsrc || null,
      });
    } catch {
      // 取得失敗時は既存の値表示を保持
    } finally {
      clearTimeout(timeoutId);
      setIsLoadingEditMeta(false);
    }
  }, []);

  // 地図の初期化
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

    const map = new maplibregl.Map({
      container: mapContainer.current,
      center: [138.2529, 36.2048],
      zoom: 5.5,
      style: {
        version: 8,
        glyphs: 'https://gsi-cyberjapan.github.io/optimal_bvmap/glyphs/{fontstack}/{range}.pbf',
        sources: {
          gsi_pale: {
            type: 'raster',
            tiles: ['https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '地理院タイル',
          },
          gsi_photo: {
            type: 'raster',
            tiles: ['https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'],
            tileSize: 256,
            maxzoom: 18,
            attribution: '地理院タイル（全国最新写真）',
          },
          gsj_geology: {
            type: 'raster',
            tiles: ['https://gbank.gsj.jp/seamless/v2/api/1.3.1/tiles/{z}/{y}/{x}.png'],
            tileSize: 256,
            maxzoom: 13,
            attribution: '産総研地質調査総合センター（シームレス地質図V2）',
          },
          gsi_hillshade: {
            type: 'raster',
            tiles: ['https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '地理院タイル（陰影起伏図）',
          },
          gsi_vector: {
            type: 'vector',
            tiles: ['https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/{z}/{x}/{y}.pbf'],
            minzoom: 4,
            maxzoom: 16,
            attribution: '国土地理院最適化ベクトルタイル',
          },
        },
        layers: [
          {
            id: 'gsi-pale',
            type: 'raster',
            source: 'gsi_pale',
            layout: { visibility: 'visible' },
          },
          {
            id: 'gsi-photo',
            type: 'raster',
            source: 'gsi_photo',
            layout: { visibility: 'none' },
          },
          {
            id: 'gsj-geology',
            type: 'raster',
            source: 'gsj_geology',
            paint: { 'raster-opacity': 0.45 },
          },
          {
            id: 'gsi-hillshade',
            type: 'raster',
            source: 'gsi_hillshade',
            paint: { 'raster-opacity': 0.35 },
          },
          {
            id: 'gsi-road-casing',
            type: 'line',
            source: 'gsi_vector',
            'source-layer': 'RdCL',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': 'rgba(30, 41, 59, 0.55)',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 14, 3.5, 17, 7],
            },
          },
          {
            id: 'gsi-road',
            type: 'line',
            source: 'gsi_vector',
            'source-layer': 'RdCL',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#ffffff',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.8, 14, 2.0, 17, 4.5],
              'line-opacity': 0.9,
            },
          },
          {
            id: 'gsi-rail-base',
            type: 'line',
            source: 'gsi_vector',
            'source-layer': 'RailCL',
            paint: {
              'line-color': '#ffffff',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.0, 15, 4.0],
            },
          },
          {
            id: 'gsi-rail-dash',
            type: 'line',
            source: 'gsi_vector',
            'source-layer': 'RailCL',
            paint: {
              'line-color': '#1e293b',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.4, 15, 2.6],
              'line-dasharray': [3, 3],
            },
          },
          {
            id: 'gsi-anno',
            type: 'symbol',
            source: 'gsi_vector',
            'source-layer': 'Anno',
            minzoom: 11,
            layout: {
              'text-field': ['get', 'vt_text'],
              'text-font': ['NotoSansJP-Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 14, 13, 17, 15],
              'text-anchor': 'center',
              'text-max-width': 8,
              'text-padding': 4,
            },
            paint: {
              'text-color': '#0f172a',
              'text-halo-color': 'rgba(255, 255, 255, 0.92)',
              'text-halo-width': 2.2,
              'text-halo-blur': 0.5,
            },
          },
        ],
      },
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    const geolocate = new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true,
        timeout: 10000,
      },
      trackUserLocation: true,
      showAccuracyCircle: true,
    });

    geolocate.on('geolocate', (pos) => {
      if (!pos?.coords) return;
      setUserLocation({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
        accuracy:
          typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null,
      });
      setGpsError(null);
    });

    geolocate.on('error', () => {
      setGpsError('現在地を取得できませんでした。端末の位置情報とHTTPS接続を確認してください。');
    });

    map.addControl(geolocate, 'top-right');
    geolocateControlRef.current = geolocate;

    mapRef.current = map;
    fetchSpots();

    return () => {
      map.remove();
      mapRef.current = null;
      geolocateControlRef.current = null;
    };
  }, [fetchSpots]);

  // ベース地図切替
  const switchBaseMap = (mode: 'pale' | 'photo') => {
    setBaseMap(mode);
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer('gsi-pale')) {
      map.setLayoutProperty('gsi-pale', 'visibility', mode === 'pale' ? 'visible' : 'none');
    }
    if (map.getLayer('gsi-photo')) {
      map.setLayoutProperty('gsi-photo', 'visibility', mode === 'photo' ? 'visible' : 'none');
    }
  };

  // 地質図の透過度スライダー変更
  const handleGeologyOpacityChange = (value: number) => {
    setGeologyOpacity(value);
    const map = mapRef.current;
    if (!map || !map.getLayer('gsj-geology')) return;
    map.setPaintProperty('gsj-geology', 'raster-opacity', value);
    map.setLayoutProperty('gsj-geology', 'visibility', value === 0 ? 'none' : 'visible');
  };

  // 陰影起伏図レイヤー切替
  const toggleHillshade = () => {
    const map = mapRef.current;
    if (!map || !map.getLayer('gsi-hillshade')) return;
    const next = !showHillshade;
    map.setLayoutProperty('gsi-hillshade', 'visibility', next ? 'visible' : 'none');
    setShowHillshade(next);
  };

  // 道路・鉄道・地名レイヤー切替
  const toggleVectorOverlay = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !showVectorOverlay;
    VECTOR_OVERLAY_IDS.forEach((id) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', next ? 'visible' : 'none');
      }
    });
    setShowVectorOverlay(next);
  };

  // 地図クリックイベント（新規登録モード ＆ 管理者用位置調整モードの両対応）
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const isPositionPicking = isAddingSpot || (isAdmin && isEditingSpot && Boolean(selectedSpot));

    const handleClick = (e: maplibregl.MapMouseEvent) => {
      const lat = Number(e.lngLat.lat.toFixed(6));
      const lng = Number(e.lngLat.lng.toFixed(6));

      if (isAdmin && isEditingSpot && selectedSpot) {
        setEditLat(String(lat));
        setEditLng(String(lng));
        setEditError(null);
        fetchEditSpotMetadata(lat, lng);
        return;
      }

      if (isAddingSpot) {
        setCoordSource('map');
        setNewCoords({ lat, lng });
        fetchSpotMetadata(lat, lng);
        setTimeout(() => nameInputRef.current?.focus(), 50);
      }
    };

    map.on('click', handleClick);
    map.getCanvas().style.cursor = isPositionPicking ? 'crosshair' : '';

    return () => {
      map.off('click', handleClick);
    };
  }, [isAddingSpot, isAdmin, isEditingSpot, selectedSpot, fetchSpotMetadata, fetchEditSpotMetadata]);

  // 編集中プレビューマーカー（ドラッグ可能）の同期（管理者のみ）
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!isAdmin || !isEditingSpot || !selectedSpot) {
      if (editPreviewMarkerRef.current) {
        editPreviewMarkerRef.current.remove();
        editPreviewMarkerRef.current = null;
      }
      return;
    }

    const lat = Number(editLat);
    const lng = Number(editLng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return;
    }

    if (!editPreviewMarkerRef.current) {
      const el = createEditPreviewMarkerElement();
      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([lng, lat])
        .addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLngLat();
        const nextLat = Number(pos.lat.toFixed(6));
        const nextLng = Number(pos.lng.toFixed(6));
        setEditLat(String(nextLat));
        setEditLng(String(nextLng));
        setEditError(null);
        fetchEditSpotMetadata(nextLat, nextLng);
      });

      editPreviewMarkerRef.current = marker;
    } else {
      editPreviewMarkerRef.current.setLngLat([lng, lat]);
    }
  }, [isAdmin, isEditingSpot, selectedSpot, editLat, editLng, fetchEditSpotMetadata]);

  // カテゴリ＋名水百選フィルタ適用済みスポット一覧
  const meisuiCount = spots.filter((s) => getMeisuiEra(s.description) !== null).length;
  const filteredSpots = useMemo(
    () =>
      spots.filter((s) => {
        if (onlyMeisui && getMeisuiEra(s.description) === null) return false;
        if (categoryFilter !== 'all' && normalizeCategoryKey(s.topography_type) !== categoryFilter) {
          return false;
        }
        return true;
      }),
    [spots, onlyMeisui, categoryFilter]
  );

  // 期間別の集計値を取得するヘルパー
  const getSpotReactionStats = useCallback(
    (spot: SpringSpot): ReactionCounts => {
      if (rankingPeriod === 'all') return spot;
      return (
        recentReactionMap[spot.id] || {
          visited_count: 0,
          want_to_go_count: 0,
          scenic_count: 0,
          tourism_count: 0,
          geology_interest_count: 0,
          pure_water_count: 0,
          total_reactions: 0,
        }
      );
    },
    [rankingPeriod, recentReactionMap]
  );

  const getRankingScore = useCallback(
    (spot: SpringSpot, tab: RankingTab): number => {
      const stats = getSpotReactionStats(spot);
      switch (tab) {
        case 'visited':
          return stats.visited_count;
        case 'want_to_go':
          return stats.want_to_go_count;
        case 'scenic':
          return stats.scenic_count;
        case 'tourism':
          return stats.tourism_count;
        case 'geology_interest':
          return stats.geology_interest_count;
        case 'pure_water':
          return stats.pure_water_count;
        default:
          return stats.total_reactions;
      }
    },
    [getSpotReactionStats]
  );

  // リアルタイム番付（ランキング）計算
  const rankedSpots = useMemo(() => {
    const baseList =
      rankingPeriod === 'all'
        ? spots
        : spots.filter((s) => getRankingScore(s, rankingTab) > 0);

    return [...baseList]
      .sort((a, b) => {
        const diff = getRankingScore(b, rankingTab) - getRankingScore(a, rankingTab);
        if (diff !== 0) return diff;
        const totalDiff =
          getSpotReactionStats(b).total_reactions - getSpotReactionStats(a).total_reactions;
        if (totalDiff !== 0) return totalDiff;
        return (b.updated_at || '').localeCompare(a.updated_at || '');
      })
      .slice(0, 30);
  }, [spots, rankingPeriod, rankingTab, getRankingScore, getSpotReactionStats]);

  // 順位変動（↑ / ↓）の自動検出
  useEffect(() => {
    if (rankedSpots.length === 0) return;
    const contextKey = `${rankingPeriod}:${rankingTab}`;
    const prevRanks = prevRanksRef.current[contextKey];
    const nextRanks: Record<string, number> = {};
    rankedSpots.forEach((s, idx) => {
      nextRanks[s.id] = idx + 1;
    });

    if (prevRanks) {
      const deltas: Record<string, number> = {};
      Object.entries(nextRanks).forEach(([spotId, currentRank]) => {
        const oldRank = prevRanks[spotId];
        if (oldRank !== undefined && oldRank !== currentRank) {
          deltas[spotId] = oldRank - currentRank;
        }
      });
      if (Object.keys(deltas).length > 0) {
        setRankDeltas(deltas);
        setTimeout(() => {
          setRankDeltas({});
        }, 4500);
      }
    }

    prevRanksRef.current[contextKey] = nextRanks;
  }, [rankedSpots, rankingPeriod, rankingTab]);

  // カスタムSVG＋名水百選特別マーカーの描画更新
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    filteredSpots.forEach((spot) => {
      const isBeingEdited = isAdmin && isEditingSpot && selectedSpot?.id === spot.id;
      const el = createSpotMarkerElement(spot, isBeingEdited);

      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
      })
        .setLngLat([spot.lng, spot.lat])
        .addTo(map);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isAdmin && isEditingSpot && selectedSpot && selectedSpot.id !== spot.id) {
          return;
        }
        setSelectedSpot(spot);
        setShowLogForm(false);
        setIsEditingSpot(false);
        setShowRecentUpdates(false);
        setShowRanking(false);
        fetchLogs(spot.id);
      });

      markersRef.current.push(marker);
    });
  }, [filteredSpots, fetchLogs, isAdmin, isEditingSpot, selectedSpot]);

  // ストップウォッチ計測処理
  useEffect(() => {
    if (!timerRunning) return;
    const start = Date.now() - elapsedSec * 1000;
    const id = setInterval(() => {
      setElapsedSec(Number(((Date.now() - start) / 1000).toFixed(2)));
    }, 50);
    return () => clearInterval(id);
  }, [timerRunning, elapsedSec]);

  const calculatedLMin =
    elapsedSec > 0 ? Number(((bottleMl / 1000) / (elapsedSec / 60)).toFixed(2)) : null;

  // ログイン要求チェック
  const requireLogin = (noticeMessage: string): boolean => {
    if (currentUser) return true;
    setAuthMode('login');
    setAuthError(null);
    setAuthNotice(noticeMessage);
    setShowAuthModal(true);
    return false;
  };

  // ワンタップで現在地GPSを取得し、地図を移動して登録フォームを開く
  const handleRegisterAtCurrentLocation = () => {
    if (!requireLogin('現在地に水辺を登録するにはログインが必要です。')) return;
    if (isLocatingGps) return;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('お使いのブラウザはGPS位置情報に対応していません。');
      return;
    }

    setIsLocatingGps(true);
    setGpsError(null);
    setSelectedSpot(null);
    setIsEditingSpot(false);
    setShowRecentUpdates(false);
    setShowRanking(false);

    try {
      geolocateControlRef.current?.trigger();
    } catch {}

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy =
          typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null;

        setUserLocation({ lat, lng, accuracy });
        setCoordSource('gps');
        setIsAddingSpot(true);
        setNewCoords({ lat, lng });
        setIsLocatingGps(false);

        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom: 16,
          duration: 850,
        });

        fetchSpotMetadata(lat, lng);
        setTimeout(() => nameInputRef.current?.focus(), 80);
      },
      (err) => {
        setIsLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('位置情報の利用が拒否されています。ブラウザの設定から許可してください。');
        } else {
          setGpsError(
            '現在地を取得できませんでした。屋外で再試行するか、地図をタップして場所を指定してください。'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // 編集中のスポット位置を現在地GPSに合わせる（管理者のみ）
  const handleSnapEditToCurrentLocation = () => {
    if (!isAdmin || isLocatingEditGps) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setEditError('お使いのブラウザはGPS位置情報に対応していません。');
      return;
    }

    setIsLocatingEditGps(true);
    setEditError(null);

    try {
      geolocateControlRef.current?.trigger();
    } catch {}

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy =
          typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null;

        setUserLocation({ lat, lng, accuracy });
        setEditLat(String(lat));
        setEditLng(String(lng));
        setIsLocatingEditGps(false);

        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom: 16,
          duration: 750,
        });

        fetchEditSpotMetadata(lat, lng);
      },
      (err) => {
        setIsLocatingEditGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setEditError('位置情報の利用が拒否されています。ブラウザ設定から許可してください。');
        } else {
          setEditError('現在地を取得できませんでした。地図のタップやドラッグで指定してください。');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // ユーザー登録・ログイン送信
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthLoading) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsAuthLoading(true);

    try {
      if (authMode === 'signup') {
        if (!authDisplayName.trim()) {
          setAuthError('表示名（記録者名）を入力してください。');
          setIsAuthLoading(false);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: { display_name: authDisplayName.trim() },
          },
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        if (data.session) {
          setShowAuthModal(false);
          setAuthPassword('');
        } else {
          setAuthNotice(
            '確認メールを送信しました。メール内のリンクをクリックした後、ログインしてください。'
          );
          setAuthMode('login');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) {
          setAuthError('メールアドレスまたはパスワードが正しくありません。');
          return;
        }
        setShowAuthModal(false);
        setAuthPassword('');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '認証エラーが発生しました');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setIsAddingSpot(false);
    setShowLogForm(false);
    setIsEditingSpot(false);
  };

  // 新規スポット登録送信
  const handleCreateSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoords || isSavingSpot) return;
    if (!requireLogin('新しい水辺を登録するにはログインが必要です。')) return;

    if (!newName.trim()) {
      setSpotError('場所の名前を入力してください。');
      nameInputRef.current?.focus();
      return;
    }

    setIsSavingSpot(true);
    setSpotError(null);

    try {
      const { error } = await supabase.rpc('create_spring_spot', {
        p_name: newName.trim(),
        p_topography_type: newCategory,
        p_description: newDesc.trim() || null,
        p_lat: newCoords.lat,
        p_lng: newCoords.lng,
        p_elevation_m: elevationInfo?.elevation_m ?? null,
        p_geology_symbol: geologyInfo?.symbol || null,
        p_geology_age: geologyInfo?.formationAge_ja || null,
        p_geology_group: geologyInfo?.group_ja || null,
        p_geology_lithology: geologyInfo?.lithology_ja || null,
        p_geology_color: geologyInfo?.color || null,
      });

      if (error) {
        setSpotError(`登録エラー: ${error.message}`);
        return;
      }

      setNewName('');
      setNewDesc('');
      setNewCoords(null);
      setGeologyInfo(null);
      setElevationInfo(null);
      setIsAddingSpot(false);
      await fetchSpots();
    } catch (err) {
      setSpotError(
        `通信エラー: ${err instanceof Error ? err.message : '登録に失敗しました'}`
      );
    } finally {
      setIsSavingSpot(false);
    }
  };

  // スポット基本情報＆位置の編集開始（管理者限定）
  const handleStartEditSpot = () => {
    if (!selectedSpot || !isAdmin) return;
    setEditName(selectedSpot.name);
    setEditCategory(normalizeCategoryKey(selectedSpot.topography_type));
    setEditDesc(selectedSpot.description || '');
    setEditLat(String(selectedSpot.lat));
    setEditLng(String(selectedSpot.lng));
    setEditElevationInfo({
      elevation_m: selectedSpot.elevation_m,
      elevation_hsrc: null,
    });
    setEditGeologyInfo({
      symbol: selectedSpot.geology_symbol,
      formationAge_ja: selectedSpot.geology_age,
      group_ja: selectedSpot.geology_group,
      lithology_ja: selectedSpot.geology_lithology,
      color: selectedSpot.geology_color,
    });
    setEditError(null);
    setIsAddingSpot(false);
    setIsEditingSpot(true);
  };

  // スポットの位置を編集前の元座標へリセット
  const handleResetEditCoords = () => {
    if (!selectedSpot || !isAdmin) return;
    setEditLat(String(selectedSpot.lat));
    setEditLng(String(selectedSpot.lng));
    setEditElevationInfo({
      elevation_m: selectedSpot.elevation_m,
      elevation_hsrc: null,
    });
    setEditGeologyInfo({
      symbol: selectedSpot.geology_symbol,
      formationAge_ja: selectedSpot.geology_age,
      group_ja: selectedSpot.geology_group,
      lithology_ja: selectedSpot.geology_lithology,
      color: selectedSpot.geology_color,
    });
    setEditError(null);
    mapRef.current?.flyTo({
      center: [selectedSpot.lng, selectedSpot.lat],
      duration: 500,
    });
  };

  // スポット基本情報＆調整済み位置の保存（管理者限定）
  const handleSaveEditSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpot || !isAdmin || isUpdatingSpot) return;

    if (!editName.trim()) {
      setEditError('場所の名前を入力してください。');
      return;
    }

    const parsedLat = Number(Number(editLat).toFixed(6));
    const parsedLng = Number(Number(editLng).toFixed(6));
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setEditError('有効な緯度（-90〜90）・経度（-180〜180）を入力してください。');
      return;
    }

    setIsUpdatingSpot(true);
    setEditError(null);

    try {
      const { error } = await supabase.rpc('update_spring_spot', {
        p_spot_id: selectedSpot.id,
        p_name: editName.trim(),
        p_topography_type: editCategory,
        p_description: editDesc.trim() || null,
        p_lat: parsedLat,
        p_lng: parsedLng,
        p_elevation_m: editElevationInfo?.elevation_m ?? null,
        p_geology_symbol: editGeologyInfo?.symbol || null,
        p_geology_age: editGeologyInfo?.formationAge_ja || null,
        p_geology_group: editGeologyInfo?.group_ja || null,
        p_geology_lithology: editGeologyInfo?.lithology_ja || null,
        p_geology_color: editGeologyInfo?.color || null,
      });

      if (error) {
        setEditError(`保存エラー: ${error.message}`);
        return;
      }

      setIsEditingSpot(false);
      await fetchSpots();
      mapRef.current?.flyTo({
        center: [parsedLng, parsedLat],
        duration: 600,
      });
    } catch (err) {
      setEditError(`通信エラー: ${err instanceof Error ? err.message : '更新に失敗しました'}`);
    } finally {
      setIsUpdatingSpot(false);
    }
  };

  // スポット自体の削除実行（管理者限定）
  const handleDeleteSpot = async () => {
    if (!selectedSpot || !isAdmin || isDeletingSpot) return;

    const meisuiEra = getMeisuiEra(selectedSpot.description);
    const confirmMsg = meisuiEra
      ? `「${selectedSpot.name}」を削除しますか？\n※この地点は「${meisuiEra}」のデータです。削除すると紐づく観測記録と投票もすべて消去され、元に戻せません。`
      : `「${selectedSpot.name}」を地図から削除しますか？\n※紐づく観測記録や投票もすべて削除され、元に戻せません。`;

    if (!window.confirm(confirmMsg)) return;

    setIsDeletingSpot(true);
    setEditError(null);

    try {
      const { error } = await supabase.rpc('delete_spring_spot', {
        p_spot_id: selectedSpot.id,
      });

      if (error) {
        setEditError(`削除エラー: ${error.message}`);
        return;
      }

      setIsEditingSpot(false);
      setSelectedSpot(null);
      setSpotLogs([]);
      await fetchSpots();
    } catch (err) {
      setEditError(`通信エラー: ${err instanceof Error ? err.message : '削除に失敗しました'}`);
    } finally {
      setIsDeletingSpot(false);
    }
  };

  // 観測帳の個別記録削除（管理者限定）
  const handleDeleteLog = async (logId: string) => {
    if (!selectedSpot || !isAdmin || deletingLogId) return;

    if (!window.confirm('この観測記録を削除しますか？')) return;

    setDeletingLogId(logId);
    try {
      const { error } = await supabase.rpc('delete_discharge_log', {
        p_log_id: logId,
      });

      if (!error) {
        await fetchLogs(selectedSpot.id);
        await fetchSpots();
      }
    } finally {
      setDeletingLogId(null);
    }
  };

  // クイック記録フォームを開く
  const handleOpenLogForm = () => {
    if (!requireLogin('水辺の記録を投稿するにはログインが必要です。')) return;
    setObservedAtInput(getNowLocalInput());
    setShowAdvancedMetrics(false);
    setDetailFlowMode('none');
    setLogError(null);
    setShowLogForm(true);
  };

  // クイック記録 ＆ 詳細計測ログ投稿送信
  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpot || isSavingLog) return;

    setIsSavingLog(true);
    setLogError(null);

    let finalDischarge: number | null = null;
    let level = 1;
    if (detailFlowMode === 'bottle' && calculatedLMin !== null) {
      level = 2;
      finalDischarge = calculatedLMin;
    } else if (detailFlowMode === 'direct' && directDischargeLMin.trim() !== '') {
      level = 2;
      finalDischarge = Number(directDischargeLMin);
    }

    const observedIso = observedAtInput
      ? new Date(observedAtInput).toISOString()
      : new Date().toISOString();

    const payload = {
      spot_id: selectedSpot.id,
      measurement_level: level,
      flow_status: flowStatus,
      bottle_volume_ml: detailFlowMode === 'bottle' ? bottleMl : null,
      fill_seconds: detailFlowMode === 'bottle' && elapsedSec > 0 ? elapsedSec : null,
      discharge_l_min: finalDischarge,
      meter_reading_m3: meterReadingM3 ? Number(meterReadingM3) : null,
      water_temp_c: waterTemp ? Number(waterTemp) : null,
      ec_us_cm: ecUsCm ? Number(ecUsCm) : null,
      ph: phVal ? Number(phVal) : null,
      comment: comment.trim() || null,
      observed_at: observedIso,
    };

    try {
      const { error } = await supabase.from('discharge_logs').insert(payload);
      if (error) {
        setLogError(`保存エラー: ${error.message}`);
        return;
      }

      setShowLogForm(false);
      setShowAdvancedMetrics(false);
      setDetailFlowMode('none');
      setElapsedSec(0);
      setDirectDischargeLMin('');
      setMeterReadingM3('');
      setWaterTemp('');
      setEcUsCm('');
      setPhVal('');
      setComment('');
      await fetchLogs(selectedSpot.id);
      await fetchSpots();
    } catch (err) {
      setLogError(`通信エラー: ${err instanceof Error ? err.message : '保存に失敗しました'}`);
    } finally {
      setIsSavingLog(false);
    }
  };

  // 更新履歴・番付リストからスポットへ移動
  const handleSelectSpotAndFly = (spot: SpringSpot) => {
    setShowRecentUpdates(false);
    setShowRanking(false);
    setSelectedSpot(spot);
    setShowLogForm(false);
    setIsEditingSpot(false);
    fetchLogs(spot.id);
    mapRef.current?.flyTo({
      center: [spot.lng, spot.lat],
      zoom: 14,
      duration: 900,
    });
  };

  const selectedCatMeta = selectedSpot ? getCategoryMeta(selectedSpot.topography_type) : null;
  const selectedMeisuiEra = selectedSpot ? getMeisuiEra(selectedSpot.description) : null;
  const hasCoordChanged =
    selectedSpot !== null &&
    (Math.abs(Number(editLat) - selectedSpot.lat) > 1e-6 ||
      Math.abs(Number(editLng) - selectedSpot.lng) > 1e-6);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#f4efe4] text-[#1c1c1e]">
      {/* 全画面マップ */}
      <div ref={mapContainer} className="h-full w-full" />

      {/* 上部和モダンツールバー */}
      <div className="absolute top-3 left-3 z-10 flex max-w-[calc(100vw-4.2rem)] flex-col gap-2">
        {/* 1段目：タイトル・番付・現在地登録・地図レイヤー・ログイン */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {/* 和モダンブランドプレート */}
          <div className="flex shrink-0 items-center rounded-xl border border-[#d4cab8] bg-[#faf7f0]/95 px-3.5 py-2 shadow-md backdrop-blur">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-[family-name:var(--font-shippori)] text-base leading-tight font-extrabold tracking-wider text-[#0f233c]">
                    澪標
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[9px] font-bold tracking-widest text-[#7a6f5d]">
                  FIELD MAP
                </span>
              </div>
              <div className="hidden text-[10px] leading-tight text-[#5c5346] sm:block">
                日本全国・水と地形のフィールドマップ
              </div>
            </div>
          </div>

          {/* 水辺番付（リアルタイムランキング）ボタン */}
          <button
            type="button"
            onClick={() => {
              setShowRanking(!showRanking);
              setShowRecentUpdates(false);
              setSelectedSpot(null);
              setIsEditingSpot(false);
            }}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-md transition ${
              showRanking
                ? 'border-[#8c6218] bg-[#9a6b26] text-white'
                : 'border-[#d9c398] bg-[#fef9ec]/95 text-[#7c5310] hover:bg-[#fdf3d7]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>番付</span>
            {realtimeStatus === 'live' && (
              <span
                className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/30"
                title="リアルタイム同期中"
              />
            )}
          </button>

          {/* 現在地GPSからワンタップ水辺登録 */}
          <button
            type="button"
            onClick={handleRegisterAtCurrentLocation}
            disabled={isLocatingGps}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#0b1a2e] bg-[#0f233c] px-3.5 py-2.5 text-xs font-bold text-[#faf7f0] shadow-md transition hover:bg-[#1a375c] active:bg-[#091526] disabled:opacity-60"
          >
            {isLocatingGps ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#7dd3fc]" />
            ) : (
              <LocateFixed className="h-4 w-4 text-[#7dd3fc]" />
            )}
            {isLocatingGps ? '現在地測位中...' : '現在地に記す'}
          </button>

          {/* 地図タップで水辺追加 */}
          <button
            type="button"
            onClick={() => {
              if (!isAddingSpot && !requireLogin('新しい水辺を登録するにはログインが必要です。')) {
                return;
              }
              setIsAddingSpot(!isAddingSpot);
              setNewCoords(null);
              setGeologyInfo(null);
              setElevationInfo(null);
              setSpotError(null);
              setSelectedSpot(null);
              setIsEditingSpot(false);
              setShowRecentUpdates(false);
              setShowRanking(false);
            }}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-md transition ${
              isAddingSpot
                ? 'border-[#a32e33] bg-[#c53d43] text-white'
                : 'border-[#d4cab8] bg-[#faf7f0]/95 text-[#1c1c1e] hover:bg-white'
            }`}
          >
            <Plus className="h-4 w-4" />
            {isAddingSpot ? '地図をタップして指定' : '地図から記す'}
          </button>

          {/* ベース地図切替 */}
          <div className="flex shrink-0 rounded-xl border border-[#d4cab8] bg-[#faf7f0]/95 p-1 shadow-md backdrop-blur">
            <button
              type="button"
              onClick={() => switchBaseMap('pale')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                baseMap === 'pale'
                  ? 'bg-[#16325c] text-[#faf7f0]'
                  : 'text-[#4a443b] hover:bg-[#ede7da]'
              }`}
            >
              淡色地図
            </button>
            <button
              type="button"
              onClick={() => switchBaseMap('photo')}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                baseMap === 'photo'
                  ? 'bg-[#16325c] text-[#faf7f0]'
                  : 'text-[#4a443b] hover:bg-[#ede7da]'
              }`}
            >
              <Satellite className="h-3.5 w-3.5" />
              衛星写真
            </button>
          </div>

          {/* 地質図透過度スライダー */}
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#d4cab8] bg-[#faf7f0]/95 px-3 py-2 text-xs shadow-md backdrop-blur">
            <MapIcon className="h-4 w-4 shrink-0 text-[#9a6b26]" />
            <label htmlFor="geology-opacity" className="font-bold whitespace-nowrap text-[#3b352c]">
              地質図
            </label>
            <input
              id="geology-opacity"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={geologyOpacity}
              onChange={(e) => handleGeologyOpacityChange(Number(e.target.value))}
              className="h-1.5 w-16 cursor-pointer accent-[#9a6b26] sm:w-20"
            />
            <span className="w-8 text-right font-mono text-[11px] text-[#6b6254]">
              {Math.round(geologyOpacity * 100)}%
            </span>
          </div>

          {/* 陰影起伏図 ON/OFF */}
          <button
            type="button"
            onClick={toggleHillshade}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-md transition ${
              showHillshade
                ? 'border-[#2c2a27] bg-[#2c2a27] text-[#faf7f0]'
                : 'border-[#d4cab8] bg-[#faf7f0]/95 text-[#3b352c]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            陰影起伏 {showHillshade ? 'ON' : 'OFF'}
          </button>

          {/* 地名・交通 ON/OFF */}
          <button
            type="button"
            onClick={toggleVectorOverlay}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-md transition ${
              showVectorOverlay
                ? 'border-[#005f73] bg-[#005f73] text-[#faf7f0]'
                : 'border-[#d4cab8] bg-[#faf7f0]/95 text-[#3b352c]'
            }`}
          >
            <TrainFront className="h-3.5 w-3.5" />
            地名・交通 {showVectorOverlay ? 'ON' : 'OFF'}
          </button>

          {/* 最近の更新履歴 */}
          <button
            type="button"
            onClick={() => {
              setShowRecentUpdates(!showRecentUpdates);
              setShowRanking(false);
              setSelectedSpot(null);
              setIsEditingSpot(false);
            }}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold shadow-md transition ${
              showRecentUpdates
                ? 'border-[#9a6b26] bg-[#9a6b26] text-white'
                : 'border-[#d4cab8] bg-[#faf7f0]/95 text-[#3b352c]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            更新録 ({spots.length})
          </button>

          {/* ログイン / ユーザー表示 */}
          {currentUser ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#0f233c] bg-[#0f233c] px-3 py-2 text-xs font-medium text-[#faf7f0] shadow-md">
              <UserIcon className="h-3.5 w-3.5 text-[#e6b422]" />
              <span>{getUserDisplayName(currentUser)}</span>
              {isAdmin && (
                <span className="rounded bg-[#c53d43] px-1.5 py-0.2 text-[9px] font-bold text-white">
                  管理
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="ログアウト"
                className="ml-1 rounded p-0.5 text-[#cbd5e1] hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
                setAuthNotice(null);
                setShowAuthModal(true);
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#16325c] bg-[#faf7f0]/95 px-3 py-2.5 text-xs font-bold text-[#16325c] shadow-md transition hover:bg-[#e8f1f8]"
            >
              <UserIcon className="h-3.5 w-3.5" />
              ログイン / 登録
            </button>
          )}
        </div>

        {/* 2段目：水辺カテゴリ ＆ 名水百選200選 絞り込みバー */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setOnlyMeisui(false);
            }}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold shadow-xs transition ${
              categoryFilter === 'all' && !onlyMeisui
                ? 'border-[#0f233c] bg-[#0f233c] text-[#faf7f0]'
                : 'border-[#d4cab8] bg-[#faf7f0]/92 text-[#3b352c] hover:bg-white'
            }`}
          >
            すべて ({spots.length})
          </button>

          <button
            type="button"
            onClick={() => setOnlyMeisui(!onlyMeisui)}
            className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold shadow-xs transition ${
              onlyMeisui
                ? 'border-[#8c6218] bg-[#9a6b26] text-white'
                : 'border-[#d9c398] bg-[#fef9ec]/95 text-[#7c5310] hover:bg-[#fdf3d7]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            名水百選 ({meisuiCount})
          </button>

          {Object.entries(WATER_CATEGORIES).map(([key, meta]) => {
            const count = spots.filter((s) => normalizeCategoryKey(s.topography_type) === key).length;
            const active = categoryFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(active ? 'all' : key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold shadow-xs transition ${
                  active
                    ? 'border-[#005f73] bg-[#005f73] text-white'
                    : 'border-[#d4cab8] bg-[#faf7f0]/92 text-[#3b352c] hover:bg-white'
                }`}
              >
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: meta.defaultPinColor }}
                  dangerouslySetInnerHTML={{ __html: getCategorySvg(key, 11) }}
                />
                {meta.label} ({count})
              </button>
            );
          })}
        </div>

        {/* GPSエラー通知バナー */}
        {gpsError && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#c53d43] bg-[#fdf2f2]/95 px-3 py-2 text-xs text-[#8f1d22] shadow-md">
            <span>{gpsError}</span>
            <button type="button" onClick={() => setGpsError(null)}>
              <X className="h-4 w-4 text-[#c53d43]" />
            </button>
          </div>
        )}
      </div>

      {/* 全国水辺番付（リアルタイムランキング）パネル */}
      {showRanking && (
        <div className="absolute top-28 left-3 z-20 max-h-[76vh] w-[94%] max-w-md overflow-y-auto rounded-2xl border border-[#d4cab8] bg-[#faf7f0] p-4 shadow-2xl">
          <div className="mb-2.5 flex items-start justify-between border-b border-[#e2d9c8] pb-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 shrink-0 text-[#9a6b26]" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-[family-name:var(--font-shippori)] text-base font-extrabold text-[#0f233c]">
                    全国水辺番付
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                      realtimeStatus === 'live'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-[#d4cab8] bg-[#f4efe4] text-[#6b6254]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        realtimeStatus === 'live'
                          ? 'animate-ping bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                    />
                    {realtimeStatus === 'live' ? 'LIVE' : '同期中'}
                  </span>
                </div>
                <p className="text-[10px] text-[#6b6254]">
                  投票が入ると順位が即時更新（最終同期 {formatClockTime(lastSyncedAt)}）
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  fetchSpots();
                  if (rankingPeriod !== 'all') fetchRecentReactions(rankingPeriod);
                }}
                title="今すぐ最新に更新"
                className="rounded-lg p-1.5 text-[#6b6254] hover:bg-[#ede7da] hover:text-[#0f233c]"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setShowRanking(false)} className="p-1">
                <X className="h-5 w-5 text-[#7a6f5d]" />
              </button>
            </div>
          </div>

          {/* リアルタイム新着通知バナー */}
          {liveFlashBanner && (
            <div className="mb-2.5 flex items-center gap-1.5 rounded-xl border border-[#e6c47a] bg-[#fef9ec] px-3 py-1.5 text-[11px] font-bold text-[#7c5310] shadow-2xs">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#c53d43]" />
              <span>{liveFlashBanner}</span>
            </div>
          )}

          {/* 集計期間切り替え（全期間 / 今週 / 急上昇24h） */}
          <div className="mb-2.5 flex rounded-xl border border-[#d4cab8] bg-[#efe9dc] p-1 text-[11px] font-bold">
            {RANKING_PERIODS.map((p) => {
              const active = rankingPeriod === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setRankingPeriod(p.key)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                    active
                      ? 'bg-[#9a6b26] text-white shadow-2xs'
                      : 'text-[#5c5346] hover:text-[#0f233c]'
                  }`}
                >
                  {p.key === '24h' && <Flame className="h-3 w-3" />}
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* 部門タブ */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {RANKING_TABS.map((tab) => {
              const active = rankingTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRankingTab(tab.key)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-[#0f233c] bg-[#0f233c] text-[#faf7f0]'
                      : 'border-[#d4cab8] bg-white text-[#4a443b] hover:bg-[#f4efe4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ランキング一覧 */}
          {isLoadingRecentRanks && rankingPeriod !== 'all' ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#6b6254]">
              <Loader2 className="h-4 w-4 animate-spin text-[#9a6b26]" />
              急上昇ランキングを集計中...
            </div>
          ) : rankedSpots.length === 0 ? (
            <div className="rounded-xl border border-[#dfd6c5] bg-[#fdfbf7] p-5 text-center text-xs text-[#6b6254]">
              <p>この期間内の投票はまだありません。</p>
              <button
                type="button"
                onClick={() => setRankingPeriod('all')}
                className="mt-2 rounded-lg bg-[#0f233c] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                全期間の番付を見る
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {rankedSpots.map((spot, idx) => {
                const rank = idx + 1;
                const score = getRankingScore(spot, rankingTab);
                const stats = getSpotReactionStats(spot);
                const cat = getCategoryMeta(spot.topography_type);
                const meisui = getMeisuiEra(spot.description);
                const delta = rankDeltas[spot.id] || 0;
                const isFlashing = Boolean(highlightedSpotIds[spot.id]);

                const rankBadgeClass =
                  rank === 1
                    ? 'border-[#b8860b] bg-[#fef3c7] text-[#92400e]'
                    : rank === 2
                      ? 'border-[#94a3b8] bg-[#f1f5f9] text-[#334155]'
                      : rank === 3
                        ? 'border-[#b45309] bg-[#ffedd5] text-[#7c2d12]'
                        : 'border-[#d4cab8] bg-[#f4efe4] text-[#5c5346]';

                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => handleSelectSpotAndFly(spot)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition duration-300 ${
                      isFlashing
                        ? 'border-[#d97706] bg-[#fef3c7]/90 shadow-md'
                        : 'border-[#dfd6c5] bg-[#fdfbf7] hover:border-[#0f233c] hover:bg-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-[family-name:var(--font-shippori)] text-xs font-extrabold ${rankBadgeClass}`}
                        >
                          {rank}
                        </span>
                        {delta > 0 && (
                          <span className="mt-0.5 inline-flex items-center font-mono text-[9px] font-extrabold text-emerald-700">
                            <ArrowUp className="h-2.5 w-2.5" />
                            {delta}
                          </span>
                        )}
                        {delta < 0 && (
                          <span className="mt-0.5 inline-flex items-center font-mono text-[9px] font-bold text-[#c53d43]">
                            <ArrowDown className="h-2.5 w-2.5" />
                            {Math.abs(delta)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`rounded border px-1.5 py-0.2 text-[10px] font-bold ${cat.badgeClass}`}
                          >
                            {cat.shortLabel}
                          </span>
                          {meisui && (
                            <span className="rounded border border-[#d9c398] bg-[#fef9ec] px-1.5 py-0.2 text-[10px] font-bold text-[#7c5310]">
                              百選
                            </span>
                          )}
                          <span className="truncate font-[family-name:var(--font-shippori)] text-sm font-bold text-[#0f233c]">
                            {spot.name}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#6b6254]">
                          <span>行った {stats.visited_count}</span>
                          <span>気になる {stats.want_to_go_count}</span>
                          {spot.elevation_m !== null && <span>標高 {spot.elevation_m}m</span>}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm font-extrabold text-[#0f233c]">
                        {score}
                        <span className="ml-0.5 text-[10px] font-normal text-[#6b6254]">票</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 左下：和風ピン凡例 */}
      {!selectedSpot && !(isAddingSpot && newCoords) && (
        <div className="absolute bottom-7 left-3 z-10 max-w-[230px] rounded-xl border border-[#d4cab8] bg-[#faf7f0]/95 p-2.5 text-[11px] shadow-md backdrop-blur">
          <button
            type="button"
            onClick={() => setShowLegend(!showLegend)}
            className="flex w-full items-center justify-between gap-2 font-[family-name:var(--font-shippori)] font-bold text-[#0f233c]"
          >
            <span className="flex items-center gap-1">
              <Info className="h-3.5 w-3.5 text-[#9a6b26]" />
              凡例
            </span>
            {showLegend ? (
              <ChevronDown className="h-3.5 w-3.5 text-[#7a6f5d]" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 text-[#7a6f5d]" />
            )}
          </button>

          {showLegend && (
            <div className="mt-2 space-y-1.5 border-t border-[#e2d9c8] pt-2">
              <div className="flex items-center gap-2 rounded-lg border border-[#e6d2a4] bg-[#fef9ec] px-2 py-1">
                <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#c89624] bg-[#16325c] text-[#fef9ec]">
                  <span dangerouslySetInnerHTML={{ __html: getCategorySvg('spring', 12) }} />
                  <span className="absolute -top-1.5 -right-2 rounded-[3px] border border-[#f5d061] bg-[#8c1d24] px-0.5 text-[7px] leading-tight font-extrabold text-[#fbe7a1]">
                    百選
                  </span>
                </span>
                <span className="font-bold text-[#7c5310]">名水百選</span>
              </div>

              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {Object.entries(WATER_CATEGORIES).map(([key, meta]) => (
                  <div key={key} className="flex items-center gap-1.5 text-[10px] text-[#3b352c]">
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#faf7f0] text-[#faf7f0] shadow-2xs"
                      style={{ backgroundColor: meta.defaultPinColor }}
                      dangerouslySetInnerHTML={{ __html: getCategorySvg(key, 11) }}
                    />
                    <span className="truncate font-medium">{meta.shortLabel}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#e2d9c8] pt-1 text-right text-[9px] text-[#7a6f5d]">
                <a
                  href="https://developer.yahoo.co.jp/sitemap/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Web Services by Yahoo! JAPAN
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 地図タップ待機中のフローティングガイド */}
      {isAddingSpot && !newCoords && (
        <div className="absolute bottom-6 left-1/2 z-20 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-[#3d4d63] bg-[#0f233c]/95 px-4 py-3 text-xs text-[#faf7f0] shadow-2xl backdrop-blur">
          <div>
            <div className="font-[family-name:var(--font-shippori)] text-sm font-bold">
              水辺の場所を指定する
            </div>
            <div className="text-[11px] text-[#cbd5e1]">
              地図上をタップするか、現在地GPSを使用
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleRegisterAtCurrentLocation}
              disabled={isLocatingGps}
              className="flex items-center gap-1 rounded-xl bg-[#e6b422] px-3 py-2 font-bold text-[#0f233c] hover:bg-[#f0c43c]"
            >
              <Navigation className="h-3.5 w-3.5" />
              現在地を使う
            </button>
            <button
              type="button"
              onClick={() => setIsAddingSpot(false)}
              className="rounded-xl bg-white/10 p-2 text-[#cbd5e1] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ユーザー登録・ログインモーダル */}
      {showAuthModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f233c]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#d4cab8] bg-[#faf7f0] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e2d9c8] pb-3">
              <h2 className="font-[family-name:var(--font-shippori)] text-lg font-extrabold text-[#0f233c]">
                {authMode === 'login' ? 'ログイン' : '新規観測者登録'}
              </h2>
              <button type="button" onClick={() => setShowAuthModal(false)}>
                <X className="h-5 w-5 text-[#7a6f5d]" />
              </button>
            </div>

            <div className="mb-4 flex rounded-xl border border-[#d4cab8] bg-[#efe9dc] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`flex-1 rounded-lg py-2 transition ${
                  authMode === 'login'
                    ? 'bg-[#0f233c] text-[#faf7f0] shadow-xs'
                    : 'text-[#5c5346]'
                }`}
              >
                ログイン
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError(null);
                }}
                className={`flex-1 rounded-lg py-2 transition ${
                  authMode === 'signup'
                    ? 'bg-[#0f233c] text-[#faf7f0] shadow-xs'
                    : 'text-[#5c5346]'
                }`}
              >
                新規登録
              </button>
            </div>

            {authNotice && (
              <div className="mb-3 rounded-lg border border-[#b7cde0] bg-[#e8f1f8] px-3 py-2 text-xs text-[#16325c]">
                {authNotice}
              </div>
            )}

            {authError && (
              <div className="mb-3 rounded-lg border border-[#e5a9ac] bg-[#fdf2f2] px-3 py-2 text-xs text-[#8f1d22]">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                    表示名（記録者名として公開されます）
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="例：水辺ウォッチャー"
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                  メールアドレス
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                  パスワード（6文字以上）
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full rounded-xl bg-[#0f233c] py-2.5 text-sm font-bold text-[#faf7f0] hover:bg-[#1a375c] disabled:opacity-50"
              >
                {isAuthLoading
                  ? '処理中...'
                  : authMode === 'login'
                    ? 'ログインする'
                    : 'アカウントを作成する'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 最近の更新履歴パネル */}
      {showRecentUpdates && (
        <div className="absolute top-28 left-3 z-20 max-h-[70vh] w-[92%] max-w-md overflow-y-auto rounded-2xl border border-[#d4cab8] bg-[#faf7f0] p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between border-b border-[#e2d9c8] pb-2">
            <div>
              <h2 className="font-[family-name:var(--font-shippori)] text-base font-extrabold text-[#0f233c]">
                水辺の更新録
              </h2>
              <p className="text-[11px] text-[#6b6254]">
                新規登録・場所情報編集・観測記録の新しい順
              </p>
            </div>
            <button type="button" onClick={() => setShowRecentUpdates(false)}>
              <X className="h-5 w-5 text-[#7a6f5d]" />
            </button>
          </div>

          <div className="space-y-2">
            {spots.map((spot) => {
              const cat = getCategoryMeta(spot.topography_type);
              const meisui = getMeisuiEra(spot.description);
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handleSelectSpotAndFly(spot)}
                  className="w-full rounded-xl border border-[#dfd6c5] bg-[#fdfbf7] p-3 text-left transition hover:border-[#0f233c] hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold ${cat.badgeClass}`}
                      >
                        <span
                          className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: cat.defaultPinColor }}
                          dangerouslySetInnerHTML={{ __html: getCategorySvg(cat.key, 9) }}
                        />
                        {cat.shortLabel}
                      </span>
                      {meisui && (
                        <span className="rounded border border-[#d9c398] bg-[#fef9ec] px-1.5 py-0.5 text-[10px] font-bold text-[#7c5310]">
                          {meisui}
                        </span>
                      )}
                      <span className="font-[family-name:var(--font-shippori)] font-bold text-[#0f233c]">
                        {spot.name}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#d4cab8] bg-[#f4efe4] px-2 py-0.5 font-mono text-[10px] font-bold text-[#3b352c]">
                      {formatRelativeTime(spot.updated_at)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6b6254]">
                    <span>更新: {formatDateTime(spot.updated_at)}</span>
                    {spot.updated_by_name && <span>記帳: {spot.updated_by_name}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 10秒クイック新規水辺登録モーダル */}
      {isAddingSpot && newCoords && (
        <div className="absolute bottom-4 left-1/2 z-20 max-h-[82vh] w-[94%] max-w-md -translate-x-1/2 overflow-y-auto rounded-2xl border border-[#d4cab8] bg-[#faf7f0] p-5 shadow-2xl">
          <div className="mb-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-[family-name:var(--font-shippori)] text-base font-extrabold text-[#0f233c]">
                新しい水辺を記す
              </h2>
              {coordSource === 'gps' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#b4d6cb] bg-[#e7f3ef] px-2 py-0.5 text-[10px] font-bold text-[#1b5e4b]">
                  <LocateFixed className="h-3 w-3" />
                  GPS現在地
                  {userLocation?.accuracy ? ` (±${userLocation.accuracy}m)` : ''}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setNewCoords(null);
                setGeologyInfo(null);
                setElevationInfo(null);
                setSpotError(null);
              }}
            >
              <X className="h-5 w-5 text-[#7a6f5d]" />
            </button>
          </div>
          <p className="mb-3 font-mono text-[11px] text-[#6b6254]">
            北緯 {newCoords.lat} ／ 東経 {newCoords.lng}
          </p>

          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#dfd6c5] bg-[#f4efe4] px-3 py-2 text-[11px] text-[#3b352c]">
            {isLoadingMeta ? (
              <span className="flex items-center gap-1.5 text-[#6b6254]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0f233c]" />
                標高・地質を自動取得中...
              </span>
            ) : (
              <>
                <span className="flex items-center gap-1 font-mono font-bold text-[#1b5e4b]">
                  <Mountain className="h-3.5 w-3.5 text-[#1b5e4b]" />
                  {elevationInfo?.elevation_m !== null && elevationInfo?.elevation_m !== undefined
                    ? `標高 ${elevationInfo.elevation_m}m`
                    : '標高 --'}
                </span>
                <span className="text-[#c5baa6]">|</span>
                <span className="flex items-center gap-1.5 font-medium text-[#7c5310]">
                  {geologyInfo?.color && (
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-[#7a6f5d]"
                      style={{ backgroundColor: geologyInfo.color }}
                    />
                  )}
                  {geologyInfo?.lithology_ja || '地質データ取得済'}
                </span>
              </>
            )}
          </div>

          {spotError && (
            <div className="mb-3 rounded-lg border border-[#e5a9ac] bg-[#fdf2f2] px-3 py-2 text-xs font-medium text-[#8f1d22]">
              {spotError}
            </div>
          )}

          <form onSubmit={handleCreateSpot} className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#3b352c]">
                一、水辺の種別（アイコンも切り替わります）
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(WATER_CATEGORIES).map(([key, meta]) => {
                  const selected = newCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNewCategory(key)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        selected
                          ? 'border-[#0f233c] bg-[#0f233c] text-[#faf7f0] shadow-xs'
                          : 'border-[#d4cab8] bg-white text-[#3b352c] hover:bg-[#f4efe4]'
                      }`}
                    >
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: meta.defaultPinColor }}
                        dangerouslySetInnerHTML={{ __html: getCategorySvg(key, 12) }}
                      />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                二、場所の名前（必須）
              </label>
              <input
                ref={nameInputRef}
                type="text"
                placeholder="例：〇〇神社の湧水、△△渓谷の滝、□□親水公園"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (spotError) setSpotError(null);
                }}
                className="w-full rounded-xl border border-[#cfc4b0] bg-white px-3 py-2.5 text-sm focus:border-[#0f233c] focus:outline-none"
              />
            </div>

            <div>
              <input
                type="text"
                placeholder="ひとこと覚書（任意・例：木陰で水音が涼やか）"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-xl border border-[#d4cab8] bg-white px-3 py-2 text-xs focus:border-[#0f233c] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingSpot}
              className="w-full cursor-pointer rounded-xl bg-[#0f233c] py-3 text-sm font-bold text-[#faf7f0] shadow hover:bg-[#1a375c] disabled:opacity-50"
            >
              {isSavingSpot ? '記帳中...' : 'この水辺を地図に記す'}
            </button>
          </form>
        </div>
      )}

      {/* スポット詳細 ＆ 1クリック評価札 ＆ 管理者専用位置調整・削除 ＆ クイック記録パネル */}
      {selectedSpot && (
        <div className="absolute right-0 bottom-0 left-0 z-20 mx-auto max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#d4cab8] bg-[#faf7f0] p-5 shadow-2xl md:right-4 md:bottom-4 md:left-auto md:rounded-2xl">
          <div className="mb-2 flex items-start justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedMeisuiEra && (
                  <span className="inline-flex items-center gap-1 rounded border border-[#c9a354] bg-[#fef9ec] px-2 py-0.5 font-[family-name:var(--font-shippori)] text-xs font-extrabold text-[#7c5310] shadow-2xs">
                    <Sparkles className="h-3 w-3 text-[#b8860b]" />
                    {selectedMeisuiEra}
                  </span>
                )}
                {selectedCatMeta && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-bold ${selectedCatMeta.badgeClass}`}
                  >
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: selectedCatMeta.defaultPinColor }}
                      dangerouslySetInnerHTML={{
                        __html: getCategorySvg(selectedCatMeta.key, 11),
                      }}
                    />
                    {selectedCatMeta.label}
                  </span>
                )}
                {selectedSpot.elevation_m !== null && (
                  <span className="inline-flex items-center gap-1 rounded border border-[#b4d6cb] bg-[#e7f3ef] px-2 py-0.5 font-mono text-xs font-bold text-[#1b5e4b]">
                    標高 {selectedSpot.elevation_m}m
                  </span>
                )}
                {selectedSpot.geology_lithology && (
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#dfd6c5] bg-[#f4efe4] px-2 py-0.5 text-xs font-bold text-[#5c4318]">
                    {selectedSpot.geology_color && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full border border-[#7a6f5d]"
                        style={{ backgroundColor: selectedSpot.geology_color }}
                      />
                    )}
                    {selectedSpot.geology_lithology}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <h2 className="font-[family-name:var(--font-shippori)] text-xl font-extrabold tracking-wide text-[#0f233c]">
                  {selectedSpot.name}
                </h2>
                {isAdmin && !isEditingSpot && (
                  <button
                    type="button"
                    onClick={handleStartEditSpot}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d4cab8] bg-white px-2 py-1 text-[11px] font-bold text-[#0f233c] shadow-2xs hover:bg-[#ede7da]"
                  >
                    <Pencil className="h-3 w-3 text-[#c53d43]" />
                    位置・情報を調整 / 削除
                  </button>
                )}
              </div>
              {selectedSpot.geology_age && (
                <p className="text-[11px] text-[#6b6254]">
                  地質時代：{selectedSpot.geology_age}
                  {selectedSpot.geology_symbol ? ` ［${selectedSpot.geology_symbol}］` : ''}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedSpot(null);
                setIsEditingSpot(false);
              }}
            >
              <X className="h-5 w-5 text-[#7a6f5d]" />
            </button>
          </div>

          {/* 誰でも1クリック投票セクション（ログイン不要） */}
          {!isEditingSpot && (
            <div className="mb-3 rounded-2xl border border-[#d9ceb8] bg-[#fdfbf7] p-3 shadow-2xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-[family-name:var(--font-shippori)] text-xs font-extrabold text-[#0f233c]">
                  1クリックで足跡・評価を残す
                </span>
                <span className="text-[10px] text-[#7a6f5d]">ログイン不要・番付へ即時反映</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const visitedActive = Boolean(myReactions[`${selectedSpot.id}:visited`]);
                  return (
                    <button
                      type="button"
                      onClick={() => handleToggleReaction(selectedSpot, 'visited')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                        visitedActive
                          ? 'border-[#8f1d22] bg-[#c53d43] text-white shadow-xs'
                          : 'border-[#d4cab8] bg-[#faf7f0] text-[#1c1c1e] hover:border-[#c53d43] hover:bg-white'
                      }`}
                    >
                      <Footprints className="h-4 w-4" />
                      <span>行った！</span>
                      <span className="rounded-full bg-black/10 px-1.5 py-0.2 font-mono text-[11px]">
                        {selectedSpot.visited_count}
                      </span>
                    </button>
                  );
                })()}

                {(() => {
                  const wantActive = Boolean(myReactions[`${selectedSpot.id}:want_to_go`]);
                  return (
                    <button
                      type="button"
                      onClick={() => handleToggleReaction(selectedSpot, 'want_to_go')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                        wantActive
                          ? 'border-[#8c6218] bg-[#9a6b26] text-white shadow-xs'
                          : 'border-[#d4cab8] bg-[#faf7f0] text-[#1c1c1e] hover:border-[#9a6b26] hover:bg-white'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                      <span>行ってみたい！</span>
                      <span className="rounded-full bg-black/10 px-1.5 py-0.2 font-mono text-[11px]">
                        {selectedSpot.want_to_go_count}
                      </span>
                    </button>
                  );
                })()}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {EVALUATION_TAGS.map(({ key, label, countField, Icon }) => {
                  const active = Boolean(myReactions[`${selectedSpot.id}:${key}`]);
                  const count = Number(selectedSpot[countField] ?? 0);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleReaction(selectedSpot, key)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                        active
                          ? 'border-[#0f233c] bg-[#0f233c] text-[#faf7f0]'
                          : 'border-[#d4cab8] bg-[#f4efe4] text-[#3b352c] hover:border-[#0f233c] hover:bg-white'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{label}</span>
                      <span className="font-mono text-[10px] opacity-85">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 最終更新日時・更新者・登録者ステータスバー */}
          <div className="mb-3 rounded-xl border border-[#dfd6c5] bg-[#f4efe4] px-3 py-2 text-[11px] text-[#4a443b]">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-bold text-[#0f233c]">
                最終更新: {formatDateTime(selectedSpot.updated_at)}（
                {formatRelativeTime(selectedSpot.updated_at)}）
              </span>
              {selectedSpot.updated_by_name && (
                <span className="rounded border border-[#d4cab8] bg-[#faf7f0] px-1.5 py-0.5 text-[10px] font-bold text-[#3b352c]">
                  記帳: {selectedSpot.updated_by_name}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#6b6254]">
              <span>初出登録: {formatDateTime(selectedSpot.created_at)}</span>
              {selectedSpot.created_by_name && (
                <span>登録者: {selectedSpot.created_by_name}</span>
              )}
            </div>
          </div>

          {/* 場所情報＆ピンの位置調整・削除フォーム（管理者限定） */}
          {isAdmin && isEditingSpot ? (
            <form
              onSubmit={handleSaveEditSpot}
              className="mb-4 space-y-3 rounded-2xl border-2 border-[#c53d43]/60 bg-[#fdfbf7] p-3.5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-[family-name:var(--font-shippori)] text-sm font-extrabold text-[#0f233c]">
                  <MapPin className="h-4 w-4 text-[#c53d43]" />
                  <span>場所の位置と基本情報を調整</span>
                </div>
                {hasCoordChanged && (
                  <button
                    type="button"
                    onClick={handleResetEditCoords}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d4cab8] bg-white px-2 py-1 text-[10px] font-bold text-[#5c5346] hover:bg-[#f4efe4]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    元の位置に戻す
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-[#e5a9ac] bg-[#fdf2f2] p-2.5 text-[11px] text-[#7f1d1d]">
                <p className="font-bold">
                  地図上の赤いピンをドラッグするか、地図上をタップすると位置を移動できます。
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSnapEditToCurrentLocation}
                    disabled={isLocatingEditGps}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f233c] px-2.5 py-1.5 text-[11px] font-bold text-[#faf7f0] hover:bg-[#1a375c] disabled:opacity-60"
                  >
                    {isLocatingEditGps ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7dd3fc]" />
                    ) : (
                      <LocateFixed className="h-3.5 w-3.5 text-[#7dd3fc]" />
                    )}
                    {isLocatingEditGps ? '現在地取得中...' : '現在地GPSに合わせる'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const lat = Number(editLat);
                      const lng = Number(editLng);
                      if (Number.isFinite(lat) && Number.isFinite(lng)) {
                        mapRef.current?.flyTo({ center: [lng, lat], zoom: 16, duration: 600 });
                        fetchEditSpotMetadata(lat, lng);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#3b352c] hover:bg-[#f4efe4]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    標高・地質を再取得
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#b7cde0] bg-[#e8f1f8]/80 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#16325c]">
                    Googleマップから座標を貼り付け
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${selectedSpot.name} ${
                        selectedSpot.description?.match(/No\.\d+／([^）)]+)/)?.[1] || ''
                      }`.trim()
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#16325c] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#0f233c]"
                  >
                    Googleマップで開く ↗
                  </a>
                </div>
                <input
                  type="text"
                  placeholder="例: 35.681236, 139.767125 を貼り付けで即移動"
                  onChange={(e) => {
                    const m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)/);
                    if (m) {
                      const lat = Number(Number(m[1]).toFixed(6));
                      const lng = Number(Number(m[2]).toFixed(6));
                      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                        setEditLat(String(lat));
                        setEditLng(String(lng));
                        setEditError(null);
                        mapRef.current?.flyTo({ center: [lng, lat], zoom: 16, duration: 600 });
                        fetchEditSpotMetadata(lat, lng);
                        e.target.value = '';
                      }
                    }
                  }}
                  className="w-full rounded-lg border border-[#9dbad5] bg-white px-2.5 py-1.5 font-mono text-xs placeholder:text-[#7a8fa6] focus:border-[#0f233c] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-0.5 block text-[10px] font-bold text-[#5c5346]">
                    北緯 (Latitude)
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={editLat}
                    onChange={(e) => setEditLat(e.target.value)}
                    className="w-full rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[10px] font-bold text-[#5c5346]">
                    東経 (Longitude)
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={editLng}
                    onChange={(e) => setEditLng(e.target.value)}
                    className="w-full rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#dfd6c5] bg-[#f4efe4] px-3 py-2 text-[11px] text-[#3b352c]">
                {isLoadingEditMeta ? (
                  <span className="flex items-center gap-1.5 text-[#6b6254]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0f233c]" />
                    調整後の標高・地質を取得中...
                  </span>
                ) : (
                  <>
                    <span className="flex items-center gap-1 font-mono font-bold text-[#1b5e4b]">
                      <Mountain className="h-3.5 w-3.5 text-[#1b5e4b]" />
                      {editElevationInfo?.elevation_m !== null &&
                      editElevationInfo?.elevation_m !== undefined
                        ? `標高 ${editElevationInfo.elevation_m}m`
                        : '標高 --'}
                    </span>
                    <span className="text-[#c5baa6]">|</span>
                    <span className="flex items-center gap-1.5 font-medium text-[#7c5310]">
                      {editGeologyInfo?.color && (
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full border border-[#7a6f5d]"
                          style={{ backgroundColor: editGeologyInfo.color }}
                        />
                      )}
                      {editGeologyInfo?.lithology_ja || '地質データ未取得'}
                    </span>
                  </>
                )}
              </div>

              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#5c5346]">
                  場所の名前
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#5c5346]">
                  水辺種別
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-1.5 text-sm"
                >
                  {Object.entries(WATER_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#5c5346]">
                  現場の覚書
                </label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="現場の覚書"
                  rows={2}
                  className="w-full rounded-lg border border-[#cfc4b0] bg-white px-3 py-1.5 text-sm"
                />
              </div>

              {editError && (
                <div className="rounded-lg border border-[#e5a9ac] bg-[#fdf2f2] px-3 py-2 text-xs text-[#8f1d22]">
                  {editError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingSpot(false);
                    setEditError(null);
                  }}
                  className="flex-1 rounded-xl border border-[#d4cab8] bg-white py-2 text-xs font-bold text-[#5c5346]"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSpot || isDeletingSpot}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#0f233c] py-2 text-xs font-bold text-[#faf7f0] shadow hover:bg-[#1a375c] disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {isUpdatingSpot ? '保存中...' : '位置と変更を保存'}
                </button>
              </div>

              <div className="border-t border-[#e2d9c8] pt-3">
                <button
                  type="button"
                  onClick={handleDeleteSpot}
                  disabled={isDeletingSpot || isUpdatingSpot}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e5a9ac] bg-[#fdf2f2] py-2 text-xs font-bold text-[#8f1d22] transition hover:bg-[#fbe3e4] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isDeletingSpot ? '削除中...' : 'この水辺スポットを削除する'}
                </button>
              </div>
            </form>
          ) : (
            selectedSpot.description && (
              <p className="mb-3 text-xs leading-relaxed text-[#4a443b]">
                {selectedSpot.description}
              </p>
            )
          )}

          {!isEditingSpot && !showLogForm && (
            <>
              <button
                type="button"
                onClick={handleOpenLogForm}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f233c] py-3 text-sm font-bold text-[#faf7f0] shadow transition hover:bg-[#1a375c]"
              >
                <Timer className="h-4 w-4 text-[#7dd3fc]" />
                この水辺のようす・観測値を記帳する
              </button>

              <DischargeChart logs={spotLogs} />

              <h3 className="mb-2 font-[family-name:var(--font-shippori)] text-xs font-bold text-[#5c5346]">
                観測帳履歴（{spotLogs.length}件）
              </h3>
              <div className="space-y-2">
                {spotLogs.length === 0 && (
                  <p className="py-4 text-center text-xs text-[#7a6f5d]">まだ記録がありません</p>
                )}
                {spotLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[#dfd6c5] bg-[#fdfbf7] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="text-[#0f233c]">
                        {STATUS_META[log.flow_status]?.label || log.flow_status}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#7a6f5d]">
                          {formatDateTime(log.observed_at)}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            disabled={deletingLogId === log.id}
                            title="この観測記録を削除"
                            className="rounded p-1 text-[#9a8f7e] transition hover:bg-[#fdf2f2] hover:text-[#c53d43] disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {log.author_name && (
                      <div className="mt-0.5 text-[10px] text-[#6b6254]">
                        記帳者: {log.author_name}
                      </div>
                    )}
                    <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[11px]">
                      {log.discharge_l_min !== null && (
                        <span className="rounded border border-[#b7cde0] bg-[#e8f1f8] px-1.5 py-0.5 font-bold text-[#16325c]">
                          流量: {log.discharge_l_min} L/min
                        </span>
                      )}
                      {log.meter_reading_m3 !== null && (
                        <span className="rounded border border-[#c5c2e2] bg-[#ecebf6] px-1.5 py-0.5 font-bold text-[#2e2d6b]">
                          水量計: {log.meter_reading_m3} m³
                        </span>
                      )}
                      {log.water_temp_c !== null && (
                        <span className="rounded border border-[#e6c4a8] bg-[#fbf0e6] px-1.5 py-0.5 font-bold text-[#8c4314]">
                          水温: {log.water_temp_c} ℃
                        </span>
                      )}
                      {log.ec_us_cm !== null && (
                        <span className="rounded border border-[#b2d8df] bg-[#e6f4f6] px-1.5 py-0.5 text-[#005f73]">
                          EC: {log.ec_us_cm} μS/cm
                        </span>
                      )}
                      {log.ph !== null && (
                        <span className="rounded border border-[#d6c2e2] bg-[#f4ecf8] px-1.5 py-0.5 text-[#5a2d75]">
                          pH: {log.ph}
                        </span>
                      )}
                    </div>
                    {log.comment && <p className="mt-1.5 text-[#3b352c]">{log.comment}</p>}
                  </div>
                ))}
              </div>
            </>
          )}

          {!isEditingSpot && showLogForm && (
            <form onSubmit={handleCreateLog} className="space-y-3.5 border-t border-[#e2d9c8] pt-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#3b352c]">
                  一、水のようす・水量感
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(STATUS_META).map(([k, v]) => {
                    const selected = flowStatus === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setFlowStatus(k)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          selected
                            ? 'border-[#0f233c] bg-[#0f233c] text-[#faf7f0] shadow-xs'
                            : 'border-[#d4cab8] bg-white text-[#3b352c] hover:bg-[#f4efe4]'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/60"
                          style={{ backgroundColor: v.color }}
                        />
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                  二、ひとこと覚書（任意）
                </label>
                <input
                  type="text"
                  placeholder="例：透明度が素晴らしい、冷たくて心地よい、水音が涼やか"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-xl border border-[#cfc4b0] bg-white px-3 py-2 text-sm focus:border-[#0f233c] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dfd6c5] bg-[#f4efe4] px-3 py-2">
                <span className="flex items-center gap-1 text-xs font-bold text-[#4a443b]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#0f233c]" />
                  観測日時
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="datetime-local"
                    required
                    value={observedAtInput}
                    onChange={(e) => setObservedAtInput(e.target.value)}
                    className="rounded-lg border border-[#cfc4b0] bg-white px-2 py-1 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => setObservedAtInput(getNowLocalInput())}
                    className="rounded-lg border border-[#d4cab8] bg-white px-2 py-1 text-[11px] font-bold text-[#3b352c] hover:bg-[#ede7da]"
                  >
                    今
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#d4cab8] bg-[#f4efe4]/80">
                <button
                  type="button"
                  onClick={() => setShowAdvancedMetrics(!showAdvancedMetrics)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-[#0f233c] hover:bg-[#ede7da]"
                >
                  <span className="flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#005f73]" />
                    詳細計測を入力（任意：ボトル・流量計・水量計・水温・EC・pH）
                  </span>
                  {showAdvancedMetrics ? (
                    <ChevronUp className="h-4 w-4 text-[#5c5346]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#5c5346]" />
                  )}
                </button>

                {showAdvancedMetrics && (
                  <div className="space-y-3 border-t border-[#d4cab8] bg-[#fdfbf7] p-3.5">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                        流量の計測（L/min）
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailFlowMode('none')}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                            detailFlowMode === 'none'
                              ? 'bg-[#2c2a27] text-white'
                              : 'bg-[#efe9dc] text-[#5c5346]'
                          }`}
                        >
                          入力しない
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailFlowMode('bottle')}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                            detailFlowMode === 'bottle'
                              ? 'bg-[#0f233c] text-white'
                              : 'bg-[#efe9dc] text-[#5c5346]'
                          }`}
                        >
                          ボトル計測
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailFlowMode('direct')}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                            detailFlowMode === 'direct'
                              ? 'bg-[#0f233c] text-white'
                              : 'bg-[#efe9dc] text-[#5c5346]'
                          }`}
                        >
                          流量計・直接入力
                        </button>
                      </div>
                    </div>

                    {detailFlowMode === 'bottle' && (
                      <div className="rounded-xl border border-[#b7cde0] bg-[#e8f1f8] p-3 text-center">
                        <div className="mb-2 flex justify-center gap-2 text-xs">
                          {[500, 1000, 2000].map((ml) => (
                            <button
                              key={ml}
                              type="button"
                              onClick={() => setBottleMl(ml)}
                              className={`rounded px-2.5 py-1 font-bold ${
                                bottleMl === ml
                                  ? 'bg-[#0f233c] text-white'
                                  : 'bg-white text-[#16325c]'
                              }`}
                            >
                              {ml}mL
                            </button>
                          ))}
                        </div>
                        <div className="my-1 font-mono text-2xl font-bold text-[#0f233c]">
                          {elapsedSec.toFixed(2)} 秒
                        </div>
                        {calculatedLMin !== null && (
                          <div className="mb-2 text-sm font-bold text-[#005f73]">
                            換算流量：{calculatedLMin} L/min
                          </div>
                        )}
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setTimerRunning(!timerRunning)}
                            className={`rounded-lg px-4 py-1.5 text-xs font-bold text-white ${
                              timerRunning ? 'bg-[#c53d43]' : 'bg-[#1b5e4b]'
                            }`}
                          >
                            {timerRunning ? '停止' : '計測開始'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTimerRunning(false);
                              setElapsedSec(0);
                            }}
                            className="rounded-lg border border-[#d4cab8] bg-white px-3 py-1.5 text-xs text-[#4a443b]"
                          >
                            リセット
                          </button>
                        </div>
                      </div>
                    )}

                    {detailFlowMode === 'direct' && (
                      <div className="rounded-xl border border-[#b7cde0] bg-[#e8f1f8] p-3">
                        <label className="mb-1 block text-xs font-bold text-[#0f233c]">
                          実測流量 L/min
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.01"
                            placeholder="例：12.5"
                            value={directDischargeLMin}
                            onChange={(e) => setDirectDischargeLMin(e.target.value)}
                            className="w-full rounded-lg border border-[#b7cde0] bg-white px-3 py-1.5 font-mono text-sm"
                          />
                          <span className="shrink-0 font-mono text-xs text-[#16325c]">
                            {directDischargeLMin
                              ? `(${(Number(directDischargeLMin) / 60).toFixed(3)} L/s)`
                              : 'L/min'}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#c5c2e2] bg-[#ecebf6]/70 p-2.5">
                      <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#2e2d6b]">
                        <Gauge className="h-3.5 w-3.5 text-[#2e2d6b]" />
                        水量計（積算メーター）指針値 m³
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        placeholder="例：1452.380"
                        value={meterReadingM3}
                        onChange={(e) => setMeterReadingM3(e.target.value)}
                        className="w-full rounded-lg border border-[#c5c2e2] bg-white px-3 py-1.5 font-mono text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#3b352c]">
                        水質データ（水温・EC・pH）
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          step="0.1"
                          placeholder="水温 ℃"
                          value={waterTemp}
                          onChange={(e) => setWaterTemp(e.target.value)}
                          className="w-full rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="EC μS/cm"
                          value={ecUsCm}
                          onChange={(e) => setEcUsCm(e.target.value)}
                          className="w-full rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                        <input
                          type="number"
                          step="0.01"
                          placeholder="pH"
                          value={phVal}
                          onChange={(e) => setPhVal(e.target.value)}
                          className="w-full rounded-lg border border-[#cfc4b0] bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {logError && (
                <div className="rounded-lg border border-[#e5a9ac] bg-[#fdf2f2] px-3 py-2 text-xs text-[#8f1d22]">
                  {logError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogForm(false)}
                  className="flex-1 rounded-xl border border-[#d4cab8] bg-white py-2.5 text-xs font-bold text-[#5c5346]"
                >
                  戻る
                </button>
                <button
                  type="submit"
                  disabled={isSavingLog}
                  className="flex-1 rounded-xl bg-[#0f233c] py-2.5 text-xs font-bold text-[#faf7f0] shadow disabled:opacity-50"
                >
                  {isSavingLog ? '記帳中...' : '観測帳に保存する'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}