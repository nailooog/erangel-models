---
title: 数据仓库与数据字典
sidebar_label: 数据仓库与数据字典
description: 本书使用的数据仓库结构、来源、规模、字段与复现方式。
---

# 数据仓库与数据字典

做建模最怕两件事：**数据来路不明**、**字段含义靠猜**。这一章先把仓库摊开：有哪些文件、每个文件大概多大、关键字段是什么、哪些数字不能直接用。

## 数据从哪里来

| 来源 | 内容 | 规模（本地实测） | 备注 |
|---|---|---|---|
| pubg.gs 游戏文件抽取 | 蓝圈规则、武器、弹道、伤害、配件、护具、消耗品、投掷物、载具、物资、地图逐点坐标 | 466 页 HTML + 466 页结构化 JSON + 378 张表 CSV | Update 44.2 快照；游戏机制数值的主要来源 |
| GitHub 数据仓库 | 原始 telemetry、电竞 matchlog、地形高程、地图掩膜、坐标与点位 | 71 个仓库，约 4.1 GB | 对局数据、地图数据 |
| Kaggle 数据集 | 真实对局中的死亡事件、事件流、死亡日志 | 3 个数据集，约 5.3 GB | 历史横向空间统计 |
| 官方开发者资源 | API 字典、enums、赛季、地图 PNG、Swagger、文档 | 48 张地图 PNG + 157 个 Swagger YAML + 23 页文档 | 官方口径 |
| 官方网页 | 补丁说明、开发者笔记、地图服务报告 | 140 篇文章 | 版本变化与机制解释 |

:::note 数据是“真实对局 + 游戏文件”两部分
游戏文件提供**规则**（伤害、蓝圈、刷新表），对局数据提供**行为样本**（人怎么打）。两者混用时要区分：规则是确定的，行为是带噪声的统计样本。
:::

## 目录结构

```text
data/
├── 00_pubg_gs/                  # 游戏文件抽取：规则、数值、地图逐点数据
├── 01_github/
│   ├── 01_api_items_weapons/    # 官方 API 资源与武器/物品
│   ├── 02_telemetry_matches/    # 原始对局：telemetry / LWC matchlog / 圈型
│   ├── 03_maps_terrain/         # 海岛高程、法线、陆地掩膜、瓦片、点位
│   └── 04_zone_esports/         # 圈型工具与少量真实对局圈记录
├── 02_kaggle/                   # 死亡事件、事件流、死亡日志
├── 03_official_reference/       # 官方字典、enums、赛季、文档
└── 04_web_extra/                # 官方更新文本
```

本书的交互组件只读取**很小的派生数据集**（`src/data/*.json`，合计约 250 KB），由 `scripts/extract-data.py` 从上面的原始文件生成；书站本身不携带大文件。

## 本书最常用的五类数据

### 1. 游戏机制表（规则）

- `00_pubg_gs/extracted/bluezone/`：8×8 通用蓝圈、Erangel IBR 等规则表；
- `00_pubg_gs/extracted/weapons/`：85 把武器的伤害、射速、弹匣、初速、命中区倍率、后坐力参数；
- `00_pubg_gs/extracted/ballistics/`：按护甲等级整理的 TTK 表、弹道表；
- `00_pubg_gs/extracted/gear/`：头盔/防弹衣的减伤与耐久；
- `00_pubg_gs/extracted/loot/`：物资类别权重、价值层级、刷新规则；
- `00_pubg_gs/extracted/vehicles/`：载具生命值、座位、油耗、质量、档位。

### 2. 海岛地图逐点数据

`raw_layers/baltic.json` 是游戏文件里的刷点表：

| 图层 | 数量 | 含义 |
|---|---:|---|
| `pois` | 43 | 游戏内命名区域（厘米坐标 + 半径） |
| `items` | 21,221 | 物资刷新点 |
| `itemGroups` | 4,607 | 物资组（[x, y, 组别]） |
| `vehicles` | 830 | 载具刷新点 |
| `supplyBoxes` | 150 | 补给箱点 |
| `bridges` | 10 | 桥梁点 |
| `starts` | 21 | 航线/出生区域 |
| `zones` | 57 | 刷圈区域（带权重） |

### 3. 公开对局 telemetry

`01_github/02_telemetry_matches/denyschepelyuk__PUBG_Erangel_telemetry/data/raw/*.json.gz`

- 共 **163 场**真实对局，其中海岛（`Baltic_Main`）**65 场**；
- 海岛 65 场共 **491,548 条 `LogPlayerPosition`**：真人 222,301 条、AI 269,247 条；
- 另有伤害、击杀、拾取、治疗、跳伞、圈状态等事件；65 场共约 207 万个事件。

常用事件与字段：

| 事件 | 关键字段 | 用途 |
|---|---|---|
| `LogPlayerPosition` | `character.location.x/y/z`、`elapsedTime`、`character.type` | 轨迹、移动模型（注意 10 秒采样） |
| `LogPlayerKillV2` | `killer/victim`、`weapon`、`distance` | 击杀、武器使用 |
| `LogPlayerTakeDamage` | `attacker/victim`、`damage`、`damageTypeCategory` | 伤害模型校准 |
| `LogItemPickup` | `item`、`character` | 物资获取行为 |
| `LogGameStatePeriodic` | `gameState.circles`、`alivePlayers` | 圈与存活人数 |
| `LogParachuteLanding` | `character.location`、`distance` | 落点 |

### 4. 电竞对局数据（LWC）

`01_github/02_telemetry_matches/LWC000316__pubgesports/primary_data/`

- `matchlogs/`：**8,116 场**电竞对局，其中海岛 **3,382 场**；
- 海岛部分包含 210,182 条玩家轨迹、**30,412,605 个位置采样点**、**217,315 次击杀**、**849,016 次交战**、**229,349 个落点**；
- 每场 16 队 / 64 人，位置采样约每 10 秒一个点；
- `ranked_zones/`：**5,602 个逐场圈型文件**，其中 `Baltic_Main` **1,400 个**（每个文件含 3–8 个阶段的圈心与半径）。

### 5. Kaggle 事件数据

| 数据集 | 规模 | 字段要点 |
|---|---|---|
| `pubg-match-deaths` | 约 6,500 万条死亡记录（2017–2019） | `killer_position_x/y`、`victim_position_x/y`、`map` |
| `pubgevents` | 739 万行位置事件 + 攻击/击杀/圈状态表 | 事件表，含玩家坐标、时间 |
| `dawn522/surv-analysis-pubg` | 约 230 万行海岛单排死亡日志 | 存活时间、伤害、击杀、死因、双方坐标 |

## 复现：从原始数据到书中的小 JSON

```bash
cd erangel-models
python3 scripts/extract-data.py --data-root ../data
```

脚本会重新生成 `src/data/*.json` 与地形底图。它只做读取、计数与抽样，不修改原始数据。若你只关心某一部分，可以直接读脚本里对应的函数（`extract_bluezone`、`extract_weapons`、`extract_map`、`extract_matches`、`extract_telemetry`）。

## 数据来源与许可

- 本项目的数据仓库按来源分别标注许可；`Unknown/Other` 条目建议只用于学术研究；
- Kaggle 数据集遵循各自页面许可，转载前核对；
- pubg.gs 是第三方游戏文件提取站，数据版权归原权利人；
- 本书只引用统计量与少量派生数据用于教学，不重新分发原始大数据集。

:::caution 三个常见误区
1. **“有坐标就能算距离”**：先确认单位（cm / m / 归一化）与方向（y 向南），再谈距离。
2. **“场次多就代表样本大”**：LWC 每场只有 64 人，3,382 场的“玩家样本”并不等于 3,382 × 100。
3. **“旧数据也能代表当前版本”**：2017–2019 的死亡记录与 Update 44.2 的武器/圈参数不可直接混用。
:::
