import React from 'react';
import 'katex/dist/katex.min.css';

// 全局 Root：引入 KaTeX 样式（数学公式由 remark-math + rehype-katex 渲染）
export default function Root({children}) {
  return <>{children}</>;
}
