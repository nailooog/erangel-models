import React, {useMemo, useState} from 'react';
import weapons from '@site/src/data/weapons.json';
import {computeTTK, fmt} from '@site/src/components/utils';

const ZONES = [
  {key: 'Torso', label: '躯干'},
  {key: 'Head', label: '头部'},
  {key: 'Pelvis', label: '骨盆'},
  {key: 'Arm', label: '手臂'},
  {key: 'Leg', label: '腿部'},
];

const ARMOR = [
  {key: '0', label: '无护甲'},
  {key: '1', label: '一级'},
  {key: '2', label: '二级'},
  {key: '3', label: '三级'},
];

/**
 * TTK（Time To Kill）计算器：选择武器/护甲/命中区/距离，
 * 显示每发伤害、射击发数、射击间隔、飞行时间与理论 TTK。
 */
export default function TTKCalculator() {
  const [weaponName, setWeaponName] = useState('AKM');
  const [armorKey, setArmorKey] = useState('2');
  const [zone, setZone] = useState('Torso');
  const [distance, setDistance] = useState(100);

  const weapon = weapons.weapons.find((w) => w.name === weaponName) ?? weapons.weapons[0];
  const armor = useMemo(() => {
    const map = {};
    Object.entries(weapons.armorReduction).forEach(([k, v]) => (map[k] = v));
    return map;
  }, []);
  const res = computeTTK(weapon, armor[armorKey] ?? 0, zone, distance);

  const ranking = useMemo(() => {
    return weapons.weapons
      .map((w) => {
        const r = computeTTK(w, armor[armorKey] ?? 0, zone, distance);
        return {name: w.name, ttk: r.ttk, shots: r.shots, perShot: r.perShot};
      })
      .sort((a, b) => (a.ttk ?? 99) - (b.ttk ?? 99));
  }, [armor, armorKey, zone, distance]);

  const shotsToShow = Math.min(res.shots, 24);
  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">TTK 计算器</span>
        <span className="em-lab__hint">数据：pubg.gs 武器页 / ballistics 页 / gear 页（Update 44.2）</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <label className="em-field">
            <span>武器</span>
            <select className="em-select" value={weaponName} onChange={(e) => setWeaponName(e.target.value)}>
              {weapons.weapons.map((w) => (
                <option key={w.name} value={w.name}>
                  {w.name}（{w.ammo || '—'}）
                </option>
              ))}
            </select>
          </label>
          <label className="em-field">
            <span>护甲</span>
            <select className="em-select" value={armorKey} onChange={(e) => setArmorKey(e.target.value)}>
              {ARMOR.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <label className="em-field">
            <span>命中区</span>
            <select className="em-select" value={zone} onChange={(e) => setZone(e.target.value)}>
              {ZONES.map((z) => (
                <option key={z.key} value={z.key}>
                  {z.label}
                </option>
              ))}
            </select>
          </label>
          <label className="em-field" style={{minWidth: 220}}>
            <span>交战距离：{distance} m</span>
            <input
              className="em-range"
              type="range"
              min={10}
              max={800}
              step={10}
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="em-readout">
          <div>
            <div className="em-readout__label">每发有效伤害</div>
            <div className="em-readout__value">
              {fmt(res.perShot, 1)}
              <small>HP</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">需要命中</div>
            <div className="em-readout__value">
              {res.shots}
              <small>发</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">射击间隔</div>
            <div className="em-readout__value">
              {fmt(res.cycle * 1000, 0)}
              <small>ms</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">飞行时间</div>
            <div className="em-readout__value">
              {fmt(res.flight * 1000, 0)}
              <small>ms</small>
            </div>
          </div>
          <div>
            <div className="em-readout__label">理论 TTK</div>
            <div className="em-readout__value" style={{color: '#f2a900'}}>
              {fmt(res.ttk * 1000, 0)}
              <small>ms</small>
            </div>
          </div>
        </div>

        <div className="em-shots" aria-hidden="true">
          {Array.from({length: shotsToShow}, (_, i) => (
            <span key={i} className={`em-shot ${i === shotsToShow - 1 ? 'is-lethal' : ''}`} />
          ))}
          {res.shots > shotsToShow ? <span className="em-note">…共 {res.shots} 发</span> : null}
        </div>

        <p className="em-note" style={{marginTop: '0.8rem', fontFamily: 'var(--em-mono)'}}>
          eff = {fmt(weapon.hitDamage, 0)} × {res.multiplier} × (1 − {fmt(res.reduction * 100, 0)}%)
          = {fmt(res.perShot, 2)} → shots = ⌈100 / {fmt(res.perShot, 2)}⌉ = {res.shots}；
          TTK = ({res.shots} − 1) × {fmt(res.cycle * 1000, 1)} ms + {fmt(res.flight * 1000, 0)} ms
          = {fmt(res.ttk * 1000, 0)} ms
        </p>

        <h4 style={{marginTop: '1.4rem'}}>同一设定下的武器排序（{ZONES.find((z) => z.key === zone)?.label} · {ARMOR.find((a) => a.key === armorKey)?.label} · {distance} m）</h4>
        <div className="em-ttk-grid">
          {ranking.slice(0, 8).map((r, i) => (
            <div key={r.name} className={`em-weapon-card ${i === 0 ? 'is-best' : ''}`}>
              <div style={{display: 'flex', justifyContent: 'space-between', gap: '0.5rem'}}>
                <strong style={{color: r.name === weaponName ? '#f2a900' : '#f4efe4'}}>{r.name}</strong>
                <span className="em-mono" style={{color: '#9d9a90'}}>{fmt(r.ttk * 1000, 0)} ms</span>
              </div>
              <div className="em-note" style={{marginTop: '0.3rem'}}>
                {r.shots} 发 · 每发 {fmt(r.perShot, 1)} HP
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="em-lab__foot">
        公式假设：护甲满耐久、命中即生效、不考虑后坐力/弹道散布/命中率；护甲减伤为一级 30%、二级 40%、
        三级 55%（gear 页），只对覆盖部位生效（头盔→头，防弹衣→躯干/骨盆）。基础伤害采用 ballistics 页的
        “Hit damage”（如 AKM 48、M416 40），与武器页 TTK 表一致；武器页概览表的 Damage 列按参考距离取整，数值会略小，
        引用时注意区分。
      </div>
    </div>
  );
}
