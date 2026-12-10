// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: '绝地建模 · PUBG 数据的数学方法',
  tagline: 'Erangel Models — Mathematical Modeling with PUBG Data',
  favicon: 'img/favicon.ico',

  future: {v4: true},

  // ⚠️ 公开到 GitHub Pages 后：把 YOUR_GITHUB_USERNAME 改成你的用户名；
  // 若仓库名不叫 erangel-models，同时修改 baseUrl / projectName。
  url: 'https://YOUR_GITHUB_USERNAME.github.io',
  baseUrl: '/erangel-models/',
  organizationName: 'YOUR_GITHUB_USERNAME',
  projectName: 'erangel-models',
  deploymentBranch: 'gh-pages',
  trailingSlash: false,

  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',
  onBrokenAnchors: 'warn',

  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          remarkPlugins: [remarkMath],
          rehypePlugins: [[rehypeKatex, {strict: false, throwOnError: false}]],
          showLastUpdateTime: true,
          breadcrumbs: true,
          editUrl: 'https://github.com/YOUR_GITHUB_USERNAME/erangel-models/tree/main/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      metadata: [
        {
          name: 'keywords',
          content: 'PUBG, Erangel, 数学建模, 数据科学, 绝地求生, Docusaurus',
        },
        {
          name: 'description',
          content:
            '一本用 PUBG 真实对局数据讲数学建模的开源电子书：游戏机制、海岛地图、蓝圈缩圈、对局采样与建模方法。',
        },
      ],
      image: 'img/social-card.png',
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: true,
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: '绝地建模',
        hideOnScroll: false,
        logo: {
          alt: 'Erangel Models',
          src: 'img/logo.svg',
        },
        items: [
          {type: 'docSidebar', sidebarId: 'tutorialSidebar', position: 'left', label: '章节目录'},
          {to: '/docs/data/repository', position: 'left', label: '数据仓库'},
          {to: '/docs/modeling/circle', position: 'left', label: '模型起步'},
          {
            href: 'https://github.com/YOUR_GITHUB_USERNAME/erangel-models',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: '开始阅读',
            items: [
              {label: '序章 · 这本书讲什么', to: '/docs/intro'},
              {label: '数据仓库与数据字典', to: '/docs/data/repository'},
              {label: '坐标、尺度与版本', to: '/docs/data/coordinates'},
            ],
          },
          {
            title: '核心章节',
            items: [
              {label: '伤害与 TTK', to: '/docs/mechanics/damage'},
              {label: '弹道与提前量', to: '/docs/mechanics/ballistics'},
              {label: '蓝圈规则与半径递推', to: '/docs/bluezone/rules'},
              {label: '进圈可行性判定', to: '/docs/bluezone/crossing'},
            ],
          },
          {
            title: '关于',
            items: [
              {
                label: 'GitHub 仓库',
                href: 'https://github.com/YOUR_GITHUB_USERNAME/erangel-models',
              },
              {label: '数据来源与许可', to: '/docs/data/repository#数据来源与许可'},
              {label: '第三方字体许可', to: '/docs/intro#字体与第三方资源'},
            ],
          },
        ],
        copyright: `绝地建模 · Erangel Models — 内容 CC BY-NC-SA 4.0，代码 MIT，字体 OFL。Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.oneDark,
        darkTheme: prismThemes.oneDark,
        additionalLanguages: ['python', 'json', 'bash', 'r'],
      },
      tableOfContents: {minHeadingLevel: 2, maxHeadingLevel: 4},
      docs: {
        sidebar: {hideable: false, autoCollapseCategories: false},
      },
    }),
};

export default config;
