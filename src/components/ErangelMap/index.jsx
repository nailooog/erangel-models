import React, {useEffect, useRef, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import mapData from '@site/src/data/map.json';
import matches from '@site/src/data/matches.json';

const W = 1000;

const LAYER_DEFS = [
  {key: 'heat', label: '落点热度', color: '#f2a900'},
  {key: 'loot', label: '物资刷新点', color: '#6fd1bd'},
  {key: 'vehicles', label: '载具刷新点', color: '#f2c96b'},
  {key: 'supplies', label: '补给箱', color: '#d93a2b'},
  {key: 'kills', label: '击杀点', color: '#e0604c'},
  {key: 'pois', label: '命名地点', color: '#ffffff'},
];

/**
 * 海岛交互地图：
 *  - 可切换 6 个图层（落点热度、物资、载具、补给箱、击杀点、POI）
 *  - 悬停查看 POI 名称/坐标/半径，或落点热度
 *  - 单击图例切换；鼠标悬停实时重绘
 */
export default function ErangelMap({defaultLayers = ['heat', 'pois', 'loot']}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const [layers, setLayers] = useState(() =>
    Object.fromEntries(LAYER_DEFS.map((l) => [l.key, defaultLayers.includes(l.key)])),
  );
  const [tip, setTip] = useState(null);
  const imgSrc = useBaseUrl('/img/erangel-relief.webp');
  const [imgReady, setImgReady] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgReady(true);
    };
    img.src = imgSrc;
  }, [imgSrc]);

  useEffect(() => {
    if (!imgReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = W * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);

    // 地形底图
    ctx.globalAlpha = 0.95;
    ctx.drawImage(imgRef.current, 0, 0, W, W);
    ctx.globalAlpha = 1;

    // 8×8 网格
    ctx.strokeStyle = 'rgba(242,169,0,0.20)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i += 1) {
      const p = (i / 8) * W;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, W); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(W, p); ctx.stroke();
    }
    // 网格字母/数字
    ctx.fillStyle = 'rgba(242,169,0,0.55)';
    ctx.font = '11px monospace';
    for (let i = 0; i < 8; i += 1) {
      ctx.fillText(String.fromCharCode(65 + i), (i / 8) * W + 4, 14);
      ctx.fillText(String.fromCharCode(65 + i), 4, (i / 8) * W + 16);
    }

    // 落点热度
    if (layers.heat) {
      const heat = matches.landingHeat;
      const n = heat.length;
      const cell = W / n;
      for (let y = 0; y < n; y += 1) {
        for (let x = 0; x < n; x += 1) {
          const v = heat[y][x];
          if (v <= 0.02) continue;
          const a = Math.min(0.55, v * 0.55);
          ctx.fillStyle = `rgba(242,169,0,${a})`;
          ctx.fillRect(x * cell, y * cell, cell + 0.3, cell + 0.3);
        }
      }
    }

    const dot = (x, y, r, color, alpha = 0.75) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * W, y * W, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    if (layers.loot) mapData.layers.loot.forEach(([x, y]) => dot(x, y, 1.5, '#6fd1bd', 0.65));
    if (layers.vehicles) {
      mapData.layers.vehicles.forEach(([x, y], i) => {
        if (i % 2 !== 0) return;
        ctx.fillStyle = 'rgba(242,201,107,0.85)';
        ctx.fillRect(x * W - 2, y * W - 2, 4, 4);
      });
    }
    if (layers.supplies) {
      mapData.layers.supplies.forEach(([x, y]) => {
        ctx.strokeStyle = '#d93a2b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x * W, y * W, 4, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    if (layers.bridges) {
      ctx.strokeStyle = '#6aa9ff';
      ctx.lineWidth = 2;
      mapData.layers.bridges.forEach(([x, y]) => {
        ctx.beginPath();
        ctx.moveTo(x * W - 6, y * W);
        ctx.lineTo(x * W + 6, y * W);
        ctx.stroke();
      });
    }
    if (layers.kills) {
      matches.killSample.forEach(([x, y], i) => {
        if (i % 2 !== 0) return;
        dot(x, y, 1.7, '#e0604c', 0.55);
      });
    }

    if (layers.pois) {
      mapData.pois.forEach((p) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.nx * W, p.ny * W, Math.max(3, (p.r / 8160) * W), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff8e8';
        ctx.font = '11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(p.name, p.nx * W + 7, p.ny * W - 6);
      });
    }
  }, [imgReady, layers]);

  const onMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    if (layers.pois) {
      let best = null;
      for (const p of mapData.pois) {
        const d = Math.hypot((p.nx - nx) * 1000, (p.ny - ny) * 1000);
        if (d < 14 && (!best || d < best.d)) best = {p, d};
      }
      if (best) {
        setTip({
          left: e.clientX - rect.left,
          top: e.clientY - rect.top,
          lines: [
            `${best.p.name} · 网格 ${best.p.grid}`,
            `坐标 (${best.p.x.toFixed(0)}, ${best.p.y.toFixed(0)}) m · 半径 ${best.p.r.toFixed(0)} m`,
          ],
        });
        return;
      }
    }
    if (layers.heat) {
      const n = matches.landingHeat.length;
      const ix = Math.min(n - 1, Math.floor(nx * n));
      const iy = Math.min(n - 1, Math.floor(ny * n));
      const v = matches.landingHeat[iy][ix];
      if (v > 0.02) {
        setTip({
          left: e.clientX - rect.left,
          top: e.clientY - rect.top,
          lines: [`落点热度 ${(v * 100).toFixed(0)}%`, `网格 (${ix}, ${iy}) · 相对最热格点`],
        });
        return;
      }
    }
    setTip(null);
  };

  const toggle = (key) => setLayers((s) => ({...s, [key]: !s[key]}));

  return (
    <div className="em-lab">
      <div className="em-lab__head">
        <span className="em-lab__title">海岛交互地图</span>
        <span className="em-lab__hint">
          数据：pubg.gs 游戏文件逐点坐标 + LWC 真实对局落点/击杀点
        </span>
      </div>
      <div className="em-lab__body">
        <div className="em-controls">
          <div className="em-legend">
            {LAYER_DEFS.map((l) => (
              <button
                key={l.key}
                type="button"
                className={`em-btn ${layers[l.key] ? '' : 'em-btn--ghost'}`}
                style={{padding: '0.28rem 0.55rem', fontSize: '0.78rem'}}
                onClick={() => toggle(l.key)}
              >
                <i style={{background: l.color, width: '0.5rem', height: '0.5rem', borderRadius: '50%', display: 'inline-block'}} />
                {l.label}
              </button>
            ))}
          </div>
          <span className="em-note">
            {mapData.counts.loot.toLocaleString()} 个物资点（抽样 {mapData.layers.loot.length}）·
            {mapData.counts.vehicles} 个载具点 · {mapData.counts.pois26} 个命名地点
          </span>
        </div>
        <div className="em-map-wrap" ref={wrapRef}>
          <canvas
            ref={canvasRef}
            style={{aspectRatio: '1 / 1'}}
            onMouseMove={onMove}
            onMouseLeave={() => setTip(null)}
          />
          {tip ? (
            <div className="em-map-tooltip" style={{left: tip.left, top: tip.top}}>
              {tip.lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          ) : null}
          <span className="em-map-badge">悬停查看 · 点击图例开关图层</span>
        </div>
      </div>
      <div className="em-lab__foot">
        底图由 8192² 高程图（16bit）与 PUBGIS 陆地掩膜生成：先按 8×8 降采样，再把高程换算为米
        （$e=(r-32767.5)\times512/65535$），最后用 315° 光照做山体阴影。坐标约定：x 向东、y 向南
        （与地图图片像素一致），原点在西北角。
      </div>
    </div>
  );
}
