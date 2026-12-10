import React, {useEffect, useMemo, useState} from 'react';
import bz from '@site/src/data/bluezone.json';
import {fmt, fmtTime} from '@site/src/components/utils';

const SETS = [
  {key: 'common8x8', label: '8×8 通用规则'},
  {key: 'erangelIBR', label: 'Erangel IBR（竞技）'},
];

/**
 * 蓝圈阶段时间轴：悬停/点击查看阶段参数，支持按阶段播放。
 * 半径比来自规则表（相对上一圈），绝对半径以真实对局首圈中位数 5,820 m 为锚点递推。
 */
export default function ZoneTimeline({initialRadius = 5820}) {
  const [setKey, setSetKey] = useState('common8x8');
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);

  const set = bz[setKey];
  const phases = set.phases;

  useEffect(() => {
    setSelected(0);
    setPlaying(false);
  }, [setKey]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setSelected((i) => {
        if (i >= phases.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1400);
    return () => clearInterval(timer);
  }, [playing, phases.length]);

  const radii = useMemo(() => {
    let r = initialRadius;
    return phases.map((p) => {
      const ratio = p.radiusRatio === null || p.radiusRatio === undefined ? 1 : p.radiusRatio / 100;
      r = r * ratio;
      return r;
    });
  }, [phases, initialRadius]);

  const total = phases[phases.length - 1]?.end ?? 0;
  const phase = phases[selected];
  const totalOf = Math.max(
    1,
    ...phases.map((p) => (p.delay ?? 0) + (p.warning ?? 0) + (p.shrink ?? 0)),
  );

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">蓝圈阶段时间轴</span>
        <span className="em-lab__hint">数据：pubg.gs blue zone 规则表 · 点击阶段查看参数</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <div className="em-seg">
            {SETS.map((s) => (
              <button
                key={s.key}
                type="button"
                className={s.key === setKey ? 'is-active' : ''}
                onClick={() => setSetKey(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="em-btn em-btn--ghost"
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? '暂停' : '播放阶段'}
          </button>
          <span className="em-note">
            总时长 {fmtTime(total)} · {phases.length} 个阶段 · 首圈半径锚点 {fmt(initialRadius)} m
          </span>
        </div>

        <div className="em-timeline">
          {phases.map((p, i) => {
            const widths = [p.delay ?? 0, p.warning ?? 0, p.shrink ?? 0];
            return (
              <div
                key={p.phase}
                className={`em-timeline__row ${i === selected ? 'is-active' : ''}`}
                onClick={() => setSelected(i)}
                onKeyDown={(e) => e.key === 'Enter' && setSelected(i)}
                role="button"
                tabIndex={0}
              >
                <span className="em-timeline__phase">{p.phase}</span>
                <div className="em-timeline__bar" title={`${p.at} · DPS ${p.dps}`}>
                  <div
                    className="em-timeline__seg em-timeline__seg--delay"
                    style={{width: `${((p.delay ?? 0) / totalOf) * 100}%`}}
                  />
                  <div
                    className="em-timeline__seg em-timeline__seg--warn"
                    style={{width: `${((p.warning ?? 0) / totalOf) * 100}%`}}
                  />
                  <div
                    className="em-timeline__seg em-timeline__seg--shrink"
                    style={{width: `${((p.shrink ?? 0) / totalOf) * 100}%`}}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="em-timeline__detail">
          <div>
            <dt>阶段 / 时段</dt>
            <dd>
              {phase.phase} · {fmtTime(phase.start)}–{fmtTime(phase.end)}
            </dd>
          </div>
          <div>
            <dt>等待 · 警告 · 收缩</dt>
            <dd>
              {fmtTime(phase.delay)} · {fmtTime(phase.warning)} · {fmtTime(phase.shrink)}
            </dd>
          </div>
          <div>
            <dt>半径（相对上一圈）</dt>
            <dd>{phase.radiusRatio ?? '—'}%</dd>
          </div>
          <div>
            <dt>绝对半径（锚定递推）</dt>
            <dd>{radii[selected] ? `${fmt(radii[selected], 0)} m` : '—'}</dd>
          </div>
          <div>
            <dt>圈外 DPS / 伤害倍率</dt>
            <dd>
              {phase.dps ?? '—'} / {phase.magnifier ?? '—'}
            </dd>
          </div>
          <div>
            <dt>陆地比例 / 偏移</dt>
            <dd>
              {phase.landRatio ?? '—'} / {phase.spreadBias ?? '—'}
            </dd>
          </div>
        </div>
      </div>
      <div className="em-lab__foot">
        橙色段为预警、红色段为实际收缩、灰色为等待。半径字段是“下一圈半径 ÷ 当前圈半径”，
        因此必须从首圈绝对半径开始逐级相乘；首圈绝对半径随对局模式变化，本图取 LWC 海岛
        1,400 场真实对局的首圈半径中位数 5,820 m 作为演示锚点。
      </div>
    </div>
  );
}
