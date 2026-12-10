import React from 'react';

/** 数据统计卡：items = [{value, unit?, label, note?}] */
export default function StatGrid({items = []}) {
  return (
    <div className="em-stats">
      {items.map((it) => (
        <div className="em-stat" key={`${it.label}-${it.value}`}>
          <div className="em-stat__value">
            {it.value}
            {it.unit ? <span className="em-stat__unit">{it.unit}</span> : null}
          </div>
          <div className="em-stat__label">{it.label}</div>
          {it.note ? <div className="em-stat__note">{it.note}</div> : null}
        </div>
      ))}
    </div>
  );
}
