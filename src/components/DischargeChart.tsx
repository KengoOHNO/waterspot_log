'use client';

import React, { useMemo, useState } from 'react';

export type ChartLogItem = {
  id: string;
  discharge_l_min: number | string | null;
  water_temp_c: number | string | null;
  observed_at: string;
};

type Props = {
  logs: ChartLogItem[];
};

export default function DischargeChart({ logs }: Props) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  // 古い順（左→右）に並べ替え、数値記録を持つログのみ抽出
  const points = useMemo(() => {
    return [...logs]
      .reverse()
      .map((l) => ({
        id: l.id,
        date: new Date(l.observed_at),
        discharge: l.discharge_l_min !== null ? Number(l.discharge_l_min) : null,
        temp: l.water_temp_c !== null ? Number(l.water_temp_c) : null,
      }))
      .filter((p) => p.discharge !== null || p.temp !== null);
  }, [logs]);

  if (points.length < 2) {
    return (
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-center text-xs text-slate-500">
        数値記録（ボトル計測の流量や水温）が2件以上溜まると、ここに時系列グラフが表示されます。
      </div>
    );
  }

  const width = 420;
  const height = 185;
  const pad = { top: 18, right: 38, bottom: 28, left: 40 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const discharges = points.map((p) => p.discharge).filter((v): v is number => v !== null);
  const temps = points.map((p) => p.temp).filter((v): v is number => v !== null);

  // スケール計算（単一値やフラット推移でも中央に描画されるよう余白を確保）
  const getRange = (vals: number[], clampZero: boolean) => {
    if (vals.length === 0) return { min: 0, max: 10 };
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    if (rawMin === rawMax) {
      const delta = rawMin === 0 ? 1 : Math.max(0.5, Math.abs(rawMin) * 0.15);
      return {
        min: clampZero ? Math.max(0, rawMin - delta) : rawMin - delta,
        max: rawMax + delta,
      };
    }
    const span = rawMax - rawMin;
    return {
      min: clampZero ? Math.max(0, rawMin - span * 0.15) : rawMin - span * 0.15,
      max: rawMax + span * 0.15,
    };
  };

  const qRange = getRange(discharges, true);
  const tRange = getRange(temps, false);

  const getX = (idx: number) => pad.left + (idx / (points.length - 1)) * plotW;
  const getQY = (val: number) =>
    pad.top + plotH - ((val - qRange.min) / (qRange.max - qRange.min)) * plotH;
  const getTY = (val: number) =>
    pad.top + plotH - ((val - tRange.min) / (tRange.max - tRange.min)) * plotH;

  // 欠損値をスキップして連続線パスを生成
  const buildPath = (accessor: (p: (typeof points)[number]) => number | null, yMapper: (v: number) => number) => {
    let d = '';
    let started = false;
    points.forEach((p, idx) => {
      const v = accessor(p);
      if (v === null) {
        started = false;
        return;
      }
      const x = getX(idx).toFixed(1);
      const y = yMapper(v).toFixed(1);
      d += started ? ` L ${x} ${y}` : `M ${x} ${y}`;
      started = true;
    });
    return d;
  };

  const qPath = discharges.length >= 2 ? buildPath((p) => p.discharge, getQY) : '';
  const tPath = temps.length >= 2 ? buildPath((p) => p.temp, getTY) : '';

  const formatShortDate = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  const activePoint = selectedIdx !== null ? points[selectedIdx] : points[points.length - 1];

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-700">流量・水温の時系列推移</span>
        <div className="flex items-center gap-3 text-[11px]">
          {discharges.length > 0 && (
            <span className="flex items-center gap-1 font-medium text-blue-600">
              <span className="inline-block h-0.5 w-3 bg-blue-600" />
              流量 (L/min)
            </span>
          )}
          {temps.length > 0 && (
            <span className="flex items-center gap-1 font-medium text-orange-600">
              <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-orange-500" />
              水温 (℃)
            </span>
          )}
        </div>
      </div>

      {/* 選択中または最新データ点の数値ハイライト */}
      {activePoint && (
        <div className="mb-1 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600">
          <span>
            {activePoint.date.toLocaleDateString('ja-JP')}
            {selectedIdx === null ? '（最新）' : ''}
          </span>
          <div className="flex gap-3 font-mono font-bold">
            {activePoint.discharge !== null && (
              <span className="text-blue-600">{activePoint.discharge} L/min</span>
            )}
            {activePoint.temp !== null && (
              <span className="text-orange-600">{activePoint.temp} ℃</span>
            )}
          </div>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible select-none">
        {/* 横グリッド線（上・中・下） */}
        {[0, 0.5, 1].map((ratio) => {
          const y = pad.top + plotH * ratio;
          const qTick = qRange.max - (qRange.max - qRange.min) * ratio;
          const tTick = tRange.max - (tRange.max - tRange.min) * ratio;
          return (
            <g key={ratio}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={ratio === 1 ? undefined : '2 2'}
              />
              {discharges.length > 0 && (
                <text
                  x={pad.left - 5}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-blue-600 font-mono text-[9px]"
                >
                  {qTick.toFixed(1)}
                </text>
              )}
              {temps.length > 0 && (
                <text
                  x={width - pad.right + 5}
                  y={y + 3}
                  textAnchor="start"
                  className="fill-orange-600 font-mono text-[9px]"
                >
                  {tTick.toFixed(1)}
                </text>
              )}
            </g>
          );
        })}

        {/* X軸日付ラベル（最初・中間・最新） */}
        {[0, Math.floor((points.length - 1) / 2), points.length - 1]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((idx) => (
            <text
              key={idx}
              x={getX(idx)}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[9px]"
            >
              {formatShortDate(points[idx].date)}
            </text>
          ))}

        {/* 流量折れ線（青実線） */}
        {qPath && <path d={qPath} fill="none" stroke="#2563eb" strokeWidth={2.2} />}

        {/* 水温折れ線（オレンジ破線） */}
        {tPath && (
          <path
            d={tPath}
            fill="none"
            stroke="#f97316"
            strokeWidth={2}
            strokeDasharray="4 3"
          />
        )}

        {/* データ点マーカー（タップ・ホバーで詳細切り替え） */}
        {points.map((p, idx) => {
          const x = getX(idx);
          const isSelected = selectedIdx === idx;
          return (
            <g
              key={p.id}
              className="cursor-pointer"
              onMouseEnter={() => setSelectedIdx(idx)}
              onClick={() => setSelectedIdx(idx)}
            >
              {p.discharge !== null && (
                <circle
                  cx={x}
                  cy={getQY(p.discharge)}
                  r={isSelected ? 5 : 3.5}
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
              {p.temp !== null && (
                <circle
                  cx={x}
                  cy={getTY(p.temp)}
                  r={isSelected ? 5 : 3.5}
                  fill="#f97316"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}