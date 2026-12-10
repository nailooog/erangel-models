import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import site from '@site/src/data/site.json';
import matches from '@site/src/data/matches.json';
import mapData from '@site/src/data/map.json';

const CHAPTERS = [
  {
    index: '01',
    title: '数据与坐标',
    desc: '数据仓库有什么、字段怎么读；把 cm、归一化坐标、高程图像素统一成米。',
    to: '/docs/data/repository',
  },
  {
    index: '02',
    title: '游戏机制',
    desc: '伤害、护甲、命中区、TTK、弹道与提前量；把游戏数值变成可计算的模型。',
    to: '/docs/mechanics/damage',
  },
  {
    index: '03',
    title: '海岛地图',
    desc: '8,160 m 海岛、8192² 高程、陆地掩膜、26 个命名地点与 2 万个刷新点。',
    to: '/docs/map/erangel',
  },
  {
    index: '04',
    title: '蓝圈与缩圈',
    desc: '规则表时间轴、半径递推、圈心随机位移；进圈可行性判定与下一圈预测。',
    to: '/docs/bluezone/rules',
  },
  {
    index: '05',
    title: '对局数据',
    desc: '公开 telemetry 与电竞 matchlog：采样、落点、轨迹、击杀，以及样本偏差。',
    to: '/docs/matches/sampling',
  },
  {
    index: '06',
    title: '建模起步',
    desc: '从缩圈到随机过程、从生存时间到生存分析；习题与可复现的数据任务。',
    to: '/docs/modeling/circle',
  },
];

const FEATURES = [
  {
    icon: 'DATA',
    title: '数字都来自真实文件',
    desc: '每个数字都标注来源文件与字段，不用“据说”“大约”糊弄；你可以自己复现。',
  },
  {
    icon: 'LAB',
    title: '图表可以动手',
    desc: '蓝圈时间轴、缩圈动画、交互地图、TTK 计算器、弹道实验台、下一圈模拟器——不是截图。',
  },
  {
    icon: 'MATH',
    title: '先讲清楚再建模',
    desc: '每个模型都从机制出发：先写清楚假设与变量，再推公式，最后说清它什么时候会失效。',
  },
];

const LABS = [
  ['蓝圈时间轴', '按阶段播放 8×8 / Erangel IBR 规则，查看等待、预警、收缩与 DPS。'],
  ['真实对局缩圈动画', '1,658 秒的 LWC 海岛对局，逐帧看圈心位移与存活人数变化。'],
  ['海岛交互地图', '落点热度、2 万物资点、830 载具点、击杀点与 26 个 POI 随意开关。'],
  ['TTK 计算器', '改武器/护甲/命中区/距离，实时算每发伤害、发数与理论 TTK。'],
  ['弹道实验台', '飞行时间、下坠、移动目标提前量：两条弹道曲线直接对比。'],
  ['下一圈模拟器', '从 1,400 场真实对局的位移分布抽样，把“圈心随机”这件事看见。'],
];

export default function Home() {
  return (
    <Layout
      title="绝地建模 · PUBG 数据的数学方法"
      description={site.tagline}
    >
      <main className="em-home">
        <header className="em-hero">
          <div className="em-hero__copy">
            <div className="em-kicker">ERANGEL MODELS · 开源电子书</div>
            <h1 className="em-hero__title">绝地建模</h1>
            <div className="em-hero__title-en">PUBG DATA → MATHEMATICAL MODELS</div>
            <p className="em-hero__desc">
              一本用 PUBG 真实数据写成的数学建模教程。我们不满足于“大致如此”：每个机制给出文件中的
              原始数值，每个模型写清假设、公式与失效边界，每张关键图表都能在浏览器里动手改参数。
            </p>
            <div className="em-hero__actions">
              <Link className="em-btn em-btn--solid" to="/docs/intro">
                开始阅读 →
              </Link>
              <Link className="em-btn em-btn--ghost" to="/docs/bluezone/rules">
                先看缩圈实验
              </Link>
            </div>
          </div>
          <div className="em-hero__radar" aria-hidden="true">
            <div className="em-hero__sweep" />
            <div className="em-hero__cross" style={{'--em-cross-h': '180px'}} />
            <span className="em-hero__dot" style={{left: '62%', top: '38%'}} />
            <span className="em-hero__dot em-hero__dot--red" style={{left: '36%', top: '58%'}} />
            <span className="em-hero__dot" style={{left: '46%', top: '70%', animationDelay: '1.1s'}} />
            <span className="em-hero__label">ERANGEL · 8160 M</span>
          </div>
        </header>

        <section className="em-home-section">
          <div className="em-home-section__head">
            <h2 className="em-home-section__title">数据体量</h2>
            <p className="em-home-section__desc">
              数字来自本地数据仓库的实测统计；全部是真实对局原始记录与游戏文件抽取，而不是聚合后的“二手指标”。
            </p>
          </div>
          <div className="em-stats">
            <div className="em-stat">
              <div className="em-stat__value">{matches.stats.erangel.toLocaleString()}</div>
              <div className="em-stat__label">场海岛电竞对局</div>
              <div className="em-stat__note">matchlog：轨迹、圈、击杀、交战、落点</div>
            </div>
            <div className="em-stat">
              <div className="em-stat__value">{(matches.stats.points / 1e6).toFixed(1)}<span className="em-stat__unit">M</span></div>
              <div className="em-stat__label">玩家位置采样点</div>
              <div className="em-stat__note">10 秒一个点，共 {(matches.stats.tracks / 1000).toFixed(0)}k 条轨迹</div>
            </div>
            <div className="em-stat">
              <div className="em-stat__value">{site.telemetry.erangel}</div>
              <div className="em-stat__label">场公开 telemetry</div>
              <div className="em-stat__note">
                位置事件 {site.telemetry.positions.toLocaleString()} 条（真人 {site.telemetry.humanPositions.toLocaleString()}）
              </div>
            </div>
            <div className="em-stat">
              <div className="em-stat__value">{mapData.counts.loot.toLocaleString()}</div>
              <div className="em-stat__label">个海岛物资刷新点</div>
              <div className="em-stat__note">另有 {mapData.counts.vehicles} 载具点 / {mapData.counts.pois26} POI</div>
            </div>
          </div>
        </section>

        <section className="em-home-section">
          <div className="em-home-section__head">
            <h2 className="em-home-section__title">这本书怎么做</h2>
            <p className="em-home-section__desc">三条原则，决定了它和“资料汇编”不一样。</p>
          </div>
          <div className="em-cards">
            {FEATURES.map((f) => (
              <div className="em-feature" key={f.title}>
                <div className="em-feature__icon">{f.icon}</div>
                <div>
                  <div className="em-feature__title">{f.title}</div>
                  <div className="em-feature__desc">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="em-home-section">
          <div className="em-home-section__head">
            <h2 className="em-home-section__title">章节地图</h2>
            <p className="em-home-section__desc">
              基础章节先打通“数据 → 机制 → 地图 → 缩圈 → 对局”这条链，建模章节再从链上长出来。
            </p>
          </div>
          <div className="em-cards">
            {CHAPTERS.map((c) => (
              <Link className="em-card" to={c.to} key={c.index}>
                <div className="em-card__index">PART {c.index}</div>
                <div className="em-card__title">{c.title}</div>
                <p className="em-card__desc">{c.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="em-home-section">
          <div className="em-home-section__head">
            <h2 className="em-home-section__title">六个可以动手的实验</h2>
            <p className="em-home-section__desc">
              图片不是“配图”，而是本章模型的可操作界面：改一个参数，看结论怎么变。
            </p>
          </div>
          <div className="em-cards">
            {LABS.map(([title, desc]) => (
              <div className="em-card" key={title} style={{cursor: 'default'}}>
                <div className="em-card__title" style={{marginTop: 0}}>{title}</div>
                <p className="em-card__desc">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="em-footer-cta">
          <div className="em-kicker">READ THE DATA, BUILD THE MODEL</div>
          <h2>从第一场对局的第一个坐标开始</h2>
          <div className="em-hero__actions" style={{justifyContent: 'center'}}>
            <Link className="em-btn em-btn--solid" to="/docs/intro">
              进入序章
            </Link>
            <Link className="em-btn em-btn--ghost" to="/docs/mechanics/damage">
              直接看伤害模型
            </Link>
          </div>
          <p className="em-note" style={{marginTop: '1.2rem'}}>
            {site.titleEn} · v{site.version} · 数据快照 {site.dataVersion}
          </p>
        </div>
      </main>
    </Layout>
  );
}
