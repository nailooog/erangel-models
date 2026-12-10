import React from 'react';

const ICONS = {tip: '✦', note: 'i', warn: '!', data: '◈', quote: '“'};
const LABELS = {tip: '提示', note: '说明', warn: '注意', data: '数据', quote: '原话'};

export default function Callout({type = 'note', title, children}) {
  return (
    <div className={`em-callout em-callout--${type}`}>
      <div className="em-callout__icon" aria-hidden="true">
        {ICONS[type] ?? ICONS.note}
      </div>
      <div>
        <div className="em-callout__title">{title ?? LABELS[type] ?? ''}</div>
        <div>{children}</div>
      </div>
    </div>
  );
}
