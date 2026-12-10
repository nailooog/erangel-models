import React, {useMemo, useState} from 'react';

const UNITS = [
  {key: 'm', label: '米（m）'},
  {key: 'cm', label: '厘米（cm，游戏世界坐标）'},
  {key: 'norm', label: '归一化（0–1）'},
  {key: 'px8192', label: '高程图像素（8192²）'},
  {key: 'px1000', label: '掩膜像素（1000²）'},
];

const CELL = 1020; // 8×8 网格每格边长（米）
const SIZE = 8160;

const toMeters = (v, unit) => {
  if (unit === 'm') return v;
  if (unit === 'cm') return v / 100;
  if (unit === 'norm') return v * SIZE;
  if (unit === 'px8192') return (v / 8192) * SIZE;
  if (unit === 'px1000') return (v / 1000) * SIZE;
  return v;
};

/**
 * 坐标转换器：同一位置在游戏世界坐标、归一化坐标、高程图像素、掩膜像素之间换算，
 * 并给出 8×8 网格编号（A–H、1–8）。
 */
export default function CoordConverter() {
  const [unit, setUnit] = useState('m');
  const [x, setX] = useState(4090);
  const [y, setY] = useState(2040);
  const [raw, setRaw] = useState(37789);

  const xm = toMeters(x, unit);
  const ym = toMeters(y, unit);
  const values = useMemo(() => {
    const nx = xm / SIZE;
    const ny = ym / SIZE;
    const col = Math.max(0, Math.min(7, Math.floor(xm / CELL)));
    const row = Math.max(0, Math.min(7, Math.floor(ym / CELL)));
    return {
      m: [xm, ym],
      cm: [xm * 100, ym * 100],
      norm: [nx, ny],
      px8192: [nx * 8192, ny * 8192],
      px1000: [nx * 1000, ny * 1000],
      grid: `${String.fromCharCode(65 + col)} ${String.fromCharCode(65 + row)}`,
      elevation: (raw - 32767.5) * (512 / 65535),
    };
  }, [xm, ym, raw]);

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">坐标转换器</span>
        <span className="em-lab__hint">Erangel：8,160 m × 8,160 m；高程图 8192²；8×8 网格每格 1,020 m</span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <label className="em-field">
            <span>输入单位</span>
            <select className="em-select" value={unit} onChange={(e) => setUnit(e.target.value)}>
              {UNITS.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.label}
                </option>
              ))}
            </select>
          </label>
          <label className="em-field">
            <span>x</span>
            <input className="em-input" type="number" value={x} onChange={(e) => setX(Number(e.target.value))} />
          </label>
          <label className="em-field">
            <span>y</span>
            <input className="em-input" type="number" value={y} onChange={(e) => setY(Number(e.target.value))} />
          </label>
          <label className="em-field">
            <span>高程原始值（可选）</span>
            <input className="em-input" type="number" value={raw} onChange={(e) => setRaw(Number(e.target.value))} />
          </label>
        </div>

        <div className="em-readout">
          <div>
            <div className="em-readout__label">米</div>
            <div className="em-readout__value" style={{fontSize: '1.08rem'}}>
              {values.m[0].toFixed(1)}, {values.m[1].toFixed(1)}
            </div>
          </div>
          <div>
            <div className="em-readout__label">游戏世界坐标（cm）</div>
            <div className="em-readout__value" style={{fontSize: '1.02rem'}}>
              {Math.round(values.cm[0])}, {Math.round(values.cm[1])}
            </div>
          </div>
          <div>
            <div className="em-readout__label">归一化</div>
            <div className="em-readout__value" style={{fontSize: '1.02rem'}}>
              {values.norm[0].toFixed(4)}, {values.norm[1].toFixed(4)}
            </div>
          </div>
          <div>
            <div className="em-readout__label">8192² 像素</div>
            <div className="em-readout__value" style={{fontSize: '1.02rem'}}>
              {values.px8192[0].toFixed(1)}, {values.px8192[1].toFixed(1)}
            </div>
          </div>
          <div>
            <div className="em-readout__label">1000² 掩膜像素</div>
            <div className="em-readout__value" style={{fontSize: '1.02rem'}}>
              {values.px1000[0].toFixed(1)}, {values.px1000[1].toFixed(1)}
            </div>
          </div>
          <div>
            <div className="em-readout__label">网格</div>
            <div className="em-readout__value">{values.grid}</div>
          </div>
          <div>
            <div className="em-readout__label">高程（由原始值）</div>
            <div className="em-readout__value">
              {values.elevation.toFixed(1)}
              <small>m</small>
            </div>
          </div>
        </div>

        <p className="em-mono em-note" style={{marginTop: '0.8rem'}}>
          m = cm / 100；norm = m / 8160；px8192 = norm × 8192；px1000 = norm × 1000；
          grid = (⌊x/1020⌋, ⌊y/1020⌋)（字母 A–H + 行号 1–8）；
          elevation = (raw − 32767.5) × 512 / 65535
        </p>
      </div>
      <div className="em-lab__foot">
        最大的坑是“单位混用”：telemetry 用 cm（整数），LWC 用 0–1 归一化，高程图是 16bit 原始整数，
        掩膜是 1000² 像素。进入模型前先全部转成“米”，并明确 y 轴方向（x 向东、y 向南，原点在西北角）。
      </div>
    </div>
  );
}
