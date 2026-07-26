import { useState } from 'react';
import { TD_SLOT_COUNT, makeTdKeycode } from '../../lib/protocol';
import type { TdSlot } from '../../lib/protocol';
import { findKeycode, KEYCODES } from '../../lib/keycodes';

interface TapDanceSettingsProps {
  slots: TdSlot[];
  onChangeSlot: (idx: number, slot: TdSlot) => Promise<void>;
  onAssignToKey?: (keycode: number) => void;
}

const BASIC_KEYS = KEYCODES.filter(k =>
  ['字母', '数字', '基础', '方向键', 'F', '修饰键', '符号', 'Shift 符号', '日语键'].includes(k.group)
);

const LAYER_KEYS = KEYCODES.filter(k => k.group === '层');

function KeycodeSelect({ value, onChange, includeLayer }: { value: number; onChange: (v: number) => void; includeLayer?: boolean }) {
  return (
    <select
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      className="td-keycode-select"
    >
      <option value={0}>（无）</option>
      {BASIC_KEYS.map(k => (
        <option key={k.code} value={k.code}>{k.label} ({k.short})</option>
      ))}
      {includeLayer && (
        <>
          <option disabled>── 层 ──</option>
          {LAYER_KEYS.map(k => (
            <option key={k.code} value={k.code}>{k.label} ({k.short})</option>
          ))}
        </>
      )}
    </select>
  );
}

export function TapDanceSettings({ slots, onChangeSlot, onAssignToKey }: TapDanceSettingsProps) {
  const [saving, setSaving] = useState<number | null>(null);

  const handleChange = async (idx: number, patch: Partial<TdSlot>) => {
    const current = slots[idx] ?? { tap: 0, hold: 0, dtap: 0, flags: 0 };
    const updated: TdSlot = { ...current, ...patch };
    setSaving(idx);
    try {
      await onChangeSlot(idx, updated);
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="settings-card">
      <h2>Tap Dance 设置</h2>
      <p className="settings-desc">

        为每个插槽设置点按、长按和双击动作。<br />
        在键位映射中分配 <strong>TD(n)</strong> 后，就会使用对应插槽的设置。
      </p>

      <div className="td-slots">
        {Array.from({ length: TD_SLOT_COUNT }, (_, idx) => {
          const slot = slots[idx] ?? { tap: 0, hold: 0, dtap: 0, flags: 0 };
          const tapLabel  = slot.tap  ? findKeycode(slot.tap).short  : '—';
          const holdLabel = slot.hold ? findKeycode(slot.hold).short : '—';

          return (
            <div key={idx} className="td-slot">
              <div className="td-slot__header">
                <span className="td-slot__label">TD({idx})</span>
                <span className="td-slot__summary">

                  点按：{tapLabel} / 长按：{holdLabel}
                </span>
                {onAssignToKey && (
                  <button
                    className="btn btn--sm"
                    onClick={() => onAssignToKey(makeTdKeycode(idx))}
                    title="将此插槽分配给选定的键"
                  >

                    分配给当前按键
                  </button>
                )}
              </div>

              <div className="td-slot__body">
                <label className="td-row">
                  <span>点击（按一次）</span>
                  <KeycodeSelect
                    value={slot.tap}
                    onChange={v => handleChange(idx, { tap: v })}
                  />
                </label>
                <label className="td-row">
                  <span>按住（长按）</span>
                  <KeycodeSelect
                    value={slot.hold}
                    onChange={v => handleChange(idx, { hold: v })}
                    includeLayer
                  />
                </label>
                <label className="td-row">
                  <span>双击（按两次）</span>
                  <KeycodeSelect
                    value={slot.dtap}
                    onChange={v => handleChange(idx, { dtap: v })}
                  />
                </label>
                {saving === idx && <span className="td-saving">保存...</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
