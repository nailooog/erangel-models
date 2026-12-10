// 交互组件共用的纯函数与常量
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const fmt = (v, digits = 0) =>
  v === null || v === undefined || Number.isNaN(v)
    ? '—'
    : Number(v).toLocaleString('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });

export const fmtTime = (s) => {
  if (s === null || s === undefined) return '—';
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
};

export const fmtPct = (v, digits = 0) => (v === null ? '—' : `${(v * 100).toFixed(digits)}%`);

/** 从武器页的距离-飞行时间表插值；距离范围外做线性外推。 */
export function flightAt(weapon, distance) {
  const rows = weapon.flight || [];
  if (!rows.length) return {flight: null, drop: null, speed: null};
  const d = clamp(distance, 0, 1000);
  if (d <= rows[0].distance) {
    const t = rows[0].distance ? d / rows[0].distance : 0;
    return {
      flight: rows[0].flight * t,
      drop: rows[0].drop * t * t,
      speed: rows[0].speed,
    };
  }
  for (let i = 1; i < rows.length; i += 1) {
    const a = rows[i - 1];
    const b = rows[i];
    if (d <= b.distance) {
      const t = (d - a.distance) / (b.distance - a.distance);
      return {
        flight: lerp(a.flight, b.flight, t),
        drop: lerp(a.drop, b.drop, t * t),
        speed: lerp(a.speed, b.speed, t),
      };
    }
  }
  const last = rows[rows.length - 1];
  const speed = last.speed || 300;
  return {
    flight: last.flight + (d - last.distance) / speed,
    drop: last.drop + (d - last.distance) * 0.02,
    speed,
  };
}

/**
 * TTK：护甲只对对应槽位生效（头→头盔，躯干/骨盆→防弹衣，四肢无护甲）。
 * 公式：eff = hitDamage × 命中区倍率 × (1 − 减伤)
 *       shots = ceil(100 / eff)
 *       ttk = (shots − 1) × (60 / RPM) + 飞行时间
 */
export function computeTTK(weapon, armorReduction, zone, distance) {
  const z = weapon.zones?.[zone];
  const multiplier = z?.multiplier ?? 1;
  const covered = z?.armour && z.armour !== 'none';
  const reduction = covered ? armorReduction : 0;
  const perShot = weapon.hitDamage * multiplier * (1 - reduction);
  const shots = Math.max(1, Math.ceil(100 / perShot));
  const cycle = weapon.rpm ? 60 / weapon.rpm : null;
  const {flight, drop, speed} = flightAt(weapon, distance);
  const ttk = (cycle === null ? null : (shots - 1) * cycle + (flight || 0));
  return {perShot, shots, cycle, flight, drop, speed, ttk, reduction, covered, multiplier};
}

/** PNG / 图片资源走 Docusaurus baseUrl，保证 GitHub Pages 子路径可用。 */
export const mapImagePath = (baseUrl) => `${baseUrl.replace(/\/$/, '')}/img/erangel-relief.webp`;
