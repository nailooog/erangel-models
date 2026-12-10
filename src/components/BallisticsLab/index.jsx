import React, {useMemo, useState} from 'react';
import weapons from '@site/src/data/weapons.json';
import {flightAt, fmt} from '@site/src/components/utils';

const weaponsByName = Object.fromEntries(weapons.weapons.map((w) => [w.name, w]));

/**
 * 弹道实验台：距离-飞行时间-下坠曲线，以及移动目标提前量。
 * 曲线数据来自武器页的 Ballistics 表；图上圆点为当前距离。
 */
export default function BallisticsLab() {
  const [aName, setAName] = useState('AKM');
  const [bName, setBName] = useState('M416');
  const [distance, setDistance] = useState(200);
  const [targetSpeed, setTargetSpeed] = useState(6);

  const a = weaponsByName[aName] ?? weapons.weapons[0];
  const b = weaponsByName[bName] ?? weapons.weapons[1];
  const ra = flightAt(a, distance);
  const rb = flightAt(b, distance);

  const chart = useMemo(() => {
    const maxD = 800;
    const points = (w) =>
      Array.from({length: 41}, (_, i) => {
        const d = (i / 40) * maxD;
        const r = flightAt(w, d);
        return {d, drop: r.drop ?? 0, flight: r.flight ?? 0};
      });
    const pa = points(a);
    const pb = points(b);
    const maxDrop = Math.max(1, ...pa.map((p) => p.drop), ...pb.map((p) => p.drop));
    const X = (d) => 34 + (d / maxD) * 456;
    const Y = (v) => 236 - (v / maxDrop) * 196;
    const path = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${X(p.d).toFixed(1)},${Y(p.drop).toFixed(1)}`).join(' ');
    return {
      width: 520,
      height: 270,
      maxDrop,
      pathA: path(pa),
      pathB: path(pb),
      ptA: {x: X(distance), y: Y(ra.drop ?? 0)},
      ptB: {x: X(distance), y: Y(rb.drop ?? 0)},
      ticks: [0, 200, 400, 600, 800].map((d) => ({x: X(d), label: `${d}`})),
      yticks: [0, 0.5, 1].map((f) => ({y: Y(maxDrop * f), label: `${(maxDrop * f).toFixed(1)} m`})),
    };
  }, [a, b, distance, ra.drop, rb.drop]);

  const leadA = (ra.flight ?? 0) * targetSpeed;
  const leadB = (rb.flight ?? 0) * targetSpeed;

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">弹道实验台 · 下坠与提前量</span>
        <span className="em-lab__hint">数据：武器页 Ballistics 表（50–1,000 m）</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <label className="em-field">
            <span>武器 A</span>
            <select className="em-select" value={aName} onChange={(e) => setAName(e.target.value)}>
              {weapons.weapons.map((w) => (
                <option key={w.name}>{w.name}</option>
              ))}
            </select>
          </label>
          <label className="em-field">
            <span>武器 B（对比）</span>
            <select className="em-select" value={bName} onChange={(e) => setBName(e.target.value)}>
              {weapons.weapons.map((w) => (
                <option key={w.name}>{w.name}</option>
              ))}
            </select>
          </label>
          <label className="em-field" style={{minWidth: 200}}>
            <span>距离：{distance} m</span>
            <input
              className="em-range"
              type="range"
              min={20}
              max={800}
              step={10}
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
            />
          </label>
          <label className="em-field" style={{minWidth: 170}}>
            <span>目标横向速度：{targetSpeed} m/s</span>
            <input
              className="em-range"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={targetSpeed}
              onChange={(e) => setTargetSpeed(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="em-grid2" style={{alignItems: 'start'}}>
          <div>
            <svg className="em-chart" viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label="下坠曲线">
              {chart.yticks.map((t) => (
                <g key={t.label}>
                  <line x1="34" y1={t.y} x2="490" y2={t.y} className="axis" />
                  <text x="30" y={t.y + 2} textAnchor="end">
                    {t.label}
                  </text>
                </g>
              ))}
              {chart.ticks.map((t) => (
                <g key={t.label}>
                  <line x1={t.x} y1="40" x2={t.x} y2="236" className="axis" />
                  <text x={t.x} y="252" textAnchor="middle">
                    {t.label} m
                  </text>
                </g>
              ))}
              <line x1="34" y1="236" x2="490" y2="236" className="axis" />
              <line x1="34" y1="40" x2="34" y2="236" className="axis" />
              <path d={chart.pathA} fill="none" stroke="#f2a900" strokeWidth="2" />
              <path d={chart.pathB} fill="none" stroke="#6fd1bd" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx={chart.ptA.x} cy={chart.ptA.y} r="3.6" fill="#f2a900" />
              <circle cx={chart.ptB.x} cy={chart.ptB.y} r="3.6" fill="#6fd1bd" />
              <text x="34" y="22">{`下坠（m） · 最大 ${chart.maxDrop.toFixed(1)} m`}</text>
            </svg>
            <div className="em-legend" style={{marginTop: '0.5rem'}}>
              <span><i style={{background: '#f2a900'}} />{a.name}</span>
              <span><i style={{background: '#6fd1bd'}} />{b.name}</span>
            </div>
          </div>

          <div>
            <div className="em-readout" style={{gridTemplateColumns: '1fr 1fr', marginTop: 0}}>
              <div>
                <div className="em-readout__label">{a.name} 飞行时间</div>
                <div className="em-readout__value">{fmt(ra.flight * 1000, 0)}<small>ms</small></div>
              </div>
              <div>
                <div className="em-readout__label">{a.name} 下坠</div>
                <div className="em-readout__value">
                  {ra.drop < 1 ? `${fmt(ra.drop * 100, 0)}` : fmt(ra.drop, 2)}
                  <small>{ra.drop < 1 ? 'cm' : 'm'}</small>
                </div>
              </div>
              <div>
                <div className="em-readout__label">{b.name} 飞行时间</div>
                <div className="em-readout__value">{fmt(rb.flight * 1000, 0)}<small>ms</small></div>
              </div>
              <div>
                <div className="em-readout__label">{b.name} 下坠</div>
                <div className="em-readout__value">
                  {rb.drop < 1 ? `${fmt(rb.drop * 100, 0)}` : fmt(rb.drop, 2)}
                  <small>{rb.drop < 1 ? 'cm' : 'm'}</small>
                </div>
              </div>
              <div>
                <div className="em-readout__label">{a.name} 提前量</div>
                <div className="em-readout__value">{fmt(leadA, 2)}<small>m</small></div>
              </div>
              <div>
                <div className="em-readout__label">{b.name} 提前量</div>
                <div className="em-readout__value">{fmt(leadB, 2)}<small>m</small></div>
              </div>
            </div>
            <p className="em-note" style={{marginTop: '0.8rem'}}>
              提前量 = 目标横向速度 × 子弹飞行时间；下坠为弹道表在该距离的垂直落差。
              距离超过表内最大行（1,000 m）时不再外推，计算按 1,000 m 处理。
            </p>
          </div>
        </div>
      </div>
      <div className="em-lab__foot">
        结论先行：同一距离下，初速高的枪飞行时间更短，需要的提前量更小；但下坠曲线还受弹道系数影响，
        两者的排序不一定一致。用表数据插值时，距离-时间近似线性、距离-下坠近似二次，误差在可接受范围内。
        真实射击还要叠加瞄准镜归零、后坐力与散布，本实验只讨论“理想弹道”。
      </div>
    </div>
  );
}
