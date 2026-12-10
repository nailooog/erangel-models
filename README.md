# 绝地建模 · Erangel Models

![封面](static/img/social-card.png)

> 用 PUBG 真实数据讲数学建模的开源电子书。Docusaurus 3 站点，包含可交互的蓝圈时间轴、真实对局缩圈动画、海岛交互地图、TTK 计算器、弹道实验台与下一圈模拟器。

中文书名：**《绝地建模：PUBG 数据的数学方法》**

> 默认白天主题，右上角可切换黑夜主题；两套主题使用同一套设计 token。
English: *Erangel Models — Mathematical Modeling with PUBG Data*

## 本地运行

要求 Node.js 20+。

```bash
npm install
npm start          # 开发服务器 http://localhost:3000/erangel-models/
npm run build      # 生产构建，输出到 build/
npm run serve      # 本地预览生产构建
```

## 目录结构

```text
erangel-models/
├── docs/                        # 教程正文（MDX）
│   ├── intro.md                 # 序章
│   ├── data/                    # 数据仓库、坐标与尺度
│   ├── mechanics/               # 伤害、弹道、载具与物资
│   ├── map/                     # 海岛地形、刷新点
│   ├── bluezone/                # 蓝圈规则、进圈判定
│   ├── matches/                 # 对局数据、样本偏差
│   └── modeling/                # 圈型预测、习题
├── src/
│   ├── components/              # 交互组件（React + SVG/Canvas）
│   ├── data/                    # 由原始数据生成的轻量 JSON（约 250 KB）
│   ├── css/                     # 主题样式与自托管字体（含 OFL 许可）
│   ├── pages/                   # 首页
│   └── theme/                   # MDX 全局组件、KaTeX 样式
├── scripts/extract-data.py      # 从 ../data 提取交互数据（可复现）
├── static/img/                  # 地形底图、logo、favicon、社交卡片
└── .github/workflows/deploy.yml # GitHub Pages 自动部署
```

## 数据

本书的交互数据由配套数据仓库（`../data`）生成：

```bash
python3 scripts/extract-data.py --data-root ../data
```

脚本会重新生成 `src/data/*.json` 与 `static/img/erangel-relief.webp`。数据来源、字段与统计口径见书中的「数据仓库与数据字典」章节。

> 原始数据不随本站点仓库分发；仓库只包含少量派生统计量与图表数据，便于站点独立构建。

## 部署到 GitHub Pages

1. 在 GitHub 新建仓库（例如 `erangel-models`）；
2. 仓库已按 `nailooog/erangel-models` 配置；若使用其他仓库名，修改 `docusaurus.config.js` 的 `baseUrl`、`projectName` 与 GitHub 链接；
3. 推送 `main` 分支后，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；
4. 工作流会自动构建并发布；也可本地 `npm run build` 后用 `npm run deploy`（需要 gh-pages 权限）。

## 写作与贡献

开发与内容规范见 [CONTRIBUTING.md](CONTRIBUTING.md)：页面禁止出现开发过程/工具链/维护信息，默认白天主题并支持黑夜主题，提交前必须通过 `npm run check:content`。

- 新增章节：在 `docs/` 对应目录新增 `.md`/`.mdx`，并在 `sidebars.js` 注册；
- 新增交互组件：放在 `src/components/`，在 `src/theme/MDXComponents.js` 注册后即可在 MDX 中直接使用；
- 所有数字请标注来源文件与统计口径，避免“大概/据说”；
- 引用外部数据请遵守原始许可。

## 许可

- 文字与原创图表：**CC BY-NC-SA 4.0**；
- 站点代码与交互组件：**MIT**；
- 字体：SIL Open Font License 1.1（Smiley Sans、Noto Sans SC、Barlow Condensed、Black Ops One、Teko、JetBrains Mono），详见 `THIRD_PARTY_NOTICES.md`；
- 引用的 PUBG 游戏数据、Kaggle 数据集与第三方资源：版权归原权利人，转载前核对原始许可。
