import { useState } from 'react';
import type { KbSettings, GestureConfig } from '../../lib/protocol';
import { LAYER_NONE } from '../../lib/protocol';
import { FIRMWARE_FEATURES } from '../../lib/firmwareFeatures';
import type { KeyLayout } from '../../lib/keycodes';
import { getKeyDisplayLabel } from '../../lib/keycodes';
import { CollapsibleCard } from '../Collapsible/CollapsibleCard';
import { KeyConfigModal, TapKeyPicker } from '../KeyConfigModal/KeyConfigModal';
import type { ModelKey } from '../../layouts';

// ドラッグ中はローカルで滑らかに動かし、離したときだけ保存するスライダー
function SliderControl({ value, min, max, step, disabled, unit, onCommit }: {
  value: number; min: number; max: number; step: number;
  disabled: boolean; unit: string; onCommit: (v: number) => void;
}) {
  const [local, setLocal] = useState(value);
  // 親から新しい値が来たらローカル値を追従させる（レンダー中の比較更新）
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    setLocal(value);
  }

  const commit = () => { if (local !== value) onCommit(local); };

  return (
    <div className="tapping-term-row">
      <input
        type="range" min={min} max={max} step={step} value={local} disabled={disabled}
        onChange={e => setLocal(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        className="tapping-term-slider"
      />
      <span className="tapping-term-value">{local} {unit}</span>
    </div>
  );
}

interface SettingsTabProps {
  settings: KbSettings;
  isConnected: boolean;
  model: ModelKey | null;
  onChange: (s: KbSettings) => Promise<void>;
  gesture: GestureConfig | null;
  onGestureChange: (g: GestureConfig) => Promise<void>;
  keyLayout: KeyLayout;
  onKeyLayoutChange: (layout: KeyLayout) => void;
  children?: React.ReactNode;
}

interface ToggleRowProps {
  label: string;
  desc: string;
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}

function ToggleRow({ label, desc, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <div className={`setting-row ${disabled ? 'setting-row--disabled' : ''}`}>
      <div className="setting-row__text">
        <span className="setting-row__label">{label}</span>
        <span className="setting-row__desc">{desc}</span>
      </div>
      <button
        className={`toggle-btn ${checked ? 'toggle-btn--on' : ''}`}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        aria-pressed={checked}
      >
        {checked ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

// モデルごとのProductID（VendorIDは共通: 22871）
const MODEL_PIDS: Record<ModelKey, number> = {
  keyball39: 512,
  keyball44: 1024,
  keyball61: 256,
};
const KEYBALL_VID = 22871;

// Python1行コマンドでplistを安全に書き換える（型が必ず整数になる）
function buildMacOSCommand(pid: number, kbType: 40 | 42): string {
  const typeVal = kbType;
  const keys = [`${pid}-${KEYBALL_VID}-0`, `${pid}-${KEYBALL_VID}-15`];
  const assignments = keys.map(k => `d['keyboardtype']['${k}']=${typeVal}`).join(';');
  return (
    `sudo python3 -c "import plistlib,pathlib;` +
    `p=pathlib.Path('/Library/Preferences/com.apple.keyboardtype.plist');` +
    `d=plistlib.loads(p.read_bytes());d.setdefault('keyboardtype',{});` +
    `${assignments};` +
    `p.write_bytes(plistlib.dumps(d,fmt=plistlib.FMT_BINARY))" && ` +
    `sudo killall cfprefsd && ` +
    `echo "完成。请拔下并重新插入键盘。"`
  );
}

function MacOSKeyboardSetup({ defaultLayout, model }: { defaultLayout: KeyLayout; model: ModelKey | null }) {
  const [layout, setLayout] = useState<KeyLayout>(defaultLayout);
  const [copied, setCopied] = useState(false);

  const pid = model ? MODEL_PIDS[model] : null;
  const command = pid ? buildMacOSCommand(pid, layout === 'JIS' ? 42 : 40) : null;

  const handleCopy = async () => {
    if (!command) return;
    await navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div>
      <p className="settings-desc">

        macOS 有时无法正确识别键盘布局（JIS / US）。<br />

        运行一次以下命令，您将能够正确输入@键等符号。
      </p>

      <div className="macos-layout-toggle">
        <span className="macos-layout-label">使用的布局：</span>
        <button
          className={`layout-toggle-btn macos-toggle-btn ${layout === 'JIS' ? 'layout-toggle-btn--active' : ''}`}
          onClick={() => setLayout('JIS')}
        >

          JIS 布局
          <span className="layout-toggle-example">@是一个独立的键</span>
        </button>
        <button
          className={`layout-toggle-btn macos-toggle-btn ${layout === 'US' ? 'layout-toggle-btn--active' : ''}`}
          onClick={() => setLayout('US')}
        >

          US 布局
          <span className="layout-toggle-example">@ 是 Shift+2</span>
        </button>
      </div>

      {!model ? (
        <p className="settings-desc" style={{ marginTop: 8 }}>

          连接键盘时，您将看到特定于该型号的命令。
        </p>
      ) : (
        <>
          <p className="settings-desc" style={{ marginTop: 4, marginBottom: 4 }}>

            适用机型： <strong>{model}</strong>
          </p>

          <div className="macos-steps">
            <div className="macos-step">
              <span className="macos-step__num">①</span>
              <span>打开终端（Finder → 应用程序 → 实用程序 → 终端）</span>
            </div>
            <div className="macos-step">
              <span className="macos-step__num">②</span>
              <span>复制并粘贴以下命令，然后按 Enter</span>
            </div>
          </div>

          <div className="macos-command-block">
            <code className="macos-command-text">{command}</code>
            <button
              className={`macos-copy-btn ${copied ? 'macos-copy-btn--done' : ''}`}
              onClick={handleCopy}
            >
              {copied ? '✅ 已复制' : '📋复制'}
            </button>
          </div>

          <div className="macos-step" style={{ marginTop: 8 }}>
            <span className="macos-step__num">③</span>
            <span>执行命令后，断开并重新连接键盘（无需重启）</span>
          </div>

          <p className="macos-setup-note">

            设置一次后无需重复执行。如果需要在 JIS / US 之间切换，请重新选择布局并再次运行命令。
          </p>
        </>
      )}
    </div>
  );
}

export function SettingsTab({ settings, isConnected, model, onChange, gesture, onGestureChange, keyLayout, onKeyLayoutChange, children }: SettingsTabProps) {
  const [saving, setSaving] = useState(false);
  const [editDir, setEditDir] = useState<keyof GestureConfig | null>(null);
  const [editTap, setEditTap] = useState(false);
  const [layerWarn, setLayerWarn] = useState<{ target: 'aml' | 'scroll' | 'gesture'; msg: string } | null>(null);

  const apply = async (patch: Partial<KbSettings>) => {
    setSaving(true);
    try {
      await onChange({ ...settings, ...patch });
    } finally {
      setSaving(false);
    }
  };

  const disabled = !isConnected || saving;
  // LED版に接続中（＝ジェスチャー非対応）。タッピング詳細設定はLED版では効かないので、
  // 非表示にはせず「表示はするが操作不可（グレーアウト）」にする。未接続時はグレーアウトしない。
  const tappingUnavail = isConnected && gesture === null;

  // 3つのトラックボール動作レイヤー（自動マウス/スクロール/ジェスチャー）の重複を検出。
  // target を val にしたとき、有効な他機能と同じレイヤーになっていたらその名前を返す。
  const conflictName = (target: 'aml' | 'scroll' | 'gesture', val: number): string | null => {
    if (val === LAYER_NONE) return null;  // 「なし」は重複しない
    const others: [string, number][] = [];
    if (target !== 'aml' && settings.autoMouseEnable)
      others.push(['自动鼠标层', settings.autoMouseLayer]);
    if (target !== 'scroll' && settings.scrollLayer !== LAYER_NONE)
      others.push(['滚动层', settings.scrollLayer]);
    if (target !== 'gesture' && gesture && gesture.layer !== LAYER_NONE)
      others.push(['手势层', gesture.layer]);
    const hit = others.find(([, l]) => l === val);
    return hit ? hit[0] : null;
  };

  // レイヤー選択の共通ハンドラ。重複なら警告して保存しない。
  const changeLayer = (target: 'aml' | 'scroll' | 'gesture', val: number, save: () => void) => {
    const c = conflictName(target, val);
    if (c) {
      setLayerWarn({ target, msg: `不能与${c}使用同一层，请选择其他层。` });
    } else {
      setLayerWarn(null);
      save();
    }
  };
  const isMacOS = /Macintosh|MacIntel|MacPPC|Mac68K|Mac OS X/i.test(navigator.userAgent);

  return (
    <div className="settings-tab">
      {!isConnected && (
        <div className="settings-notice">

          您可以通过连接键盘来更改设置。
        </div>
      )}

      <CollapsibleCard title={<>Tapping Term <span className="settings-unit">长按判断时间</span></>}>
        {tappingUnavail && (
          <p className="settings-desc" style={{ color: 'var(--red)' }}>⚠ 该版本（LED 版本）无法使用（以固定 200ms 运行）。这个可以在标准版本中设置。</p>
        )}
        <div style={tappingUnavail ? { opacity: 0.4, pointerEvents: 'none' } : undefined}>
          <p className="settings-desc">

            是时候区分点击和按住了。较短的值将使保持响应更快，而较长的值将使轻击误判的可能性较小。
            Mod-Tap{FIRMWARE_FEATURES.tapDance ? '・Tap Dance' : ''}{FIRMWARE_FEATURES.autoShift ? '・Auto Shift' : ''} 会受到此设置影响。
          </p>
          <SliderControl
            value={settings.tappingTerm} min={50} max={500} step={10}
            disabled={disabled || tappingUnavail} unit="ms"
            onCommit={v => apply({ tappingTerm: v })}
          />
          <div className="tapping-term-hints">
            <span>50ms（快速）</span>
            <span>默认值：200 毫秒</span>
            <span>500毫秒（缓慢）</span>
          </div>
        </div>
      </CollapsibleCard>

      <CollapsibleCard title="按键行为选项">
        {tappingUnavail && (
          <p className="settings-desc" style={{ color: 'var(--red)' }}>⚠ 该版本（LED 版本）无法使用。这个可以在标准版本中设置。</p>
        )}
        <div style={tappingUnavail ? { opacity: 0.4, pointerEvents: 'none' } : undefined}>
          <div className="setting-rows">
            {FIRMWARE_FEATURES.autoShift && (
              <ToggleRow
                label="Auto Shift"
                desc="如果按住相应的键，将自动输入带 Shift 的字符（例如按住 a → A）。当按下时间超过 Term 时，将激活点击 Term。"
                checked={settings.autoShift} disabled={disabled || tappingUnavail}
                onChange={v => apply({ autoShift: v })}
              />
            )}
            <ToggleRow
              label="Permissive Hold"
              desc="使 Mod-Tap 的保持判断更加严格。即使在点击期间内按下另一个键，也会被判定为保持。"
              checked={settings.permissiveHold} disabled={disabled || tappingUnavail}
              onChange={v => apply({ permissiveHold: v })}
            />
          </div>
          {saving && <p className="td-saving" style={{ marginTop: 8 }}>保存...</p>}
        </div>
      </CollapsibleCard>

      <CollapsibleCard title={<>自动鼠标层 <span className="settings-unit">移动轨迹球时自动切换层</span></>}>
        <p className="settings-desc">

          当您移动轨迹球时，它会自动切换到指定的图层，并在您停止操作轨迹球后一定时间后返回到原来的图层。
          当鼠标操作键（单击等）放置在单独的图层上时，这非常有用。
        </p>
        <div className="setting-rows">
          <ToggleRow
            label="使用自动鼠标图层"
            desc="当您移动轨迹球时，它会自动切换到下面的图层。"
            checked={settings.autoMouseEnable}
            disabled={disabled}
            onChange={v => apply({ autoMouseEnable: v })}
          />
          <div className={`setting-row ${disabled || !settings.autoMouseEnable ? 'setting-row--disabled' : ''}`}>
            <div className="setting-row__text">
              <span className="setting-row__label">要切换的层</span>
              <span className="setting-row__desc">该层在轨迹球操作期间被激活。</span>
            </div>
            <select
              className="trackball-bar__select"
              value={settings.autoMouseLayer}
              disabled={disabled || !settings.autoMouseEnable}
              onChange={e => { const v = Number(e.target.value); changeLayer('aml', v, () => apply({ autoMouseLayer: v })); }}
            >
              <option value={1}>Layer 1</option>
              <option value={2}>Layer 2</option>
              <option value={3}>Layer 3</option>
            </select>
          </div>
          {layerWarn?.target === 'aml' && (
            <p className="settings-desc" style={{ color: 'var(--red)', marginTop: 4 }}>⚠ {layerWarn.msg}</p>
          )}
        </div>
        <div style={{ opacity: disabled || !settings.autoMouseEnable ? 0.5 : 1 }}>
          <SliderControl
            value={settings.autoMouseTimeout} min={100} max={2000} step={50}
            disabled={disabled || !settings.autoMouseEnable} unit="ms"
            onCommit={v => apply({ autoMouseTimeout: v })}
          />
        </div>
        <div className="tapping-term-hints">
          <span>100ms（立即返回）</span>
          <span>默认值：650 毫秒</span>
          <span>2000ms（维持长）</span>
        </div>

        <p className="settings-desc" style={{ marginTop: 16 }}>
          <strong>开关灵敏度</strong>：您需要移动轨迹球多少才能切换图层。越小，轻微移动就会切换（敏感），越大，除非大幅度移动（不敏感），否则不会切换。
        </p>
        <div style={{ opacity: disabled || !settings.autoMouseEnable ? 0.5 : 1 }}>
          <SliderControl
            value={settings.autoMouseThreshold} min={1} max={40} step={1}
            disabled={disabled || !settings.autoMouseEnable} unit=""
            onCommit={v => apply({ autoMouseThreshold: v })}
          />
        </div>
        <div className="tapping-term-hints">
          <span>1（非常敏感）</span>
          <span>默认值：10</span>
          <span>40（不敏感）</span>
        </div>
      </CollapsibleCard>

      <CollapsibleCard title={<>滚动层 <span className="settings-unit">在指定层中将轨迹球用作滚轮</span></>}>
        <div className="setting-row">
          <div className="setting-row__text">
            <span className="setting-row__label">滚动的层</span>
            <span className="setting-row__desc">轨迹球将在所选图层中滚动。 “无”禁用滚动。</span>
          </div>
          <select
            className="trackball-bar__select"
            value={settings.scrollLayer}
            disabled={disabled}
            onChange={e => { const v = Number(e.target.value); changeLayer('scroll', v, () => apply({ scrollLayer: v })); }}
          >
            <option value={LAYER_NONE}>无</option>
            <option value={1}>Layer 1</option>
            <option value={2}>Layer 2</option>
            <option value={3}>Layer 3</option>
          </select>
        </div>
        {layerWarn?.target === 'scroll' && (
          <p className="settings-desc" style={{ color: 'var(--red)', marginTop: 4 }}>⚠ {layerWarn.msg}</p>
        )}
        <p className="settings-desc" style={{ marginTop: 8 }}>

          这里只会更改用于滚动的层，不会移动各层中的按键内容。如有需要，请回到键位映射中调整。
        </p>
      </CollapsibleCard>

      <CollapsibleCard title={<>手势 <span className="settings-unit">通过摇动轨迹球进行操作</span></>}>
        {gesture === null ? (
          <p className="settings-desc">

            当前固件型号或版本<strong>不支持手势</strong>。刷写兼容版本后即可设置。
          </p>
        ) : (
          <>
            <p className="settings-desc">

              它位于调色板的“Keyball”中。<strong>“手势”键</strong>放入键位映射表中，<strong>按住时向上/下/左/右摇动轨迹球</strong>，将执行分配给每个方向的操作（按下它时，它会响应任意次数）。
            </p>
            <div className="gesture-grid">
              {([['up', '顶部↑'], ['down', '下↓'], ['left', '左←'], ['right', '右→']] as const).map(([dir, label]) => (
                <div key={dir} className="gesture-row">
                  <span className="gesture-dir">{label}</span>
                  <button className="gesture-key-btn" disabled={disabled} onClick={() => setEditDir(dir)}>
                    {getKeyDisplayLabel(gesture[dir], keyLayout) || '未设置'}
                  </button>
                </div>
              ))}
            </div>
            <p className="settings-desc" style={{ marginTop: 8 }}>

              默认设置：左 = 后退 / 右 = 前进 / 顶部 = 上一个选项卡 / 底部 = 下一个选项卡（Mac 浏览器标准）
            </p>

            <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div className="gesture-row">
                <span className="gesture-dir">点按</span>
                <button className="gesture-key-btn" disabled={disabled} onClick={() => setEditTap(true)}>
                  {gesture.tap ? getKeyDisplayLabel(gesture.tap, keyLayout) : '无（仅长按）'}
                </button>
              </div>
              <p className="settings-desc" style={{ marginTop: 8 }}>

                手势键<strong>快速按下并释放</strong>输入此键（点击/长按）。<br />

                当设置为“无”时<strong>仅长按</strong>（和以前一样）。只能设置单独按下的键，例如 Space 和 Enter。
              </p>
            </div>

            <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div className="setting-row">
                <div className="setting-row__text">
                  <span className="setting-row__label">手势层</span>
                  <span className="setting-row__desc">在选定的图层中，摇动轨迹球即可激活手势（无需按任何键）。 “无”无效。</span>
                </div>
                <select
                  className="trackball-bar__select"
                  value={gesture.layer}
                  disabled={disabled}
                  onChange={e => { const v = Number(e.target.value); changeLayer('gesture', v, () => onGestureChange({ ...gesture, layer: v })); }}
                >
                  <option value={LAYER_NONE}>无</option>
                  <option value={1}>Layer 1</option>
                  <option value={2}>Layer 2</option>
                  <option value={3}>Layer 3</option>
                </select>
              </div>
              {layerWarn?.target === 'gesture' && (
                <p className="settings-desc" style={{ color: 'var(--red)', marginTop: 4 }}>⚠ {layerWarn.msg}</p>
              )}
              <p className="settings-desc" style={{ marginTop: 8 }}>

                *无法选择与滚动/自动鼠标相同的图层。
              </p>
            </div>

            <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <p className="settings-desc">
                <strong>灵敏度</strong>：您需要移动轨迹球多少距离才能激活它。越小，对最轻微的移动就会有反应（敏感），越大，除非用力摇动，否则不会有反应（不敏感）。您可以分别调整顶部和底部以及左侧和右侧（如果您感觉左侧和右侧响应更快或顶部和底部响应较慢，请尝试仅降低顶部和底部的值）。
              </p>
              <p className="settings-desc" style={{ marginTop: 8, fontWeight: 600 }}>左右方向</p>
              <SliderControl
                value={gesture.thresholdH} min={10} max={200} step={5}
                disabled={disabled} unit=""
                onCommit={v => onGestureChange({ ...gesture, thresholdH: v })}
              />
              <p className="settings-desc" style={{ marginTop: 8, fontWeight: 600 }}>垂直方向</p>
              <SliderControl
                value={gesture.thresholdV} min={10} max={200} step={5}
                disabled={disabled} unit=""
                onCommit={v => onGestureChange({ ...gesture, thresholdV: v })}
              />
              <div className="tapping-term-hints">
                <span>10（敏感）</span>
                <span>默认值：50</span>
                <span>200（不敏感）</span>
              </div>
            </div>
          </>
        )}
      </CollapsibleCard>

      <CollapsibleCard title={<>键帽显示布局 <span className="settings-unit">仅改变显示，不改变实际输入</span></>}>
        <p className="settings-desc">

          切换键映射屏幕上按键上显示的字符。<br />

          键盘上实际输入的字符保持不变。要更改输入字符，请使用下面的“macOS 键盘类型设置”。
        </p>
        <div className="layout-toggle-row">
          <button
            className={`layout-toggle-btn ${keyLayout === 'JIS' ? 'layout-toggle-btn--active' : ''}`}
            onClick={() => onKeyLayoutChange('JIS')}
          >

            JIS 布局<span className="layout-toggle-example">Shift+2 = "</span>
          </button>
          <button
            className={`layout-toggle-btn ${keyLayout === 'US' ? 'layout-toggle-btn--active' : ''}`}
            onClick={() => onKeyLayoutChange('US')}
          >

            US 布局<span className="layout-toggle-example">Shift+2 = @</span>
          </button>
        </div>
        <p className="layout-toggle-note">

          当前： <strong>{keyLayout === 'JIS' ? 'JIS 布局（日语键盘）' : '美式布局（英文键盘）'}</strong>
          {'　'}→ 此选择会反映在键位映射的键帽显示中。
        </p>
      </CollapsibleCard>

      {isMacOS && (
        <CollapsibleCard title={<>macOS 键盘类型设置 <span className="settings-unit">仅第一次需要</span></>}>
          <MacOSKeyboardSetup defaultLayout={keyLayout} model={model} />
        </CollapsibleCard>
      )}

      {children}

      {editDir && gesture && (
        <KeyConfigModal
          keyIndex={-1}
          currentCode={gesture[editDir]}
          keyLayout={keyLayout}
          defaultPanel="自定义"
          hideHold
          onSelect={async (kc) => { await onGestureChange({ ...gesture, [editDir]: kc }); setEditDir(null); }}
          onClose={() => setEditDir(null)}
        />
      )}

      {editTap && gesture && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setEditTap(false); }}>
          <div className="modal-dialog">
            <div className="modal-header">
              <span className="modal-title">点按手势键时触发的按键</span>
              <button className="modal-close" onClick={() => setEditTap(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="settings-desc" style={{ marginBottom: 8 }}>

                您只能选择单独按下的键，例如空格、Enter 和字母字符。如果选择“无”，则仅在长按时使用。
              </p>
              <TapKeyPicker
                value={gesture.tap}
                keyLayout={keyLayout}
                onChange={async (kc) => { await onGestureChange({ ...gesture, tap: kc }); setEditTap(false); }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
