import React, {useMemo, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import bz from '@site/src/data/bluezone.json';
import {fmt, fmtPct} from '@site/src/components/utils';

const emp = bz.empirical;
const phasesAvailable = Array.from(
  new Set(emp.shiftSamples.map((s) => s.from)),
).sort((a, b) => a - b);

/**
 * 下一圈模拟器：从 1,400 场真实对局的经验位移分布中抽样，
 * 叠加显示“当前圈 → 下一圈”的圈心与半径。
 */
export default function NextCircleSimulator() {
  const img = useBaseUrl('/img/erangel-relief.webp');
  const [phase, setPhase] = useState(phasesAvailable[0] ?? 1);
  const [history, setHistory] = useState([]);
  const [last, setLast] = useState(null);

  const phaseStat = emp.phaseStats.find((p) => p.phase === phase);
  const nextStat = emp.phaseStats.find((p) => p.phase === phase + 1);
  const shiftStat = emp.shiftStats.find((s) => s.from === phase);
  const pool = useMemo(() => emp.shiftSamples.filter((s) => s.from === phase), [phase]);

  const draw = () => {
    if (!pool.length) return;
    const s = pool[Math.floor(Math.random() * pool.length)];
    const r0 = phaseStat?.rMedian ?? 0.3;
    const r1 = nextStat?.rMedian ?? r0 * 0.5;
    const item = {dx: s.dx, dy: s.dy, ratio: s.ratio, r0, r1, phase};
    setLast(item);
    setHistory((h) => [...h.slice(-23), item]);
  };

  const scatter = useMemo(() => {
    const max = Math.max(0.05, ...pool.map((s) => Math.max(Math.abs(s.dx), Math.abs(s.dy))));
    const cx = 130;
    const cy = 130;
    const scale = 100 / max;
    const dots = pool.map((s, i) => ({
      x: cx + s.dx * scale,
      y: cy - s.dy * scale,
      key: i,
    }));
    return {cx, cy, max, dots, size: 260};
  }, [pool]);

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">下一圈预测模拟器</span>
        <span className="em-lab__hint">经验分布来自 {emp.matches} 场 LWC 海岛对局的 ranked_zones</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <label className="em-field">
            <span>当前阶段（从）</span>
            <select
              className="em-select"
              value={phase}
              onChange={(e) => {
                setPhase(Number(e.target.value));
                setHistory([]);
                setLast(null);
              }}
            >
              {phasesAvailable.map((p) => (
                <option key={p} value={p}>
                  {p} → {p + 1} 圈
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="em-btn em-btn--solid" onClick={draw}>
            抽样下一圈
          </button>
          <button type="button" className="em-btn em-btn--ghost" onClick={() => setHistory([])}>
            清空轨迹
          </button>
          <span className="em-note">
            样本 {pool.length} 个 · 位移中位数 {fmt((shiftStat?.distMedian ?? 0) * 8160, 0)} m · P90{' '}
            {fmt((shiftStat?.distP90 ?? 0) * 8160, 0)} m
          </span>
        </div>

        <div className="em-sim-grid">
          <div className="em-map-wrap">
            <svg className="em-map-svg" viewBox="0 0 100 100" role="img" aria-label="下一圈模拟">
              <image href={img} x="0" y="0" width="100" height="100" opacity="0.9" />
              {Array.from({length: 9}, (_, i) => (
                <g key={i}>
                  <line x1={i * 12.5} y1="0" x2={i * 12.5} y2="100" stroke="rgba(242,169,0,.12)" strokeWidth="0.15" />
                  <line x1="0" y1={i * 12.5} x2="100" y2={i * 12.5} stroke="rgba(242,169,0,.12)" strokeWidth="0.15" />
                </g>
              ))}
              {/* 当前圈 */}
              <circle
                cx="50"
                cy="50"
                r={Math.max(1, (phaseStat?.rMedian ?? 0.3) * 100)}
                fill="rgba(242,169,0,.05)"
                stroke="#f2a900"
                strokeWidth="0.5"
              />
              <circle cx="50" cy="50" r="0.8" fill="#f2a900" />
              {history.map((h, i) => {
                const cx = (50 + h.dx * 100).toFixed(2);
                const cy = (50 - h.dy * 100).toFixed(2);
                const opacity = 0.12 + (i / Math.max(1, history.length - 1)) * 0.7;
                return (
                  <g key={`${h.dx}-${h.dy}-${i}`} style={{opacity}}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={Math.max(0.8, h.r1 * 100)}
                      fill="rgba(111,209,189,.05)"
                      stroke="#6fd1bd"
                      strokeWidth="0.35"
                    />
                    <line x1="50" y1="50" x2={cx} y2={cy} stroke="#6fd1bd" strokeWidth="0.18" strokeDasharray="0.8 0.8" />
                  </g>
                );
              })}
              {last ? (
                <g>
                  <circle
                    cx={(50 + last.dx * 100).toFixed(2)}
                    cy={(50 - last.dy * 100).toFixed(2)}
                    r={Math.max(0.8, last.r1 * 100)}
                    fill="rgba(111,209,189,.1)"
                    stroke="#f4efe4"
                    strokeWidth="0.5"
                  />
                  <circle cx={(50 + last.dx * 100).toFixed(2)} cy={(50 - last.dy * 100).toFixed(2)} r="0.55" fill="#d93a2b" />
                </g>
              ) : null}
            </svg>
            <span className="em-map-badge">抽样的下一圈均为“可能位置”，不是唯一真值</span>
          </div>

          <div>
            <svg className="em-chart" viewBox="0 0 260 260" role="img" aria-label="圈心位移散点">
              <line x1="130" y1="20" x2="130" y2="240" className="axis" />
              <line x1="20" y1="130" x2="240" y2="130" className="axis" />
              <text x="234" y="126" textAnchor="end">+x</text>
              <text x="134" y="26">+y</text>
              {scatter.dots.map((d) => (
                <circle key={d.key} cx={d.x} cy={d.y} r="1.4" fill="#6fd1bd" opacity="0.55" />
              ))}
              {last ? (
                <line
                  x1="130"
                  y1="130"
                  x2={130 + last.dx * (100 / scatter.max)}
                  y2={130 - last.dy * (100 / scatter.max)}
                  stroke="#f2a900"
                  strokeWidth="1.2"
                />
              ) : null}
              <circle cx="130" cy="130" r="2" fill="#f2a900" />
            </svg>
            <div className="em-readout" style={{gridTemplateColumns: '1fr 1fr'}}>
              <div>
                <div className="em-readout__label">抽样位移</div>
                <div className="em-readout__value">
                  {last ? fmt(Math.hypot(last.dx, last.dy) * 8160, 0) : '—'}
                  <small>m</small>
                </div>
              </div>
              <div>
                <div className="em-readout__label">半径比</div>
                <div className="em-readout__value">{last ? fmtPct(last.ratio, 1) : '—'}</div>
              </div>
              <div>
                <div className="em-readout__label">下一圈半径</div>
                <div className="em-readout__value">
                  {last ? fmt(last.r1 * 8160, 0) : '—'}
                  <small>m</small>
                </div>
              </div>
              <div>
                <div className="em-readout__label">已抽样本</div>
                <div className="em-readout__value">{history.length}<small>个</small></div>
              </div>
            </div>
            <p className="em-note" style={{marginTop: '0.7rem'}}>
              散点图为该阶段所有经验位移；黄色线段是本次抽样。可连续抽样，观察位移的可重复范围。
            </p>
          </div>
        </div>
      </div>
      <div className="em-lab__foot">
        经验事实：新圈半径由规则固定（比值几乎不变），随机的是圈心位移；位移近似各向同性（均值接近 0），
        但前几圈的位移尺度明显更大。预测时应分别建模“半径（确定性）”和“圈心（随机性）”，
        并把陆地比例（land ratio）作为约束，而不是把整个圈当随机对象。
      </div>
    </div>
  );
}
