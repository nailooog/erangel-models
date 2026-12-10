#!/usr/bin/env node
/**
 * 页面内容检查：扫描构建产物中的可见文本，禁止开发过程/工具链/维护信息。
 * 规范见 CONTRIBUTING.md 第 2 节。
 */
import fs from 'node:fs';
import path from 'node:path';

const BUILD_DIR = path.resolve('build');

const RULES = [
  {label: '开发过程', re: /开发过程|开发说明|实现说明|实现细节|写作过程|后续版本计划|开发路线图/},
  {label: '技术栈', re: /Docusaurus|React\s*组件|Node\.js|webpack|npm run|npm start|npm install|pnpm|yarn /i},
  {label: '仓库路径', re: /scripts\/|src\/data|src\/components|src\/css|build\//},
  {label: '构建部署', re: /构建站点|站点构建|部署到|部署流程|GitHub Pages|CI 流程|上线/},
  {label: '维护信息', re: /最后更新|编辑此页|更新于|版本号|更新日志|Changelog/i},
  {label: '项目自称', re: /本站|书站|本网站|本项目|本仓库|配套仓库|本地数据仓库/},
  {label: '实现说明', re: /交互组件|组件实现|字体文件|字体许可|字体加载|主题实现/},
];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x?[0-9a-f]+;/gi, ' ')
    .replace(/\s+/g, ' ');
}

if (!fs.existsSync(BUILD_DIR)) {
  console.error('未找到 build/。请先运行 npm run build。');
  process.exit(2);
}

const failures = [];
for (const file of walk(BUILD_DIR)) {
  const text = visibleText(fs.readFileSync(file, 'utf8'));
  for (const rule of RULES) {
    const m = text.match(rule.re);
    if (m) {
      const idx = Math.max(0, text.indexOf(m[0]) - 40);
      failures.push({
        file: path.relative(BUILD_DIR, file),
        rule: rule.label,
        match: m[0],
        context: text.slice(idx, idx + 110).trim(),
      });
    }
  }
}

if (failures.length) {
  console.error(`页面内容检查未通过：发现 ${failures.length} 处禁止内容。\n`);
  for (const f of failures.slice(0, 40)) {
    console.error(`- [${f.rule}] ${f.file}: "${f.match}"`);
    console.error(`  …${f.context}…`);
  }
  if (failures.length > 40) console.error(`…另有 ${failures.length - 40} 处`);
  console.error('\n规则见 CONTRIBUTING.md 第 2 节。');
  process.exit(1);
}

console.log(`页面内容检查通过：${walk(BUILD_DIR).length} 个页面，无开发过程/工具链/维护信息。`);
