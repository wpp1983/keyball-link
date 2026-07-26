import { useState, useEffect } from 'react';
import { KEYCODES, findKeycode, getKeyDisplayLabel, getKeyDescription, JIS_TAP_KEYS, isKeycodeUnavailable, FW_ALL_AVAILABLE } from '../../lib/keycodes';
import type { KeycodeEntry, KeyLayout, FirmwareAvail } from '../../lib/keycodes';
import {
  makeModTapKeycode, MOD_TAP_MODS, makeLtKeycode, LAYER_TAP_LAYERS,
  makeModsKeycode, MODIFIER_BITS, MOD_RIGHT_BIT,
} from '../../lib/protocol';
import { FIRMWARE_FEATURES } from '../../lib/firmwareFeatures';

export type PanelType = '普通' | '长按' | '自定义';

interface KeyConfigModalProps {
  keyIndex: number;
  currentCode: number;
  keyLayout: KeyLayout;
  defaultPanel?: PanelType;
  hideHold?: boolean;     // ホールドタブを隠す（ジェスチャー割り当てなど押下時間の概念がない用途）
  avail?: FirmwareAvail;  // 接続中ファームで使えない機能のキーをグレーアウト
  onSelect: (keycode: number) => void;
  onClose: () => void;
}

// ── グループ定義 ──────────────────────────────────────────
const GROUP_CATEGORIES: { label: string; groups: string[] }[] = [
  { label: '全部',     groups: [] },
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

// 修飾と組み合わせ可能な基本キー（0xFF以下）かどうか
function isBasicKey(code: number): boolean {
  return code > 0 && code <= 0xFF;
}

// MT/LT タップキー用グループ（基本キーコード ≤ 0xFF のみ）
const TAP_KEY_GROUPS: { label: string; keys: KeycodeEntry[] }[] = [
  { label: '字母',    keys: KEYCODES.filter(k => k.group === '字母') },
  { label: '数字',    keys: KEYCODES.filter(k => k.group === '数字') },
  { label: '基础',    keys: KEYCODES.filter(k => k.group === '基础') },
  { label: '方向键',    keys: KEYCODES.filter(k => k.group === '方向键') },
  { label: 'F',       keys: KEYCODES.filter(k => k.group === 'F') },
  { label: '修饰键',    keys: KEYCODES.filter(k => k.group === '修饰键') },
  { label: '符号',    keys: KEYCODES.filter(k => k.group === '符号') },
  { label: 'JIS 符号', keys: JIS_TAP_KEYS },
  { label: '鼠标',  keys: KEYCODES.filter(k => k.group === '鼠标') },
  { label: '日语键',  keys: KEYCODES.filter(k => k.group === '日语键') },
];

// ── タップキーピッカー（ホールドタブのタップ側・ジェスチャーのタップ側で使用） ──────
export function TapKeyPicker({ value, keyLayout, onChange }: {
  value: number;
  keyLayout: KeyLayout;
  onChange: (kc: number) => void;
}) {
  const [search, setSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState('全部');
  const [hoverDesc, setHoverDesc] = useState<string | null>(null);

  const groups = ['全部', ...TAP_KEY_GROUPS.map(g => g.label)];
  const allKeys = TAP_KEY_GROUPS.flatMap(g => g.keys.map(k => ({ ...k, groupLabel: g.label })));

  const filtered = allKeys.filter(k => {
    if (activeGroup !== '全部' && k.groupLabel !== activeGroup) return false;
    if (k.layout && k.layout !== keyLayout) return false;
    if (search) {
      const q = search.toLowerCase();
      const disp = getKeyDisplayLabel(k.code, keyLayout).toLowerCase();
      return disp.includes(q) || k.short.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="tap-picker">
      <div className="tap-picker__search-wrap">
        <input
          className="modal-search__input" type="text" placeholder="搜索按键..."
          value={search} onChange={e => { setSearch(e.target.value); setActiveGroup('全部'); }}
        />
        {search && <button className="modal-search__clear" onClick={() => setSearch('')}>✕</button>}
      </div>
      {!search && (
        <div className="tap-picker__tabs">
          {groups.map(g => (
            <button key={g} className={`tab ${activeGroup === g ? 'tab--active' : ''}`} onClick={() => setActiveGroup(g)}>{g}</button>
          ))}
        </div>
      )}
      <div className="tap-picker__grid">
        <button className={`picker-key ${value === 0 ? 'picker-key--current' : ''}`} onClick={() => onChange(0)} onMouseEnter={() => setHoverDesc(null)} title="无">
          <span className="picker-key__char">—</span>
          <span className="picker-key__name">无</span>
        </button>
        {filtered.map(k => (
          <button
            key={k.code}
            className={`picker-key ${k.code === value ? 'picker-key--current' : ''}`}
            onClick={() => onChange(k.code)}
            onMouseEnter={() => setHoverDesc(getKeyDescription(k.code, keyLayout))}
            onMouseLeave={() => setHoverDesc(null)}
            title={`${k.short} (0x${k.code.toString(16).toUpperCase()})`}
          >
            <span className="picker-key__char">{getKeyDisplayLabel(k.code, keyLayout)}</span>
            <span className="picker-key__name">{k.short}</span>
          </button>
        ))}
        {filtered.length === 0 && <p className="picker-empty">没有找到匹配的按键</p>}
      </div>
      <div className="key-desc-bar" style={{ marginTop: 8 }}>
        {hoverDesc ?? '将鼠标悬停在按键上可查看说明'}
      </div>
    </div>
  );
}

// ── 通常キーパネル（修飾キー付加対応） ────────────────────
function NormalPanel({ currentCode, keyLayout, avail, onSelect }: {
  currentCode: number;
  keyLayout: KeyLayout;
  avail: FirmwareAvail;
  onSelect: (c: number) => void;
}) {
  const [activeCategory, setActiveCategory] = useState('全部');
  const [search, setSearch] = useState('');
  const [hoverDesc, setHoverDesc] = useState<string | null>(null);
  // 現在のコードがMODSなら修飾を復元
  const isMods = currentCode >= 0x0100 && currentCode <= 0x1FFF;
  const [mods, setMods] = useState(isMods ? (currentCode >> 8) & 0x1F : 0);

  const baseKeys = KEYCODES.filter(k => k.group !== 'Tap Dance' || FIRMWARE_FEATURES.tapDance);

  const filtered = baseKeys.filter(k => {
    if (k.layout && k.layout !== keyLayout) return false;
    if (activeCategory !== '全部') {
      const cat = GROUP_CATEGORIES.find(c => c.label === activeCategory);
      if (cat && cat.groups.length > 0 && !cat.groups.includes(k.group)) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      const disp = getKeyDisplayLabel(k.code, keyLayout).toLowerCase();
      return disp.includes(q) || k.short.toLowerCase().includes(q) || k.label.toLowerCase().includes(q);
    }
    return true;
  });

  const right = (mods & MOD_RIGHT_BIT) !== 0;
  const toggleMod = (bit: number) => setMods(m => m ^ bit);
  const modsActive = (mods & 0x0F) !== 0;

  // キークリック時：修飾が選択されていて基本キーなら MODS、それ以外は素のコード
  const handleKey = (code: number) => {
    if (modsActive && isBasicKey(code)) {
      onSelect(makeModsKeycode(mods, code));
    } else {
      onSelect(code);
    }
  };

  const modLabel = MODIFIER_BITS.filter(m => mods & m.bit)
    .map(m => (right ? 'R' : '') + m.label).join('+');

  return (
    <>
      {/* 修飾キー付加バー */}
      <div className="mod-bar">
        <span className="mod-bar__label">添加修饰键：</span>
        {MODIFIER_BITS.map(m => (
          <button
            key={m.bit}
            className={`btn btn--small btn--layer ${mods & m.bit ? 'btn--layer-active' : ''}`}
            onClick={() => toggleMod(m.bit)}
          >
            {(right ? 'R' : '') + m.label}
          </button>
        ))}
        <button
          className={`btn btn--small btn--layer ${right ? 'btn--layer-active' : ''}`}
          onClick={() => toggleMod(MOD_RIGHT_BIT)}
          title="切换左右修饰键"
        >

          右侧
        </button>
        {modsActive && (
          <span className="mod-bar__hint">

            已选择： <strong>{modLabel}</strong>  + 单击的键
          </span>
        )}
      </div>

      <div className="modal-search">
        <input
          className="modal-search__input" type="text" placeholder="搜索按键..."
          value={search} onChange={e => { setSearch(e.target.value); setActiveCategory('全部'); }}
          autoFocus
        />
        {search && <button className="modal-search__clear" onClick={() => setSearch('')}>✕</button>}
      </div>
      {!search && (
        <div className="modal-panel__tabs">
          {GROUP_CATEGORIES.map(cat => (
            <button key={cat.label} className={`tab ${activeCategory === cat.label ? 'tab--active' : ''}`} onClick={() => setActiveCategory(cat.label)}>{cat.label}</button>
          ))}
        </div>
      )}
      <div className="key-desc-bar" style={{ marginBottom: 8 }}>
        {hoverDesc ?? '将鼠标悬停在按键上可查看说明'}
      </div>
      <div className="modal-panel__grid">
        {filtered.map((e: KeycodeEntry) => {
          const fwUnavail = isKeycodeUnavailable(e, avail);
          const dimmed = (modsActive && !isBasicKey(e.code)) || fwUnavail;
          return (
            <button
              key={e.code}
              className={`picker-key ${e.code === currentCode ? 'picker-key--current' : ''} ${dimmed ? 'picker-key--dim' : ''}`}
              draggable={!fwUnavail}
              onDragStart={ev => { if (fwUnavail) { ev.preventDefault(); return; } ev.dataTransfer.setData('text/plain', String(modsActive && isBasicKey(e.code) ? makeModsKeycode(mods, e.code) : e.code)); }}
              onClick={() => { if (!fwUnavail) handleKey(e.code); }}
              onMouseEnter={() => setHoverDesc(dimmed ? null : getKeyDescription(e.code, keyLayout))}
              onMouseLeave={() => setHoverDesc(null)}
              title={fwUnavail ? `${e.short}，当前固件版本不支持` : dimmed ? '不能与修饰键组合' : `${e.short} (0x${e.code.toString(16).toUpperCase()})`}
            >
              <span className="picker-key__char">{getKeyDisplayLabel(e.code, keyLayout)}</span>
              <span className="picker-key__name">{e.short}</span>
            </button>
          );
        })}
        {filtered.length === 0 && <p className="picker-empty">没有找到匹配的按键</p>}
      </div>
      <p className="modal-result-count">{filtered.length} 个按键</p>
    </>
  );
}

// ── ホールドパネル（Mod-Tap / Layer-Tap 統合） ────────────
type HoldKind = 'mod' | 'layer';

function HoldPanel({ currentCode, keyLayout, onSelect }: {
  currentCode: number;
  keyLayout: KeyLayout;
  onSelect: (c: number) => void;
}) {
  const isMT = currentCode >= 0x2000 && currentCode <= 0x3FFF;
  const isLT = currentCode >= 0x4000 && currentCode <= 0x43FF;

  const [kind, setKind]     = useState<HoldKind>(isLT ? 'layer' : 'mod');
  const [mod, setMod]       = useState(isMT ? (currentCode >> 8) & 0x1F : 0x02);
  const [layer, setLayer]   = useState(isLT ? (currentCode >> 8) & 0x0F : 1);
  const [baseKc, setBaseKc] = useState((isMT || isLT) ? currentCode & 0xFF : 0x00);

  const preview = kind === 'mod' ? makeModTapKeycode(mod, baseKc) : makeLtKeycode(layer, baseKc);
  const tapDisp = baseKc ? getKeyDisplayLabel(baseKc, keyLayout).replace('\n', '/') : '—';
  const holdLabel = kind === 'mod'
    ? (MOD_TAP_MODS.find(m => m.value === mod)?.label ?? `Mod(${mod})`)
    : (LAYER_TAP_LAYERS.find(l => l.value === layer)?.label ?? `第 ${layer} 层`);

  return (
    <div className="builder-panel">
      <p className="builder-panel__desc">

        点按时输入普通按键，长按时触发修饰键或切换层。
      </p>

      {/* ホールド時の動作カテゴリ */}
      <div className="builder-section">
        <div className="builder-section__label">长按时的行为</div>
        <div className="hold-kind-tabs">
          <button className={`tab ${kind === 'mod' ? 'tab--active' : ''}`} onClick={() => setKind('mod')}>修饰键</button>
          <button className={`tab ${kind === 'layer' ? 'tab--active' : ''}`} onClick={() => setKind('layer')}>切换层</button>
        </div>
        {kind === 'mod' ? (
          <div className="builder-mod-buttons">
            {MOD_TAP_MODS.map(m => (
              <button key={m.value} className={`btn btn--layer btn--small ${mod === m.value ? 'btn--layer-active' : ''}`} onClick={() => setMod(m.value)}>{m.label}</button>
            ))}
          </div>
        ) : (
          <div className="builder-layer-buttons">
            {LAYER_TAP_LAYERS.map(l => (
              <button key={l.value} className={`btn btn--layer ${layer === l.value ? 'btn--layer-active' : ''}`} onClick={() => setLayer(l.value)}>{l.label}</button>
            ))}
          </div>
        )}
      </div>

      {/* タップ時のキー（カテゴリ別） */}
      <div className="builder-section">
        <div className="builder-section__label">点按时的按键</div>
        <TapKeyPicker value={baseKc} keyLayout={keyLayout} onChange={setBaseKc} />
      </div>

      <div className="builder-preview">

        点按：<strong>{tapDisp}</strong>{' / '}长按：<strong>{holdLabel}</strong>
      </div>
      <button className="btn btn--primary builder-panel__set" disabled={baseKc === 0} onClick={() => onSelect(preview)}>

        应用此设置
      </button>
    </div>
  );
}

// ── カスタムパネル（16進数手動入力） ──────────────────────
function CustomPanel({ currentCode, keyLayout, onSelect }: {
  currentCode: number;
  keyLayout: KeyLayout;
  onSelect: (c: number) => void;
}) {
  const [text, setText] = useState('0x' + currentCode.toString(16).toUpperCase().padStart(4, '0'));

  const parsed = (() => {
    const t = text.trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]{1,4}$/.test(t)) return null;
    return parseInt(t, 16);
  })();

  const valid = parsed !== null && parsed >= 0 && parsed <= 0xFFFF;
  const entry = valid ? findKeycode(parsed) : null;

  return (
    <div className="builder-panel">
      <p className="builder-panel__desc">

        直接输入十六进制 QMK 键码，例如 <code>0x0004</code> = A，<code>0x00E1</code> = Left Shift。
        此功能适合需要设置列表外键码的高级用户。
      </p>

      <div className="builder-section">
        <div className="builder-section__label">键码（十六进制）</div>
        <input
          className="modal-search__input custom-hex-input"
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="0x0004"
          spellCheck={false}
          autoFocus
        />
      </div>

      <div className="builder-preview">
        {valid && entry ? (
          <>

            解析结果：<strong>{getKeyDisplayLabel(parsed, keyLayout).replace('\n', ' / ')}</strong>
            <span className="modal-title__code">（{entry.short} / 0x{parsed.toString(16).toUpperCase().padStart(4, '0')}）</span>
          </>
        ) : (
          <span style={{ color: 'var(--red)' }}>请输入 0x0000 到 0xFFFF 之间的十六进制数</span>
        )}
      </div>

      <button className="btn btn--primary builder-panel__set" disabled={!valid} onClick={() => valid && onSelect(parsed)}>

        设置此键码
      </button>
    </div>
  );
}

// ── メインモーダル ────────────────────────────────────────
function detectPanelType(code: number): PanelType {
  if (code >= 0x2000 && code <= 0x4FFF) return '长按';  // MT / LT
  return '普通';
}

export function KeyConfigModal({
  currentCode, keyLayout, defaultPanel, hideHold, avail = FW_ALL_AVAILABLE, onSelect, onClose,
}: KeyConfigModalProps) {
  const initialPanel = defaultPanel ?? detectPanelType(currentCode);
  const [panel, setPanel] = useState<PanelType>(
    hideHold && initialPanel === '长按' ? '普通' : initialPanel
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const entry = findKeycode(currentCode);
  const dispLabel = getKeyDisplayLabel(currentCode, keyLayout);

  const handleSelect = (code: number) => {
    onSelect(code);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog" data-guide="key-picker">
        <div className="modal-header">
          <span className="modal-title">

            按键设置，当前：<strong>{dispLabel.replace('\n', ' / ')}</strong>
            <span className="modal-title__code">({entry.short})</span>
          </span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-type-tabs">
          {(['普通', '长按', '自定义'] as PanelType[]).filter(t => !(hideHold && t === '长按')).map(t => (
            <button key={t} className={`tab ${panel === t ? 'tab--active' : ''}`} data-guide={t === '长按' ? 'hold-tab' : undefined} onClick={() => setPanel(t)}>{t}</button>
          ))}
        </div>

        <div className="modal-body">
          {panel === '普通'    && <NormalPanel currentCode={currentCode} keyLayout={keyLayout} avail={avail} onSelect={handleSelect} />}
          {panel === '长按' && <HoldPanel   currentCode={currentCode} keyLayout={keyLayout} onSelect={handleSelect} />}
          {panel === '自定义' && <CustomPanel currentCode={currentCode} keyLayout={keyLayout} onSelect={handleSelect} />}
        </div>
      </div>
    </div>
  );
}
