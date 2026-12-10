---
title: 对局数据与采样
sidebar_label: 对局数据与采样
description: 公开 telemetry 与电竞 matchlog 的结构、采样方式、AI 过滤，以及落点/轨迹/击杀的基本统计。
---

# 对局数据与采样

机制告诉我们“规则”，对局数据告诉我们“人怎么打”。本书主要用两类真实对局数据：

| 数据 | 场次 | 玩家规模 | 采样 | 用途 |
|---|---:|---|---:|---|
| 公开 telemetry | 163（海岛 65） | 100 人局（含 AI） | 位置约 10 s | 人类行为、伤害、拾取、圈事件 |
| LWC 电竞 matchlog | 8,116（海岛 3,382） | 16 队 / 64 人 | 位置约 10 s | 轨迹、圈型、击杀、交战、落点 |

## 1. 公开 telemetry 的结构

每个 `.json.gz` 是一场比赛的事件流，每个事件形如：

```json
{
  "_T": "LogPlayerPosition",
  "_D": "2026-...",
  "character": {
    "name": "player123",
    "accountId": "account.xxx",
    "type": "user",
    "location": {"x": 412345.6, "y": 233210.1, "z": 1876.4}
  },
  "elapsedTime": 312.5
}
```

海岛 65 场的统计：

| 事件 | 数量 | 真人 | AI |
|---|---:|---:|---:|
| `LogPlayerPosition` | 491,548 | 222,301 | 269,247 |
| `LogPlayerTakeDamage` | 399,957 | — | — |
| `LogPlayerAttack` | 188,481 | — | — |
| `LogItemPickup` | 129,333 | — | — |
| `LogHeal` | 248,362 | — | — |
| `LogItemEquip` | 96,245 | — | — |
| `LogItemUse` | 46,907 | — | — |
| `LogPlayerKillV2` | 6,167 | 4,172 | 1,489 |
| `LogParachuteLanding` | 10,443 | 3,108 | — |

:::note 关于真人/AI 分列
表中只有 `LogPlayerPosition`、`LogPlayerKillV2`、`LogParachuteLanding` 能稳定区分真人/AI（其余事件的 actor 字段口径不一致，暂不拆分）；位置事件里 AI 占 55%，这是必须过滤的原因。
:::

:::warning 先过滤 AI
“真人/AI”列不是装饰：位置事件里 55% 是 AI。AI 的移动是脚本生成的，混进轨迹分析会严重扭曲速度、路径与落点分布。

```python
def is_human(character):
    return character.get("type") != "user_ai" and not character.get("accountId", "").startswith("ai.")
```
:::

## 2. LWC 电竞数据的结构

每场 `matchlog` 是一份 JSON：

```json
{
  "matchId": "...",
  "map": "Baltic_Main",
  "duration": 1658,
  "tracks": [{"name": "...", "team": "...", "points": [[t, x, y, inVehicle, knocked], ...]}],
  "circles": [{"t": 10, "x": 0.5, "y": 0.5, "r": 0.713, "alive": 64, "aliveTeams": 16}],
  "kills": [{"t": 700, "killer": "...", "victim": "...", "x": 0.46, "y": 0.16, "weapon": "HK416"}],
  "engagements": [{"t": 660, "end": 665, "a": "...", "v": "...", "ax": 0.4, "ay": 0.3, "dmg": 72}],
  "landings": [{"name": "SMS_DD", "t": 58, "x": 0.214, "y": 0.744}]
}
```

关键字段：

- `tracks[].points`：时间为秒，坐标归一化到 0–1；`inVehicle`、`knocked` 是布尔标记；
- `circles`：每 10 秒一个快照，`r` 为归一化半径，`alive/aliveTeams` 是存活统计；
- `kills/engagements`：位置、武器、伤害；`book` 里统计的“交战”指 engagements；
- `landings`：落点（含名字），可以用来画落点热力图。

海岛 3,382 场的总量：

| 指标 | 数量 |
|---|---:|
| 玩家轨迹 | 210,182 |
| 位置采样点 | 30,412,605 |
| 击杀 | 217,315 |
| 交战 | 849,016 |
| 落点 | 229,349 |
| 圈快照 | 571,131 |
| 空投包 | 15,085 |

<ErangelMap defaultLayers={['heat', 'pois']} />

## 3. 读数据的代码

```python
import gzip, json, glob

# 公开 telemetry（163 场，海岛 65 场）
for path in glob.glob("data/.../data/raw/*.json.gz"):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        events = json.load(f)
    positions = [e for e in events if e["_T"] == "LogPlayerPosition"]
    human = [e for e in positions if e["character"].get("type") != "user_ai"]
    print(path, len(positions), len(human))
```

```python
# LWC matchlog（8,116 场，海岛 3,382 场）
for path in glob.glob("data/.../matchlogs/**/*.json", recursive=True):
    match = json.load(open(path))
    if match.get("map") != "Baltic_Main":
        continue
    for p in match["landings"]:
        x, y = p["x"], p["y"]
        # 归一化坐标 → 米
        X, Y = x * 8160, y * 8160
```

## 4. 采样带来的限制

- **约 10 秒间隔**：两次采样之间的移动只能猜；速度估计在静止/载具切换时会跳变；
- **事件时间不齐**：不同事件的时间精度不同（位置约 10 s，击杀是精确秒）；
- **缺失字段**：电竞 matchlog 没有血量、弹药、物资、护甲等状态；公开 telemetry 有部分，但只有 65 场海岛；
- **不同版本**：LWC 与公开 telemetry 的版本不同，跨源比较要先对齐机制。

:::tip 分析单位的定义
同一份数据，按“玩家-场次”“队伍-阶段”“场次”“地区”四种单位统计，会得到不同的样本量和结论。写报告时先写清楚单位，否则后面所有置信区间都是错的。
:::
