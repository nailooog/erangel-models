// @ts-check

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  tutorialSidebar: [
    {type: 'doc', id: 'intro', label: '序章 · 这本书讲什么'},
    {
      type: 'category',
      label: '一 · 数据与坐标',
      collapsed: false,
      items: ['data/repository', 'data/coordinates'],
    },
    {
      type: 'category',
      label: '二 · 游戏机制',
      collapsed: false,
      items: ['mechanics/damage', 'mechanics/ballistics', 'mechanics/vehicles-loot'],
    },
    {
      type: 'category',
      label: '三 · 海岛地图',
      collapsed: false,
      items: ['map/erangel', 'map/spawns'],
    },
    {
      type: 'category',
      label: '四 · 蓝圈与缩圈',
      collapsed: false,
      items: ['bluezone/rules', 'bluezone/crossing'],
    },
    {
      type: 'category',
      label: '五 · 对局数据',
      collapsed: false,
      items: ['matches/sampling', 'matches/quality'],
    },
    {
      type: 'category',
      label: '六 · 建模起步',
      collapsed: false,
      items: ['modeling/circle', 'modeling/exercises'],
    },
  ],
};

export default sidebars;
