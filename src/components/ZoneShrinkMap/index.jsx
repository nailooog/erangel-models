import React, {useEffect, useMemo, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import bz from '@site/src/data/bluezone.json';
import {fmt, fmtTime} from '@site/src/components/utils';

/**
 * 一场真实 LWC 对局的缩圈动画：背景为海岛地形阴影图，
 * 圆环来自 matchlogs 的 circles（每 10 秒一个快照，播放时抽稀）。
 */
export default function ZoneShrinkMap() {
  const data = bz.sampleMatch;
  const img = useBaseUrl('/img/erangel-relief.webp');
  const circles = data?.circles ?? [];
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || circles.length === 0) return undefined;
    const timer = setInterval(() => {
      setIdx((i) => {
        if (i >= circles.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 65);
    return () => clearInterval(timer);
  }, [playing, circles.length]);

  if (!circles.length) return null;

  const c = circles[idx];
  const prev = idx > 0 ? circles[idx - 1] : null;
  const pct = (v) => `${(v * 100).toFixed(2)}%`;
  const cx = c.x * 100;
  const cy = c.y * 100;
  const r = c.r * 100;
  const shift = useMemo(() => {
    if (!prev) return null;
    const dx = c.x - prev.x;
    const dy = c.y - prev.y;
    return {dx, dy, meters: Math.hypot(dx, dy) * 8160};
  }, [c, prev]);

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">真实对局的缩圈过程</span>
        <span className="em-lab__hint">
          LWC matchlog · {data.matchId?.slice(0, 8)}… · 时长 {fmtTime(data.duration)}
        </span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <button
            type="button"
            className="em-btn em-btn--solid"
            onClick={() => {
              if (idx >= circles.length - 1) setIdx(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? '暂停' : idx >= circles.length - 1 ? '重播' : '播放缩圈'}
          </button>
          <div className="em-field" style={{flex: 1, minWidth: 220}}>
            <span>时间轴</span>
            <input
              className="em-range"
              type="range"
              min={0}
              max={circles.length - 1}
              value={idx}
              onChange={(e) => {
                setPlaying(false);
                setIdx(Number(e.target.value));
              }}
            />
          </div>
          <span className="em-note">第 {idx + 1}/{circles.length} 帧</span>
        </div>

        <div className="em-grid2" style={{alignItems: 'start'}}>
          <div className="em-map-wrap">
            <svg className="em-map-svg" viewBox="0 0 100 100" role="img" aria-label="海岛缩圈动画">
              <image href={img} x="0" y="0" width="100" height="100" opacity="0.92" />
              {/* 网格：8×8，每格 1,020 m */}
              {Array.from({length: 9}, (_, i) => (
                <g key={i}>
                  <line x1={i * 12.5} y1="0" x2={i * 12.5} y2="100" stroke="rgba(242,169,0,.16)" strokeWidth="0.15" />
                  <line x1="0" y1={i * 12.5} x2="100" y2={i * 12.5} stroke="rgba(242,169,0,.16)" strokeWidth="0.15" />
                </g>
              ))}
              {/* 上一圈 */}
              {prev ? (
                <circle
                  cx={prev.x * 100}
                  cy={prev.y * 100}
                  r={Math.max(prev.r * 100, 0.3)}
                  fill="none"
                  stroke="rgba(157,154,144,.75)"
                  strokeWidth="0.35"
                  strokeDasharray="2 1.2"
                />
              ) : null}
              {/* 当前圈 */}
              <circle
                cx={cx}
                cy={cy}
                r={Math.max(r, 0.3)}
                fill="rgba(242,169,0,.06)"
                stroke="#f2a900"
                strokeWidth="0.5"
              />
              <circle cx={cx} cy={cy} r="0.8" fill="#d93a2b" />
              {/* 圈心位移 */}
              {prev ? (
                <g>
                  <line
                    x1={prev.x * 100}
                    y1={prev.y * 100}
                    x2={cx}
                    y2={cy}
                    stroke="#6fd1bd"
                    strokeWidth="0.3"
                    strokeDasharray="1 0.8"
                  />
                  <circle cx={prev.x * 100} cy={prev.y * 100} r="0.45" fill="#6fd1bd" />
                </g>
              ) : null}
            </svg>
            <span className="em-map-badge">Erangel · 8,160 m × 8,160 m</span>
          </div>

          <div className="em-sim-panel">
            <div className="em-readout" style={{gridTemplateColumns: '1fr 1fr', marginTop: 0}}>
              <div>
                <div className="em-readout__label">比赛时间</div>
                <div className="em-readout__value">{fmtTime(c.t)}</div>
              </div>
              <div>
                <div className="em-readout__label">圈半径</div>
                <div className="em-readout__value">
                  {fmt(c.r * 8160, 0)}
                  <small>m</small>
                </div>
              </div>
              <div>
                <div className="em-readout__label">圈心（米）</div>
                <div className="em-readout__value" style={{fontSize: '1.05rem'}}>
                  {fmt(c.x * 8160, 0)}, {fmt(c.y * 8160, 0)}
                </div>
              </div>
              <div>
                <div className="em-readout__label">存活 / 队伍</div>
                <div className="em-readout__value">
                  {c.alive ?? '—'}
                  <small>/ {c.aliveTeams ?? '—'}</small>
                </div>
              </div>
            </div>
            {shift ? (
              <p className="em-note" style={{marginTop: '0.7rem'}}>
                与上一帧相比，圈心位移 {fmt(shift.meters, 0)} m
                （归一化 {shift.dx >= 0 ? '+' : ''}
                {shift.dx.toFixed(3)}, {shift.dy >= 0 ? '+' : ''}
                {shift.dy.toFixed(3)}）。
              </p>
            ) : (
              <p className="em-note" style={{marginTop: '0.7rem'}}>
                初始安全区：几乎覆盖整张海岛图，随后按规则逐级收缩。
              </p>
            )}
            <div className="em-legend" style={{marginTop: '0.6rem'}}>
              <span><i style={{background: '#f2a900'}} />当前白圈</span>
              <span><i style={{background: '#6fd1bd'}} />圈心位移</span>
              <span><i style={{background: '#9d9a90'}} />上一帧</span>
            </div>
          </div>
        </div>
      </div>
      <div className="em-lab__foot">
        圆圈是每 10 秒一个快照；播放时为了流畅做了抽稀。注意：圈半径由规则决定（同一阶段固定），
        随机的是圈心位置——这正是后续“下一圈预测”章节要把随机性建模的对象。
      </div>
    </div>
  );
}
