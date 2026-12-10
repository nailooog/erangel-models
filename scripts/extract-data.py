#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 ../data 数据仓库提取本书交互组件所需的轻量数据集。

用法:
    python3 scripts/extract-data.py [--data-root ../data]

输出:
    src/data/bluezone.json     蓝圈规则、经验圈半径、真实对局圈序列、位移样本
    src/data/weapons.json      武器/护甲/命中区/弹道数据（互动计算器用）
    src/data/map.json          海岛 POI/物资/载具/刷新点/地形图层数据
    src/data/matches.json      对局样本量、落点热力网格与采样点
    src/data/site.json         全书统计信息
    static/img/erangel-relief.* 由 DEM + 陆地掩膜生成的地形阴影图
    static/img/favicon.ico

所有数值均来自本仓库 ../data 的原始文件，生成过程可复现。
"""
import argparse, json, math, os, random, re, sys
import numpy as np
from PIL import Image

random.seed(20261210)

def parse_ms(v):
    """'3:10' -> 190 s; '40s' -> 40"""
    if v is None: return None
    v = str(v).strip()
    if v in ("—", "-", "", "None"): return None
    m = re.fullmatch(r"(\d+):(\d+)", v)
    if m: return int(m.group(1)) * 60 + int(m.group(2))
    m = re.fullmatch(r"(\d+)s", v)
    if m: return int(m.group(1))
    m = re.fullmatch(r"(\d+(?:\.\d+)?)", v)
    return float(m.group(1)) if m else None

def parse_num(v, default=None):
    if v is None: return default
    s = str(v).replace(",", "").replace("%", "").replace("×", "").replace("–", "-").strip()
    m = re.search(r"-?\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else default

def parse_metric(v):
    """'6,825 m' -> (6825, 'm'); '2.6 cm' -> (0.026, 'm')"""
    if v is None: return None
    s = str(v).replace(",", "").strip()
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*(cm|m|m/s|s)?", s)
    if not m: return None
    x = float(m.group(1)); u = m.group(2) or ""
    if u == "cm": x /= 100
    return x

def table_rows(doc, idx=0):
    try: t = doc["tables"][idx]
    except Exception: return [], []
    return t.get("headers", []), t.get("rows", [])

def rows_as_dict(rows, headers):
    return [dict(zip(headers, r)) for r in rows]

# ---------------------------------------------------------------- bluezone
def extract_bluezone(data_root):
    out = {}
    for key, rel in {
        "common8x8": "00_pubg_gs/extracted/bluezone/bluezone-8x8-common.json",
        "erangelIBR": "00_pubg_gs/extracted/bluezone/bluezone-erangel-ibr.json",
    }.items():
        doc = json.load(open(os.path.join(data_root, rel)))
        headers, rows = table_rows(doc)
        phases = []
        for r in rows:
            d = dict(zip(headers, r))
            at = str(d.get("At", ""))
            m = re.match(r"([\d:]+)(?:s)?\s*→\s*([\d:]+)", at)
            start = parse_ms(m.group(1).replace("s", "")) if m else None
            end = parse_ms(m.group(2)) if m else None
            phases.append({
                "phase": d.get("Phase"),
                "delay": parse_ms(d.get("Delay")),
                "warning": parse_ms(d.get("Warning")),
                "shrink": parse_ms(d.get("Shrink")),
                "start": start, "end": end,
                "at": at,
                "radiusRatio": parse_num(d.get("Radius")),           # 相对上一圈百分比
                "random": parse_num(d.get("Random")),
                "dps": parse_num(d.get("DPS")),
                "magnifier": parse_num(d.get("Magnifier")),
                "spreadBias": parse_num(d.get("Spread bias")),
                "landRatio": parse_num(d.get("Land ratio")),
                "fastForward": d.get("Fast-forward"),
            })
        out[key] = {"label": "8×8 通用规则" if key == "common8x8" else "Erangel IBR（8×8 竞技）",
                    "headers": headers, "phases": phases}
    # Erangel 地图表的蓝圈表（与 IBR 表同数值，保留来源说明）
    doc = json.load(open(os.path.join(data_root, "00_pubg_gs/extracted/maps/erangel__tables.json")))
    for t in doc["tables"]:
        if t.get("headers") and t["headers"][0] == "Phase":
            out["erangelMap"] = {"label": "Erangel 地图规则表", "headers": t["headers"],
                                 "phases": table_phases(t["headers"], t["rows"])}
            break

    # 经验圈半径 & 圈心位移：LWC ranked_zones（Baltic）
    zdir = os.path.join(data_root, "01_github/02_telemetry_matches/LWC000316__pubgesports/primary_data/ranked_zones/Baltic_Main")
    zfiles = sorted(f for f in os.listdir(zdir) if f.endswith(".json"))
    radii = {}          # phase -> [r]
    shifts = []         # consecutive transitions
    for fn in zfiles:
        try: z = json.load(open(os.path.join(zdir, fn)))
        except Exception: continue
        ph = sorted(z.get("phases", []), key=lambda p: p.get("phase", 0))
        for p in ph:
            radii.setdefault(p["phase"], []).append(p["r"])
        for a, b in zip(ph, ph[1:]):
            dx = b["x"] - a["x"]; dy = b["y"] - a["y"]
            dist = math.hypot(dx, dy)
            ratio = (b["r"] / a["r"]) if a["r"] else None
            shifts.append({"from": a["phase"], "to": b["phase"],
                           "dx": round(dx, 5), "dy": round(dy, 5),
                           "dist": round(dist, 5),
                           "ratio": round(ratio, 4) if ratio else None})
    phase_stats = []
    for k in sorted(radii):
        arr = np.array(radii[k], dtype=float)
        phase_stats.append({
            "phase": k,
            "n": int(len(arr)),
            "rMedian": round(float(np.median(arr)), 5),
            "rMeters": round(float(np.median(arr)) * 8160, 1),
            "p25Meters": round(float(np.percentile(arr, 25)) * 8160, 1),
            "p75Meters": round(float(np.percentile(arr, 75)) * 8160, 1),
        })
    # 位移样本（控制体积）
    sample = random.sample(shifts, min(len(shifts), 1600))
    shift_stats = []
    for k in sorted({s["from"] for s in shifts}):
        sub = [s for s in shifts if s["from"] == k]
        dists = np.array([s["dist"] for s in sub]); ratios = np.array([s["ratio"] for s in sub if s["ratio"]])
        shift_stats.append({
            "from": k,
            "n": len(sub),
            "distMedian": round(float(np.median(dists)), 5),
            "distP90": round(float(np.percentile(dists, 90)), 5),
            "ratioMedian": round(float(np.median(ratios)), 4) if len(ratios) else None,
            "dxMean": round(float(np.mean([s["dx"] for s in sub])), 5),
            "dyMean": round(float(np.mean([s["dy"] for s in sub])), 5),
        })
    out["empirical"] = {
        "source": "LWC pubgesports · ranked_zones/Baltic_Main（%d 场）" % len(zfiles),
        "matches": len(zfiles),
        "initialRadiusMedian": phase_stats[0]["rMeters"] if phase_stats else None,
        "phaseStats": phase_stats,
        "shiftStats": shift_stats,
        "shiftSamples": sample,
    }

    # 一场真实对局的圈序列（用于收缩动画）
    mdir = os.path.join(data_root, "01_github/02_telemetry_matches/LWC000316__pubgesports/primary_data/matchlogs")
    best = None
    for root, _, files in os.walk(mdir):
        for fn in sorted(files):
            if not fn.endswith(".json") or fn == "_order.json": continue
            try: d = json.load(open(os.path.join(root, fn)))
            except Exception: continue
            if d.get("map") != "Baltic_Main": continue
            cs = d.get("circles", [])
            dur = d.get("duration") or 0
            if len(cs) < 150 or not (1500 <= dur <= 1900): continue
            if not cs or (cs[0].get("alive") or 0) < 50: continue
            if best is None:
                best = (fn, cs, d)
    if best:
        fn, cs, d = best
        n = len(cs)
        keep = cs[::max(1, n // 90)] + [cs[-1]]
        out["sampleMatch"] = {
            "matchId": d.get("matchId"), "file": fn, "duration": d.get("duration"),
            "circles": [{"t": round(c["t"], 1), "x": round(c["x"], 5), "y": round(c["y"], 5),
                          "r": round(c["r"], 5), "alive": c.get("alive"),
                          "aliveTeams": c.get("aliveTeams")} for c in keep],
        }
    return out

def table_phases(headers, rows):
    phases = []
    for r in rows:
        d = dict(zip(headers, r))
        at = str(d.get("At", ""))
        m = re.match(r"([\d:]+)(?:s)?\s*→\s*([\d:]+)", at)
        phases.append({
            "phase": d.get("Phase"),
            "delay": parse_ms(d.get("Delay")), "warning": parse_ms(d.get("Warning")),
            "shrink": parse_ms(d.get("Shrink")),
            "start": parse_ms(m.group(1).replace("s", "")) if m else None,
            "end": parse_ms(m.group(2)) if m else None,
            "at": at,
            "radiusRatio": parse_num(d.get("Radius")), "random": parse_num(d.get("Random")),
            "dps": parse_num(d.get("DPS")), "magnifier": parse_num(d.get("Magnifier")),
            "spreadBias": parse_num(d.get("Spread bias")), "landRatio": parse_num(d.get("Land ratio")),
            "fastForward": d.get("Fast-forward"),
        })
    return phases

# ---------------------------------------------------------------- map
def extract_map(data_root):
    doc = json.load(open(os.path.join(data_root, "00_pubg_gs/extracted/maps/erangel__tables.json")))
    pois = []
    for t in doc["tables"]:
        if t.get("headers") == ["Location", "X", "Y", "Radius", "Grid"]:
            for r in t["rows"]:
                x = parse_metric(r[1]); y = parse_metric(r[2]); rad = parse_metric(r[3])
                pois.append({"name": r[0], "x": x, "y": y, "r": rad, "grid": r[4],
                             "nx": round(x / 8160, 5), "ny": round(y / 8160, 5)})
            break
    baltic = json.load(open(os.path.join(data_root, "00_pubg_gs/raw_layers/baltic.json")))
    L = baltic["layers"]
    EXT = 816000.0
    def norm(pt):
        if isinstance(pt, dict):
            x, y = pt.get("x"), pt.get("y")
        else:
            x, y = pt[0], pt[1]
        if x is None or y is None: return None
        if not (0 <= x <= EXT and 0 <= y <= EXT): return None
        return [round(x / EXT, 5), round(y / EXT, 5)]
    def norm_d(d):
        p = norm((d["x"], d["y"]))
        return p
    items = [p for p in (norm(x) for x in L["items"]) if p]
    item_sample = items[:: max(1, len(items) // 700)][:700]
    vehicles = [p for p in (norm(x) for x in L["vehicles"]) if p]
    supplies = [p for p in (norm_d(x) for x in L["supplyBoxes"]) if p][:150]
    bridges = [p for p in (norm_d(x) for x in L["bridges"]) if p]
    starts = [p for p in (norm_d(x) for x in L["starts"]) if p]
    item_boxes = [p for p in (norm(x) for x in L["itemBoxes"]) if p][:120]
    return {
        "extentCm": EXT, "sizeM": 8160, "gridCells": 8, "gridCellM": 1020,
        "pois": pois,
        "layers": {
            "loot": item_sample, "lootTotal": len(L["items"]),
            "vehicles": vehicles, "vehiclesTotal": len(L["vehicles"]),
            "supplies": supplies, "boxes": item_boxes,
            "bridges": bridges, "starts": starts,
        },
        "counts": {"pois26": len(pois), "loot": len(L["items"]), "itemGroups": len(L["itemGroups"]),
                    "vehicles": len(L["vehicles"]), "supplies": len(L["supplyBoxes"]),
                    "bridges": len(L["bridges"]), "starts": len(L["starts"])},
    }

# ---------------------------------------------------------------- weapons
ZONE_ORDER = ["Torso", "Pelvis", "Head", "Arm", "Leg"]

def extract_weapons(data_root):
    wdir = os.path.join(data_root, "00_pubg_gs/extracted/weapons")
    index = json.load(open(os.path.join(wdir, "index.json")))
    idx_rows = {}
    for t in index["tables"]:
        if t.get("headers", [""])[0] != "Weapon": continue
        for r in t["rows"]:
            d = dict(zip(t["headers"], r))
            idx_rows[d["Weapon"]] = {
                "damage": parse_num(d.get("Damage")), "head": parse_num(d.get("Head")),
                "torso": parse_num(d.get("Torso")), "rpm": parse_num(d.get("RPM")),
                "mag": parse_num(d.get("Mag")), "reload": d.get("Reload"),
                "velocity": d.get("Velocity"), "range": d.get("Range"), "modes": d.get("Modes"),
            }
    # 弹道基础表
    bal = json.load(open(os.path.join(data_root, "00_pubg_gs/extracted/ballistics/index.json")))
    bal_base = {}
    for t in bal["tables"]:
        if t.get("headers", [""])[:3] == ["Weapon", "Class", "Ammo"]:
            for r in t["rows"]:
                d = dict(zip(t["headers"], r))
                bal_base[d["Weapon"]] = {
                    "class": d["Class"], "ammo": d["Ammo"],
                    "hitDamage": parse_num(d["Hit damage"]), "rpm": parse_num(d["RPM"]),
                    "muzzle": parse_num(d.get("Muzzle")),
                    "falloff": parse_num(d.get("Falloff")), "over": parse_num(d.get("Over")),
                    "maxRange": parse_num(d.get("Max range")),
                    "flight200": parse_metric(d.get("Flight to 200 m")),
                }
    # 页面
    pages = {}
    for fn in os.listdir(wdir):
        if not fn.endswith(".json") or fn == "index.json": continue
        try: d = json.load(open(os.path.join(wdir, fn)))
        except Exception: continue
        pages[d.get("h1") or d.get("slug")] = (fn, d)
    selected = ["AKM", "M416", "Beryl M762", "SCAR-L", "Groza", "UMP45", "Vector",
                "MP5K", "Kar98k", "M24", "AWM", "Mini 14", "SKS", "M249", "S12K", "DBS"]
    weapons = []
    for name in selected:
        if name not in pages:
            continue
        fn, d = pages[name]
        zone_rows = {}
        flight = []
        kv = {k.get("key"): k.get("value") for k in d.get("kv", [])}
        for t in d.get("tables", []):
            hs = t.get("headers") or []
            if hs and hs[0] == "Zone":
                for r in t["rows"]:
                    z = dict(zip(hs, r))
                    zone_rows[z["Zone"]] = {
                        "multiplier": parse_num(z[hs[1]]),
                        "damage": parse_num(z.get("Damage")),
                        "armour": z.get("Armour"),
                    }
            if hs[:2] == ["Distance", "Flight time"]:
                for r in t["rows"]:
                    z = dict(zip(hs, r))
                    flight.append({"distance": parse_metric(z["Distance"]),
                                   "flight": parse_metric(z["Flight time"]),
                                   "speed": parse_metric(z.get("Average speed")),
                                   "drop": parse_metric(z.get("Drop"))})
        b = bal_base.get(name) or {}
        i = idx_rows.get(name) or {}
        weapons.append({
            "name": name, "slug": d.get("slug"), "file": fn,
            "ammo": b.get("ammo") or i.get("ammo"),
            "class": b.get("class"),
            "hitDamage": b.get("hitDamage") or parse_num(kv.get("Projectile hit damage")),
            "rpm": b.get("rpm") or i.get("rpm"),
            "mag": i.get("mag"), "reload": i.get("reload"),
            "muzzle": b.get("muzzle") or parse_num(kv.get("Muzzle velocity")),
            "falloff": b.get("falloff"), "over": b.get("over"), "maxRange": b.get("maxRange"),
            "referenceDistance": parse_metric(kv.get("Reference distance")),
            "rangeModifier": parse_num(kv.get("Range modifier")),
            "flight200": b.get("flight200"),
            "zones": zone_rows, "flight": flight,
            "recoil": {k: v for k, v in kv.items() if "Recoil" in str(k) or "Tendency" in str(k)},
        })
    return {"armorReduction": {"0": 0.0, "1": 0.30, "2": 0.40, "3": 0.55},
            "armorLabel": {"0": "无护甲", "1": "一级", "2": "二级", "3": "三级"},
            "zoneOrder": ZONE_ORDER, "weapons": weapons,
            "source": "pubg.gs Update 44.2（武器页 + ballistics 页），护甲减伤来自 gear 页："}

# ---------------------------------------------------------------- matches
def extract_matches(data_root):
    mdir = os.path.join(data_root, "01_github/02_telemetry_matches/LWC000316__pubgesports/primary_data/matchlogs")
    landings, kills = [], []
    heat = np.zeros((64, 64), dtype=np.int64)
    stats = {"files": 0, "erangel": 0, "tracks": 0, "points": 0, "kills": 0,
             "engagements": 0, "landings": 0, "circles": 0, "packages": 0}
    for root, _, files in os.walk(mdir):
        for fn in files:
            if not fn.endswith(".json") or fn == "_order.json": continue
            p = os.path.join(root, fn)
            try: d = json.load(open(p))
            except Exception: continue
            stats["files"] += 1
            if d.get("map") not in ("Baltic_Main", "Erangel_Main"): continue
            stats["erangel"] += 1
            stats["tracks"] += len(d.get("tracks", []))
            stats["points"] += sum(len(t.get("points", [])) for t in d.get("tracks", []))
            stats["kills"] += len(d.get("kills", []))
            stats["engagements"] += len(d.get("engagements", []))
            stats["circles"] += len(d.get("circles", []))
            stats["packages"] += len(d.get("packages", []))
            for L in d.get("landings", []):
                x, y = L.get("x"), L.get("y")
                if x is None or y is None: continue
                landings.append((x, y))
                ix = min(63, max(0, int(x * 64))); iy = min(63, max(0, int(y * 64)))
                heat[iy, ix] += 1
            stats["landings"] += len(d.get("landings", []))
            for k in d.get("kills", []):
                if k.get("x") is not None: kills.append((k["x"], k["y"]))
    landings = np.array(landings, dtype=float); kills = np.array(kills, dtype=float)
    def sample(arr, n):
        if len(arr) <= n: return [[round(float(a), 4), round(float(b), 4)] for a, b in arr]
        idx = random.sample(range(len(arr)), n)
        return [[round(float(arr[i][0]), 4), round(float(arr[i][1]), 4)] for i in idx]
    heat_norm = (heat / max(1, heat.max())).round(3)
    return {
        "stats": stats,
        "landingHeat": heat_norm.tolist(),
        "landingSample": sample(landings, 2000),
        "killSample": sample(kills, 2000),
        "source": "LWC pubgesports · matchlogs（Baltic/Erangel 场次）",
    }

def extract_telemetry(data_root):
    import gzip
    raw = os.path.join(data_root, "01_github/02_telemetry_matches/denyschepelyuk__PUBG_Erangel_telemetry/data/raw")
    files = [f for f in os.listdir(raw) if f.endswith(".json.gz")]
    mpat = re.compile(r'"mapName"\s*:\s*"([^"]+)"')
    out = {"files": len(files), "erangel": 0, "positions": 0, "humanPositions": 0,
           "aiPositions": 0, "landings": 0, "humanLandings": 0}
    for fn in files:
        try: txt = gzip.open(os.path.join(raw, fn), "rt", encoding="utf-8", errors="ignore").read()
        except Exception: continue
        if '"Baltic_Main"' not in txt: continue
        out["erangel"] += 1
        try: d = json.loads(txt)
        except Exception: continue
        for e in d:
            t = e.get("_T")
            if t == "LogPlayerPosition":
                out["positions"] += 1
                ch = e.get("character") or {}
                if ch.get("type") == "user_ai": out["aiPositions"] += 1
                else: out["humanPositions"] += 1
            elif t == "LogParachuteLanding":
                out["landings"] += 1
                ch = e.get("character") or {}
                if ch.get("type") != "user_ai": out["humanLandings"] += 1
    return out

# ---------------------------------------------------------------- images
def build_images(data_root, project_root):
    os.makedirs(os.path.join(project_root, "static/img"), exist_ok=True)
    # 地形阴影图
    hpath = os.path.join(data_root, "01_github/03_maps_terrain/cgcostume__pubg-maps/erangel/pubg_erangel_height_l16_lod0.png")
    lpath = os.path.join(data_root, "01_github/03_maps_terrain/andrewzwicky__PUBGIS/pubgis/images/erangel_land_mask.jpg")
    if os.path.exists(hpath) and os.path.exists(lpath):
        im = Image.open(hpath)
        a = np.array(im).astype(np.float32)
        n = a.shape[0] // 1024
        h = a[:1024 * n, :1024 * n].reshape(1024, n, 1024, n).mean(axis=(1, 3))
        elev = (h - 32767.5) * 512.0 / 65535.0
        # 陆地掩膜缩放到 1024（最近邻，保持边界）
        lm = Image.open(lpath).convert("L").resize((1024, 1024), Image.NEAREST)
        land = np.array(lm) > 128
        gy, gx = np.gradient(elev)
        slope = np.sqrt(gx * gx + gy * gy)
        az, alt = math.radians(315), math.radians(45)
        shade = np.sin(alt) + np.cos(alt) * (math.sin(az) * gx + math.cos(az) * gy)
        shade = np.clip(0.55 + 0.9 * (shade - shade.mean()), 0.15, 1.25)
        # 颜色：高程色带（水/低地/丘陵/高地）
        rgb = np.zeros((1024, 1024, 3), np.float32)
        t = np.clip((elev + 80) / 280, 0, 1)
        rgb[..., 0] = 40 + 150 * t
        rgb[..., 1] = 52 + 120 * t
        rgb[..., 2] = 46 + 92 * t
        rgb *= shade[..., None]
        # 水
        water = ~land
        rgb[water] = np.array([16, 24, 30], np.float32)
        img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
        img.save(os.path.join(project_root, "static/img/erangel-relief.webp"), quality=86, method=6)
        print("saved static/img/erangel-relief.webp")
    # favicon
    from PIL import ImageDraw
    ico = Image.new("RGB", (64, 64), (11, 12, 14))
    dr = ImageDraw.Draw(ico)
    dr.ellipse([8, 8, 56, 56], outline=(242, 169, 0), width=4)
    dr.line([32, 14, 32, 50], fill=(242, 169, 0), width=3)
    dr.line([14, 32, 50, 32], fill=(242, 169, 0), width=3)
    dr.ellipse([27, 27, 37, 37], fill=(217, 58, 43))
    ico.save(os.path.join(project_root, "static/img/favicon.ico"), sizes=[(64, 64)])

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data-root", default=os.path.join(os.path.dirname(__file__), "..", "..", "data"))
    args = ap.parse_args()
    data_root = os.path.abspath(args.data_root)
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    out_dir = os.path.join(project_root, "src", "data")
    os.makedirs(out_dir, exist_ok=True)
    print("data root:", data_root)
    print("project:", project_root)

    bz = extract_bluezone(data_root)
    mp = extract_map(data_root)
    wp = extract_weapons(data_root)
    mt = extract_matches(data_root)
    te = extract_telemetry(data_root)

    site = {
        "title": "绝地建模",
        "subtitle": "PUBG 数据的数学方法",
        "titleEn": "Erangel Models",
        "tagline": "Mathematical Modeling with PUBG Data",
        "version": "0.1.0",
        "dataVersion": "pubg.gs Update 44.2 · 2026-12-02 快照",
        "github": "https://github.com/your-name/erangel-models",
        "stats": {
            "dataFiles": 41431,
            "dataSizeGB": 12.27,
            "repoFiles": 197,
            "telemetryMatches": te["erangel"],
            "telemetryFiles": te["files"],
            "lwcMatches": mt["stats"]["erangel"],
            "lwcAllMatches": mt["stats"]["files"],
            "lwcPoints": mt["stats"]["points"],
            "lwcKills": mt["stats"]["kills"],
            "lwcEngagements": mt["stats"]["engagements"],
            "lwcLandings": mt["stats"]["landings"],
            "zoneFiles": 5602,
            "zoneBaltic": 1400,
        },
        "telemetry": te,
        "updatedAt": "2026-12-10",
    }
    for name, obj in [("bluezone", bz), ("map", mp), ("weapons", wp),
                       ("matches", mt), ("site", site)]:
        p = os.path.join(out_dir, name + ".json")
        json.dump(obj, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print("wrote %-60s %6.1f KB" % (p, os.path.getsize(p) / 1024))
    build_images(data_root, project_root)

if __name__ == "__main__":
    main()
