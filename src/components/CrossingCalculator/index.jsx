import React, {useMemo, useState} from 'react';
import {fmt, fmtTime} from '@site/src/components/utils';

const SPEEDS = [
  {label: '步行 ≈ 2.5 m/s', value: 2.5},
  {label: '跑步 ≈ 4.0 m/s', value: 4.0},
  {label: '疾跑 ≈ 5.5 m/s', value: 5.5},
  {label: '载具 ≈ 20 m/s', value: 20},
];

/**
 * 进圈可行性：距离、剩余时间、移动速度三者能否同时满足。
 * 判据： v ≥ d / t；或等价地 d ≤ v·t。
 */
export default function CrossingCalculator() {
  const [distance, setDistance] = useState(800);
  const [time, setTime] = useState(120);
  const [speed, setSpeed] = useState(5.5);

  const res = useMemo(() => {
    const required = distance / time;
    const margin = speed * time - distance;
    const needTime = distance / speed;
    return {
      required,
      margin,
      needTime,
      ok: margin >= 0,
      slack: time - needTime,
    };
  }, [distance, time, speed]);

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">进圈可行性计算器</span>
        <span className="em-lab__hint">判据：v ≥ d / t，等价于 d ≤ v·t</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <label className="em-field" style={{minWidth: 220}}>
            <span>到白圈边的距离 d = {fmt(distance)} m</span>
            <input className="em-range" type="range" min={50} max={4000} step={50} value={distance} onChange={(e) => setDistance(Number(e.target.value))} />
          </label>
          <label className="em-field" style={{minWidth: 200}}>
            <span>收缩结束前剩余时间 t = {fmtTime(time)}</span>
            <input className="em-range" type="range" min={15} max={480} step={5} value={time} onChange={(e) => setTime(Number(e.target.value))} />
          </label>
          <label className="em-field">
            <span>移动速度</span>
            <select className="em-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              {SPEEDS.map((s) => (
                <option key={s.label} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="em-readout">
          <div>
            <div className="em-readout__label">所需最低速度</div>
            <div className="em-readout__value">
              {fmt(res.required, 2)}
              <small>m/s</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">按当前速度需要</div>
            <div className="em-readout__value">{fmtTime(res.needTime)}</div>
          </div>
          <div>
            <div className="em-readout__label">时间余量</div>
            <div className="em-readout__value" style={{color: res.ok ? '#6fd1bd' : '#d93a2b'}}>
              {res.slack >= 0 ? '+' : ''}
              {fmt(res.slack, 0)}
              <small>s</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">距离余量</div>
            <div className="em-readout__value" style={{color: res.ok ? '#6fd1bd' : '#d93a2b'}}>
              {res.margin >= 0 ? '+' : ''}
              {fmt(res.margin, 0)}
              <small>m</small>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '1rem',
            padding: '0.9rem 1rem',
            border: `1px solid ${res.ok ? 'rgba(111,209,189,.5)' : 'rgba(217,58,43,.6)'}`,
            background: res.ok ? 'rgba(111,209,189,.07)' : 'rgba(217,58,43,.08)',
            borderRadius: 3,
          }}
        >
          <strong style={{color: res.ok ? '#6fd1bd' : '#e0604c'}}>
            {res.ok ? '能进圈。' : '按当前速度进不了圈。'}
          </strong>{' '}
          {res.ok
            ? `以 ${speed} m/s 直行，需 ${fmtTime(res.needTime)}，比截止时间早 ${fmt(res.slack, 0)} s 到达；` +
              `若中途停顿超过 ${fmt(res.slack, 0)} s 就会失败。`
            : `需要至少 ${fmt(res.required, 2)} m/s（或把直线距离缩短到 ${fmt(speed * time, 0)} m 以内）；` +
              `以当前速度还差 ${fmt(-res.margin, 0)} m，约 ${fmt(-res.slack, 0)} s。`}
        </div>

        <p className="em-mono em-note" style={{marginTop: '0.8rem'}}>
          v_req = d / t = {fmt(distance)} / {fmt(time)} = {fmt(res.required, 2)} m/s；
          v·t − d = {speed} × {time} − {fmt(distance)} = {fmt(res.margin, 0)} m
        </p>
      </div>
      <div className="em-lab__foot">
        这是“理想直线”判据：真实进圈还要叠加地形绕行、坡度、桥梁/河流、载具换乘与对手拦截。
        但它给出了最小必要条件——达不到这个速度，后面的战术选择都没有意义。下一步可以把 d 换成
        “沿地形的最短路径长度”，把 v 换成“分段速度”，就得到更接近真实的时间核算模型。
      </div>
    </div>
  );
}
