import { useState, useEffect, useRef } from 'react';
import { useKeyball } from './hooks/useKeyball';
import { LAYOUTS } from './layouts';
import { KeyboardLayout } from './components/KeyboardLayout/KeyboardLayout';
import { KeyConfigModal } from './components/KeyConfigModal/KeyConfigModal';
import { TrackballSettings } from './components/TrackballSettings/TrackballSettings';
import { LEDSettings } from './components/LEDSettings/LEDSettings';
import { FirmwareFlasher } from './components/FirmwareFlasher/FirmwareFlasher';
import { SettingsTab } from './components/SettingsTab/SettingsTab';
import { MatrixTestPanel } from './components/MatrixTestPanel/MatrixTestPanel';
import { MacroEditor } from './components/MacroEditor/MacroEditor';
import { WelcomeGuide } from './components/WelcomeGuide/WelcomeGuide';
import { CollapsibleCard } from './components/Collapsible/CollapsibleCard';
import { FeedbackTab } from './components/FeedbackTab/FeedbackTab';
import { KeyPalette } from './components/KeyPalette/KeyPalette';
import { PresetPanel } from './components/PresetPanel/PresetPanel';
import type { KbSettings, MacroSlot, GestureConfig } from './lib/protocol';
import { MACRO_SLOT_COUNT, emptyMacroSlot, formatVersion, isOlderVersion } from './lib/protocol';
import { LATEST_FW_VERSION } from './lib/firmwareFeatures';
import type { KeyLayout } from './lib/keycodes';
import { PRESETS } from './lib/presets';
import type { Preset } from './lib/presets';
import { reorderKeymap, isIdentityOrder } from './lib/layerReorder';
import './index.css';

type Tab = 'keymap' | 'macro' | 'settings' | 'firmware' | 'feedback';
// キー変更1回分（Undo/Redo用）
interface EditOp { layer: number; row: number; col: number; prev: number; next: number }
type BallSide = 'left' | 'right';
type Theme = 'dark' | 'light';

interface Toast {
  message: string;
  type: 'error' | 'success';
}

export default function App() {
  const { state, connect, disconnect, setKeycode, setTrackball, setLed, setMacroSlot, setAllMacroSlots, setKbSettings, setGesture, save, reboot, resetKeymap, setCurrentLayer, getMatrixState, loadPreset, writeFullKeymap } = useKeyball();
  const [selectedKeyIndex, setSelectedKeyIndex] = useState<number | null>(null);
  const [showAllLayers, setShowAllLayers] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('keymap');
  const [theme, setTheme] = useState<Theme>(() =>
    (localStorage.getItem('theme') as Theme) ?? 'dark'
  );
  const [ballSide, setBallSide] = useState<BallSide>(() =>
    (localStorage.getItem('ballSide') as BallSide) ?? 'right'
  );
  const [keyLayout, setKeyLayout] = useState<KeyLayout>(() =>
    (localStorage.getItem('keyLayout') as KeyLayout) ?? 'JIS'
  );
  const [toast, setToast] = useState<Toast | null>(null);
  // Undo/Redo用：キー変更の履歴
  const [undoStack, setUndoStack] = useState<EditOp[]>([]);
  const [redoStack, setRedoStack] = useState<EditOp[]>([]);
  // レイヤー並べ替え（ドラッグでプレビュー → 保存で確定）
  // pendingOrder[新しい位置] = 元のレイヤー番号。null＝並べ替えなし
  const [pendingOrder, setPendingOrder] = useState<number[] | null>(null);
  const [dragLayer, setDragLayer] = useState<number | null>(null);
  const [savingReorder, setSavingReorder] = useState(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [applyingPresetId, setApplyingPresetId] = useState<string | null>(null);
  const [presetProgress, setPresetProgress] = useState<{ done: number; total: number } | null>(null);
  // ガイドの進捗（接続後に初回のみ表示）
  const [guideStep, setGuideStep] = useState<'flash' | 'connect' | 'click' | 'assign' | 'save' | 'mods' | 'layers' | 'trackball' | 'done'>('flash');
  const [showGuide, setShowGuide] = useState(false);
  const everAssignedRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // 接続状態の変化でガイド表示を制御（レンダー中の比較更新）
  const [prevConnState, setPrevConnState] = useState(state.connectionState);
  if (prevConnState !== state.connectionState) {
    setPrevConnState(state.connectionState);
    if (state.connectionState === 'connected') {
      // 「初めての方」ボタンからガイド表示中なら、キー編集のステップへ進める
      if (showGuide) setGuideStep('click');
      setHasUnsaved(false);
    } else if (state.connectionState === 'disconnected') {
      setShowGuide(false);
      setHasUnsaved(false);
      setUndoStack([]);
      setRedoStack([]);
      setPendingOrder(null);
      setApplyingPresetId(null);
      setPresetProgress(null);
    }
  }

  // refの書き換えはレンダー中にできないためeffectで行う
  useEffect(() => {
    if (state.connectionState === 'disconnected') everAssignedRef.current = false;
  }, [state.connectionState]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  // チュートリアルの「次へ」（全ステップでスキップ可能）
  const advanceGuide = () => {
    const order = ['flash', 'connect', 'click', 'assign', 'mods', 'layers', 'save', 'trackball', 'done'] as const;
    // レイヤーの説明へ進むときはキー設定画面を閉じて、Layerタブが見える状態にする
    if (guideStep === 'mods') setSelectedKeyIndex(null);
    const i = order.indexOf(guideStep);
    setGuideStep(order[Math.min(i + 1, order.length - 1)]);
  };

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!toast) return;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
    return () => { if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, [toast]);

  const showToast = (message: string, type: Toast['type'] = 'error') => {
    setToast({ message, type });
  };

  const handleBallSide = (side: BallSide) => {
    setBallSide(side);
    localStorage.setItem('ballSide', side);
  };

  // レイヤータブを位置 from から位置 to へ移動して並べ替え（プレビュー）
  const reorderTabs = (from: number, to: number) => {
    if (from === to) return;
    const n = state.info?.layers ?? 4;
    const base = pendingOrder ?? Array.from({ length: n }, (_, i) => i);
    const next = [...base];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setPendingOrder(isIdentityOrder(next) ? null : next);
    setSelectedKeyIndex(null);
  };

  const handleSaveReorder = async () => {
    if (!pendingOrder) return;
    setSavingReorder(true);
    try {
      const reordered = reorderKeymap(state.keymap, pendingOrder);
      await writeFullKeymap(reordered);
      setPendingOrder(null);
      setUndoStack([]);   // 並べ替え後はキー単位の取り消し履歴が合わなくなるためクリア
      setRedoStack([]);
      setCurrentLayer(0);
      showToast('保存的图层排序', 'success');
    } catch (e) {
      showToast(`保存失败：${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSavingReorder(false);
    }
  };

  const layout = state.model ? LAYOUTS[state.model] : null;
  // keyball44 はキー配置を保ったまま左右半分の間隔を広げる（各画面で +1キー分）
  const keymapSplitGap = state.model === 'keyball44' ? 112 : 56;   // メイン画面（1キー=56px）
  const matrixSplitGap = state.model === 'keyball44' ? 77 : 36;    // テストマトリクス（1キー=41px）
  // 並べ替えプレビュー中は、中身移動＋参照付け替え済みのキーマップを表示に使う
  const displayKeymap = pendingOrder && state.keymap.length
    ? reorderKeymap(state.keymap, pendingOrder)
    : state.keymap;
  const layerKeycodes = layout && displayKeymap[state.currentLayer]
    ? layout.map(k => displayKeymap[state.currentLayer]?.[k.row]?.[k.col] ?? 0)
    : [];

  const handleKeyClick = (index: number) => {
    if (pendingOrder) { showToast('排序时无法进行键编辑。请保存或取消。'); return; }
    if (applyingPresetId) { showToast('正在应用预设，请等待写入完成。'); return; }
    setSelectedKeyIndex(index);
    setGuideStep(prev => prev === 'click' ? 'assign' : prev);
  };

  const assignKey = async (index: number, keycode: number) => {
    if (!layout) return;
    if (applyingPresetId) { showToast('正在应用预设，请等待写入完成。'); return; }
    const k = layout[index];
    const prev = state.keymap[state.currentLayer]?.[k.row]?.[k.col] ?? 0;
    if (prev === keycode) return;  // 変化なしなら何もしない
    try {
      await setKeycode(state.currentLayer, k.row, k.col, keycode);
      setUndoStack(s => [...s, { layer: state.currentLayer, row: k.row, col: k.col, prev, next: keycode }]);
      setRedoStack([]);  // 新しい操作で「やり直し」履歴は無効化
      setHasUnsaved(true);
      if (!everAssignedRef.current) {
        everAssignedRef.current = true;
        setGuideStep(prev => prev === 'assign' ? 'mods' : prev);
      }
    } catch (e) {
      showToast(`键码写入失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleUndo = async () => {
    if (pendingOrder || undoStack.length === 0 || !layout) return;
    const op = undoStack[undoStack.length - 1];
    try {
      await setKeycode(op.layer, op.row, op.col, op.prev);
      setUndoStack(s => s.slice(0, -1));
      setRedoStack(r => [...r, op]);
      setHasUnsaved(true);
      if (op.layer !== state.currentLayer) setCurrentLayer(op.layer);
    } catch (e) {
      showToast(`撤销失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleRedo = async () => {
    if (pendingOrder || redoStack.length === 0 || !layout) return;
    const op = redoStack[redoStack.length - 1];
    try {
      await setKeycode(op.layer, op.row, op.col, op.next);
      setRedoStack(r => r.slice(0, -1));
      setUndoStack(s => [...s, op]);
      setHasUnsaved(true);
      if (op.layer !== state.currentLayer) setCurrentLayer(op.layer);
    } catch (e) {
      showToast(`重做失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  // Cmd/Ctrl+Z で元に戻す、Cmd/Ctrl+Shift+Z でやり直し（入力欄・モーダル表示中は無効）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z')) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (selectedKeyIndex !== null) return;  // キー設定モーダル表示中
      e.preventDefault();
      if (e.shiftKey) void handleRedo();
      else void handleUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undoStack, redoStack, selectedKeyIndex, layout, state.currentLayer, state.keymap]);

  const handleModalSelect = async (keycode: number) => {
    if (selectedKeyIndex === null) return;
    await assignKey(selectedKeyIndex, keycode);
  };

  const handleKeyDrop = async (index: number, keycode: number) => {
    await assignKey(index, keycode);
  };

  const handleTrackballChange = async (cfg: typeof state.trackball) => {
    if (!cfg) return;
    try { await setTrackball(cfg); }
    catch (e) { showToast(`轨迹球设置失败：${e instanceof Error ? e.message : String(e)}`); }
  };

  const handleLedChange = async (cfg: typeof state.led) => {
    if (!cfg) return;
    try { await setLed(cfg); }
    catch (e) { showToast(`LED 设置失败：${e instanceof Error ? e.message : String(e)}`); }
  };

  const handleKbSettingsChange = async (s: KbSettings) => {
    try { await setKbSettings(s); }
    catch (e) { showToast(`高级设置保存失败：${e instanceof Error ? e.message : String(e)}`); }
  };

  const handleGestureChange = async (g: GestureConfig) => {
    try { await setGesture(g); }
    catch (e) { showToast(`手势设置保存失败：${e instanceof Error ? e.message : String(e)}`); }
  };

  const handleMacroSave = async (idx: number, slot: MacroSlot) => {
    try {
      await setMacroSlot(idx, slot, state.macroSlots);
      showToast(`宏 ${idx} 已保存`, 'success');
    } catch (e) {
      showToast(`宏保存失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const downloadKeymapJSON = (suffix = '') => {
    const data = {
      version: 1,
      model: state.model,
      keyLayout,
      keymap: state.keymap,
      macros: state.macroSlots,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
    a.download = `keyball_${state.model ?? 'keymap'}_${timestamp}${suffix ? `_${suffix}` : ''}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    downloadKeymapJSON();
    showToast('导出的 JSON', 'success');
  };

  const handleApplyPreset = async (preset: Preset) => {
    if (!state.model || preset.model !== state.model) {
      showToast(`该预设不适用于当前连接的 ${state.deviceName || state.model || '键盘'}`);
      return;
    }
    if (preset.ballSide !== 'either' && preset.ballSide !== ballSide) {
      showToast(`该预设面向${preset.ballSide === 'right' ? '右' : '左'}球版本，请先切换球位。`);
      return;
    }
    if (pendingOrder) {
      showToast('请先保存或取消正在预览的层排序。');
      return;
    }
    if (!confirm(
      `将应用“${preset.name}”并覆盖当前四层键位。\n\n` +
      '应用前会自动下载当前配置备份。宏、轨迹球参数和高级设置不会被修改。\n\n' +
      '是否继续？'
    )) return;

    downloadKeymapJSON(`before_${preset.id}`);
    setApplyingPresetId(preset.id);
    setPresetProgress({ done: 0, total: 0 });
    setSelectedKeyIndex(null);

    try {
      await loadPreset(preset, (done, total) => setPresetProgress({ done, total }));
      await save();
      setKeyLayout(preset.keyLayout);
      localStorage.setItem('keyLayout', preset.keyLayout);
      setCurrentLayer(0);
      setShowAllLayers(false);
      setUndoStack([]);
      setRedoStack([]);
      setHasUnsaved(false);
      showToast(`已应用“${preset.name}”，原配置已下载备份`, 'success');
    } catch (error) {
      showToast(
        `预设应用未完成：${error instanceof Error ? error.message : String(error)}。请保留刚下载的备份。`
      );
    } finally {
      setApplyingPresetId(null);
      setPresetProgress(null);
    }
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.keymap || !Array.isArray(data.keymap)) throw new Error('未找到键位映射');
        if (data.model && state.model && data.model !== state.model) {
          if (!confirm(`该文件适用于 ${data.model}。导入到当前连接的 ${state.model} 可能导致键位错乱，是否继续？`)) return;
        }
        if (!confirm('导入键位映射（和宏）。您当前的设置将被覆盖。你确定吗？')) return;
        const { info } = state;
        if (!info || !layout) return;
        let count = 0;
        for (let l = 0; l < Math.min(data.keymap.length, info.layers); l++) {
          for (let r = 0; r < info.rows; r++) {
            for (let c = 0; c < info.cols; c++) {
              const kc = data.keymap[l]?.[r]?.[c];
              // 数値以外や範囲外の値が混ざったファイルから守る
              if (typeof kc === 'number' && Number.isInteger(kc) && kc >= 0 && kc <= 0xFFFF) {
                await setKeycode(l, r, c, kc);
                count++;
              }
            }
          }
        }
        if (data.macros && Array.isArray(data.macros)) {
          const imported: MacroSlot[] = Array.from(
            { length: MACRO_SLOT_COUNT },
            (_, i) => (data.macros[i] as MacroSlot) ?? emptyMacroSlot(),
          );
          await setAllMacroSlots(imported);
        }
        if (data.keyLayout === 'US' || data.keyLayout === 'JIS') {
          setKeyLayout(data.keyLayout);
          localStorage.setItem('keyLayout', data.keyLayout);
        }
        setHasUnsaved(false);
        await save();
        showToast(`导入完成，已写入 ${count} 个按键`, 'success');
      } catch (err) {
        showToast(`导入失败：${err instanceof Error ? err.message : String(err)}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetKeymap = async () => {
    if (!confirm('将键位映射恢复为固件默认值。你确定吗？')) return;
    try {
      await resetKeymap();
      showToast('重置键位映射', 'success');
    } catch (e) {
      showToast(`重置失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const handleSave = async () => {
    try {
      await save();
      setHasUnsaved(false);
      setGuideStep(prev => prev === 'save' ? 'trackball' : prev);
      showToast('保存到EEPROM', 'success');
    } catch (e) {
      showToast(`保存失败：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const isConnected = state.connectionState === 'connected';
  const currentCode = selectedKeyIndex !== null ? (layerKeycodes[selectedKeyIndex] ?? 0) : 0;

  // 接続中ファームで使える機能（未接続なら不明＝true扱いでグレーアウトしない）。
  // 通常版＝ジェスチャーあり＋メディアキーあり、LED版＝RGBあり、とセットで判別できる。
  const fwAvail = {
    media:   !isConnected || state.gesture !== null,  // メディアキー（非LED版のみ）
    gesture: !isConnected || state.gesture !== null,  // ジェスチャーキー（非LED版のみ）
    rgb:     !isConnected || state.led !== null,      // RGB系キー（LED版のみ）
  };
  // 加速度: LED版（ジェスチャー非対応）の keyball44/61 のみ無効。39はLED版でも有効。
  const accelAvailable = !isConnected || state.gesture !== null
    || state.model === 'keyball39';
  const compatiblePresets = PRESETS.filter(preset => preset.model === state.model);
  const isApplyingPreset = applyingPresetId !== null;

  return (
    <div className="app">
      {toast && (
        <div className={`toast toast--${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}

      <header className="app-header">
        <img
            className="app-logo"
            src={theme === 'dark' ? '/keyball_link_logo_white.svg' : '/keyball_link_logo_black.svg'}
            alt="Keyball Link"
          />
        <button className="btn btn--ghost theme-toggle" onClick={toggleTheme} title="切换主题">
          {theme === 'dark' ? '☀ 浅色' : '☾ 深色'}
        </button>
        <div className="connection-bar">
          {isConnected ? (
            <>
              <span className="status status--connected">● {state.deviceName}</span>
              <button className="btn btn--ghost" disabled={isApplyingPreset} onClick={disconnect}>断开连接</button>
              <button className="btn btn--ghost" disabled={isApplyingPreset} onClick={handleResetKeymap}>恢复默认</button>
              <button
                className="btn btn--ghost"
                onClick={handleUndo}
                disabled={undoStack.length === 0 || pendingOrder !== null || isApplyingPreset}
                title={undoStack.length === 0 ? '没有可撤销的操作' : '撤销上一次按键修改（Cmd/Ctrl+Z）'}
              >

                ↩ 撤销
              </button>
              <button
                className="btn btn--ghost"
                onClick={handleRedo}
                disabled={redoStack.length === 0 || pendingOrder !== null || isApplyingPreset}
                title={redoStack.length === 0 ? '没有可重做的操作' : '重做已撤销的修改（Cmd/Ctrl+Shift+Z）'}
              >

                ↪ 重做
              </button>
              <button className="btn btn--ghost" onClick={handleExportJSON} title="将键位映射和宏保存到 JSON 文件">导出</button>
              <label className="btn btn--ghost" title="从 JSON 文件加载键位映射和宏" style={{ cursor: 'pointer' }}>

                导入
                <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportJSON} />
              </label>
              <button
                className={`btn btn--primary ${hasUnsaved ? 'btn--unsaved' : ''}`}
                data-guide="save-btn"
                onClick={handleSave}
                disabled={isApplyingPreset}
                title={hasUnsaved ? '有未保存的更改' : '将设置保存到键盘'}
              >
                {hasUnsaved ? '● 保存' : '保存'}
              </button>
            </>
          ) : (
            <>
              {!state.isWebHIDSupported && (
                <span className="status status--error">当前浏览器不支持 WebHID，建议使用 Chrome。</span>
              )}
              {state.connectionState === 'error' && (
                <span className="status status--error">{state.errorMessage}</span>
              )}
              <button
                className="btn btn--primary"
                data-guide="connect-btn"
                onClick={connect}
                disabled={!state.isWebHIDSupported || state.connectionState === 'connecting'}
              >
                {state.connectionState === 'connecting' ? '正在连接...' : '连接键盘'}
              </button>
            </>
          )}
        </div>
      </header>

      {showGuide && (() => {
        // 対象がキーマップタブ内にあるステップで別タブにいるときは、タブへ戻る誘導を出す
        const needsKeymapTab = ['click', 'assign', 'mods', 'layers', 'save', 'trackball'].includes(guideStep);
        const displayStep = needsKeymapTab && activeTab !== 'keymap' ? 'backToKeymap' as const : guideStep;
        return (
          <WelcomeGuide
            step={displayStep}
            onNext={displayStep === 'backToKeymap' ? undefined : advanceGuide}
            onDismiss={() => setShowGuide(false)}
          />
        );
      })()}

      <main className="app-main">
        {state.isLoading ? (
          <div className="placeholder">
            <p className="placeholder-text">正在读取键位映射…</p>
            <p className="placeholder-note">请稍候，读取可能需要几秒钟。</p>
          </div>
        ) : (
          <>
            <div className="tabs">
              <button className={`tab ${activeTab === 'keymap' ? 'tab--active' : ''}`} data-guide="keymap-tab" onClick={() => setActiveTab('keymap')}>键位映射</button>
              <button className={`tab ${activeTab === 'macro' ? 'tab--active' : ''}`} onClick={() => setActiveTab('macro')}>宏</button>
              <button className={`tab ${activeTab === 'settings' ? 'tab--active' : ''}`} onClick={() => setActiveTab('settings')}>高级设置</button>
              <button className={`tab ${activeTab === 'firmware' ? 'tab--active' : ''}`} data-guide="firmware-tab" onClick={() => setActiveTab('firmware')}>固件</button>
              <button className={`tab ${activeTab === 'feedback' ? 'tab--active' : ''}`} onClick={() => setActiveTab('feedback')}>反馈与建议</button>
            </div>

            {activeTab === 'keymap' && !isConnected && (
              <>
                <div className="placeholder">
                  <p className="placeholder-text">请通过 USB 连接键盘，然后点击“连接键盘”。</p>
                  <p className="placeholder-note">需要使用支持 WebHID 的浏览器，例如 Chrome 或 Edge。</p>
                  {!showGuide && (
                    <button
                      className="btn btn--primary"
                      onClick={() => { setShowGuide(true); setGuideStep('flash'); }}
                    >

                      首次使用指南
                    </button>
                  )}
                </div>
              </>
            )}

            {activeTab === 'keymap' && isConnected && !layout && (
              <div className="placeholder">
                <p className="placeholder-text">暂不支持型号 ID {state.info?.model}</p>
                <p className="placeholder-note">目前仅支持 Keyball39、Keyball44 和 Keyball61。</p>
              </div>
            )}

            {activeTab === 'keymap' && isConnected && layout && (
              <div className="keymap-view">
                <CollapsibleCard
                  defaultOpen
                  title={<>预设布局 <span className="settings-unit">选择、备份并应用完整四层键位</span></>}
                >
                  <PresetPanel
                    presets={compatiblePresets}
                    ballSide={ballSide}
                    applyingId={applyingPresetId}
                    progress={presetProgress}
                    onExport={handleExportJSON}
                    onApply={handleApplyPreset}
                  />
                </CollapsibleCard>

                <div className="layer-selector" data-guide="layer-tabs">
                  {Array.from({ length: state.info?.layers ?? 4 }, (_, i) => {
                    const src = pendingOrder ? pendingOrder[i] : i;
                    return (
                      <button
                        key={i}
                        className={`btn btn--layer ${!showAllLayers && state.currentLayer === i ? 'btn--layer-active' : ''} ${dragLayer === i ? 'btn--layer-dragging' : ''}`}
                        disabled={isApplyingPreset}
                        draggable
                        onDragStart={() => setDragLayer(i)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => { if (dragLayer !== null) reorderTabs(dragLayer, i); setDragLayer(null); }}
                        onDragEnd={() => setDragLayer(null)}
                        onClick={() => { setShowAllLayers(false); setCurrentLayer(i); setSelectedKeyIndex(null); }}
                        title={pendingOrder && src !== i ? `原第 ${src} 层，可拖动排序` : '可拖动重新排序'}
                      >
                        Layer {i}{pendingOrder && src !== i ? ` ←${src}` : ''}
                      </button>
                    );
                  })}
                  <button
                    className={`btn btn--layer ${showAllLayers ? 'btn--layer-active' : ''}`}
                    disabled={isApplyingPreset}
                    onClick={() => { setShowAllLayers(true); setSelectedKeyIndex(null); }}
                    title="并排显示所有层，方便比较同一位置的按键"
                  >

                    所有层
                  </button>
                  <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-dim)' }}>

                    球位：
                    <button className={`btn btn--small btn--layer ${ballSide === 'left' ? 'btn--layer-active' : ''}`} disabled={isApplyingPreset} onClick={() => handleBallSide('left')}>左侧</button>
                    <button className={`btn btn--small btn--layer ${ballSide === 'right' ? 'btn--layer-active' : ''}`} disabled={isApplyingPreset} onClick={() => handleBallSide('right')}>右侧</button>
                  </span>
                </div>

                {pendingOrder && (
                  <div className="reorder-bar">
                    <span>🔀 正在预览层排序。点击“保存”确认，切换层按键的编号也会自动调整。</span>
                    <button className="btn btn--primary btn--small" disabled={savingReorder} onClick={handleSaveReorder} style={{ marginLeft: 'auto' }}>
                      {savingReorder ? '保存...' : '保存'}
                    </button>
                    <button className="btn btn--ghost btn--small" disabled={savingReorder} onClick={() => { setPendingOrder(null); setSelectedKeyIndex(null); }}>

                      取消
                    </button>
                  </div>
                )}

                {showAllLayers ? (
                  <div className="all-layers-view">
                    {Array.from({ length: state.info?.layers ?? 4 }, (_, li) => {
                      const codes = layout.map(k => displayKeymap[li]?.[k.row]?.[k.col] ?? 0);
                      return (
                        <div key={li} className="all-layers-item">
                          <div className="all-layers-label">Layer {li}</div>
                          <div className="layout-scroll">
                            <KeyboardLayout
                              layout={layout}
                              keycodes={codes}
                              selectedIndex={null}
                              ballSide={ballSide}
                              keyLayout={keyLayout}
                              onKeyClick={(index) => { setShowAllLayers(false); setCurrentLayer(li); setSelectedKeyIndex(index); }}
                              onKeyDrop={() => {}}
                              showDescBar={false}
                              splitGapPx={keymapSplitGap}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <p style={{ fontSize: 12, color: 'var(--text-dim)', textAlign: 'center', marginTop: 6 }}>

                      点击按键即可进入对应层并进行编辑
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="layout-scroll" data-guide="keyboard">
                      <KeyboardLayout
                        layout={layout}
                        keycodes={layerKeycodes}
                        selectedIndex={selectedKeyIndex}
                        ballSide={ballSide}
                        keyLayout={keyLayout}
                        onKeyClick={handleKeyClick}
                        onKeyDrop={handleKeyDrop}
                        splitGapPx={keymapSplitGap}
                      />
                    </div>

                  </>
                )}

                {state.trackball && (
                  <div data-guide="trackball-card">
                  <CollapsibleCard title="轨迹球设置">
                    <TrackballSettings
                      config={state.trackball}
                      onChange={handleTrackballChange}
                      onSave={handleSave}
                      scrollInvertV={state.kbSettings.scrollInvertV}
                      scrollInvertH={state.kbSettings.scrollInvertH}
                      onScrollInvertChange={(v, h) => handleKbSettingsChange({ ...state.kbSettings, scrollInvertV: v, scrollInvertH: h })}
                      accelAvailable={accelAvailable}
                    />
                  </CollapsibleCard>
                  </div>
                )}
                {/* LED設定。LED対応版（state.led あり）は操作可、通常版は表示はするがグレーアウト。 */}
                {isConnected && (
                  <CollapsibleCard title="LED 设置">
                    {state.led ? (
                      <LEDSettings config={state.led} onChange={handleLedChange} onSave={handleSave} />
                    ) : (
                      <p className="settings-desc" style={{ color: 'var(--red)' }}>

                        ⚠ 标准版固件不支持 LED。刷写 LED 版固件后即可设置。
                      </p>
                    )}
                  </CollapsibleCard>
                )}

                <KeyPalette keyLayout={keyLayout} avail={fwAvail} />
              </div>
            )}

            {activeTab === 'macro' && (
              <MacroEditor
                slots={state.macroSlots}
                keyLayout={keyLayout}
                isConnected={isConnected}
                onSave={handleMacroSave}
              />
            )}

            {activeTab === 'firmware' && (
              <FirmwareFlasher detectedModel={state.model} isHIDConnected={isConnected} onReboot={reboot} />
            )}

            {activeTab === 'feedback' && <FeedbackTab />}

            {activeTab === 'settings' && (
              <SettingsTab
                settings={state.kbSettings}
                isConnected={isConnected}
                model={state.model}
                onChange={handleKbSettingsChange}
                gesture={state.gesture}
                onGestureChange={handleGestureChange}
                keyLayout={keyLayout}
                onKeyLayoutChange={layout => {
                  setKeyLayout(layout);
                  localStorage.setItem('keyLayout', layout);
                }}
              >
                {isConnected && layout && (
                  <CollapsibleCard title={<>测试矩阵 <span className="settings-unit">检查按键是否正确响应</span></>}>
                    <MatrixTestPanel layout={layout} ballSide={ballSide} onGetMatrix={getMatrixState} splitGapPx={matrixSplitGap} />
                  </CollapsibleCard>
                )}
              </SettingsTab>
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <span>Keyball Link v{__APP_VERSION__}</span>
        {isConnected && (
          <span>
            {' '}·固件：{' '}
            {state.firmwareVersion ? (
              <>
                {formatVersion(state.firmwareVersion)}
                {isOlderVersion(state.firmwareVersion, LATEST_FW_VERSION) && (
                  <span className="app-footer__warn">

                    （有新版本 {formatVersion(LATEST_FW_VERSION)}，可在“固件”页面更新）
                  </span>
                )}
              </>
            ) : (
              <span className="app-footer__warn">无版本信息（可能是旧版本，建议更新）</span>
            )}
          </span>
        )}
      </footer>

      {selectedKeyIndex !== null && layout && !pendingOrder && (
        <KeyConfigModal
          keyIndex={selectedKeyIndex}
          currentCode={currentCode}
          keyLayout={keyLayout}
          avail={fwAvail}
          onSelect={handleModalSelect}
          onClose={() => setSelectedKeyIndex(null)}
        />
      )}
    </div>
  );
}
