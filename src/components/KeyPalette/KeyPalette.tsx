import { useState } from 'react';
import { KEYCODES, getKeyDisplayLabel, isKeycodeUnavailable, FW_ALL_AVAILABLE } from '../../lib/keycodes';
import type { KeycodeEntry, KeyLayout, FirmwareAvail } from '../../lib/keycodes';
import { FIRMWARE_FEATURES } from '../../lib/firmwareFeatures';

interface KeyPaletteProps {
  keyLayout: KeyLayout;
  avail?: FirmwareAvail;  // 接続中ファームで使えない機能のキーをグレーアウト
}

// カテゴリ定義（KeyConfigModalと同じ分類）
const CATEGORIES: { label: string; groups: string[] }[] = [
  { label: '字母/数字',  groups: ['字母', '数字'] },
  { label: '符号',       groups: ['符号', 'Shift 符号', 'JIS 符号'] },
  { label: '操作',       groups: ['基础', '修饰键', '方向键', '系统'] },
  { label: 'F/数字键盘', groups: ['F', '数字键盘'] },
  { label: '日语键',     groups: ['日语键'] },
  { label: '层',   groups: FIRMWARE_FEATURES.tapDance ? ['层', '一次性修饰键', 'Tap Dance'] : ['层', '一次性修饰键'] },
  { label: '鼠标',     groups: ['鼠标'] },
  { label: '媒体',   groups: ['媒体'] },
  { label: 'RGB',        groups: ['RGB'] },
  { label: 'Keyball',    groups: ['Keyball'] },
  { label: '宏',     groups: ['宏'] },
  { label: '特殊',       groups: ['特殊'] },
];

export function KeyPalette({ keyLayout, avail = FW_ALL_AVAILABLE }: KeyPaletteProps) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('字母/数字');
  const [search, setSearch] = useState('');

  const cat = CATEGORIES.find(c => c.label === activeCategory);
  const filtered = KEYCODES.filter((k: KeycodeEntry) => {
    if (k.group === 'Tap Dance' && !FIRMWARE_FEATURES.tapDance) return false;
    if (k.layout && k.layout !== keyLayout) return false;
    if (search) {
      const q = search.toLowerCase();
      const disp = getKeyDisplayLabel(k.code, keyLayout).toLowerCase();
      return disp.includes(q) || k.short.toLowerCase().includes(q) || k.label.toLowerCase().includes(q);
    }
    return cat ? cat.groups.includes(k.group) : true;
  });

  return (
    <div className={`key-palette ${open ? 'key-palette--open' : ''}`}>
      <button className="key-palette__header" onClick={() => setOpen(o => !o)}>
        <span className="key-palette__title">

          拖放按键
          <span className="settings-unit">把下方按键拖到上方键位即可配置</span>
        </span>
        <span className="collapsible-card__chevron">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="key-palette__body">
          <div className="modal-search">
            <input
              className="modal-search__input" type="text" placeholder="搜索按键..."
              value={search} onChange={e => setSearch(e.target.value)}
            />
            {search && <button className="modal-search__clear" onClick={() => setSearch('')}>✕</button>}
          </div>

          {!search && (
            <div className="modal-panel__tabs">
              {CATEGORIES.map(c => (
                <button
                  key={c.label}
                  className={`tab ${activeCategory === c.label ? 'tab--active' : ''}`}
                  onClick={() => setActiveCategory(c.label)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}

          <div className="key-palette__grid">
            {filtered.map(k => {
              const unavail = isKeycodeUnavailable(k, avail);
              return (
                <button
                  key={k.code}
                  className={`picker-key ${unavail ? 'picker-key--dim' : ''}`}
                  draggable={!unavail}
                  onDragStart={ev => { if (unavail) { ev.preventDefault(); return; } ev.dataTransfer.setData('text/plain', String(k.code)); }}
                  title={unavail
                    ? `${k.short}，当前固件版本不支持`
                    : `${k.short} (0x${k.code.toString(16).toUpperCase()})，拖动到键位上进行配置`}
                >
                  <span className="picker-key__char">{getKeyDisplayLabel(k.code, keyLayout)}</span>
                  <span className="picker-key__name">{k.short}</span>
                </button>
              );
            })}
            {filtered.length === 0 && <p className="picker-empty">没有找到匹配的按键</p>}
          </div>
        </div>
      )}
    </div>
  );
}
