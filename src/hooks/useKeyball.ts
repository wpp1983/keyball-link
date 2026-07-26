import { useState, useCallback, useRef, useEffect } from 'react';
import { KeyballHID, isWebHIDSupported } from '../lib/hid';
import type { KeyboardInfo, TrackballConfig, LedConfig, TdSlot, KbSettings, MacroSlot, GestureConfig, FirmwareVersion } from '../lib/protocol';
import { KB_SETTINGS_DEFAULT, MACRO_SLOT_COUNT, emptyMacroSlot, encodeMacroBuffer } from '../lib/protocol';
import type { ModelKey } from '../layouts';
import type { Preset } from '../lib/presets';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface KeyballState {
  connectionState: ConnectionState;
  errorMessage: string;
  deviceName: string;
  info: KeyboardInfo | null;
  model: ModelKey | null;
  keymap: number[][][];
  trackball: TrackballConfig | null;
  led: LedConfig | null;
  tdSlots: TdSlot[];
  kbSettings: KbSettings;
  gesture: GestureConfig | null;  // null = このファームはジェスチャー非対応
  firmwareVersion: FirmwareVersion | null;  // null = バージョン情報非対応の旧ファーム
  macroSlots: MacroSlot[];
  currentLayer: number;
  isLoading: boolean;
  isWebHIDSupported: boolean;
}

const MODEL_MAP: Record<number, ModelKey> = {
  39:  'keyball39',
  44:  'keyball44',
  61:  'keyball61',
};

export function useKeyball() {
  const hid = useRef(new KeyballHID());

  const [state, setState] = useState<KeyballState>({
    connectionState: 'disconnected',
    errorMessage: '',
    deviceName: '',
    info: null,
    model: null,
    keymap: [],
    trackball: null,
    led: null,
    tdSlots: [],
    kbSettings: KB_SETTINGS_DEFAULT,
    gesture: null,
    firmwareVersion: null,
    macroSlots: Array.from({ length: MACRO_SLOT_COUNT }, emptyMacroSlot),
    currentLayer: 0,
    isLoading: false,
    isWebHIDSupported: isWebHIDSupported(),
  });

  // 物理切断（ケーブル抜き差し等）を検知して接続前の状態に戻す
  useEffect(() => {
    hid.current.onDisconnect = () => {
      setState(prev => ({
        ...prev,
        connectionState: 'disconnected',
        deviceName: '',
        info: null,
        model: null,
        keymap: [],
        trackball: null,
        led: null,
      }));
    };
  }, []);

  const setPartial = (patch: Partial<KeyballState>) =>
    setState(prev => ({ ...prev, ...patch }));

  const connect = useCallback(async () => {
    setPartial({ connectionState: 'connecting', errorMessage: '', isLoading: true });
    try {
      await hid.current.connect();
      const info = await hid.current.getInfo();
      const model = MODEL_MAP[info.model] ?? null;
      const keymap = await hid.current.getFullKeymap(info.layers, info.rows, info.cols);
      const trackball = await hid.current.getTrackball();
      let led = null;
      try { led = await hid.current.getLed(); } catch { /* 旧FWは非対応 */ }
      let tdSlots: TdSlot[] = [];
      try { tdSlots = await hid.current.getAllTdSlots(); } catch { /* 旧FWは非対応 */ }
      let kbSettings: KbSettings = KB_SETTINGS_DEFAULT;
      try { kbSettings = await hid.current.getSettings(); } catch { /* 旧FWは非対応 */ }
      let macroSlots: MacroSlot[] = Array.from({ length: MACRO_SLOT_COUNT }, emptyMacroSlot);
      try { macroSlots = await hid.current.getAllMacroSlots(); } catch { /* 旧FWは非対応 */ }
      let gesture: GestureConfig | null = null;
      try { gesture = await hid.current.getGesture(); } catch { /* ジェスチャー非対応FW */ }
      let firmwareVersion: FirmwareVersion | null = null;
      try { firmwareVersion = await hid.current.getVersion(); } catch { /* バージョン情報非対応の旧FW */ }
      setPartial({
        connectionState: 'connected',
        deviceName: hid.current.deviceName,
        info,
        model,
        keymap,
        trackball,
        led,
        tdSlots,
        kbSettings,
        macroSlots,
        gesture,
        firmwareVersion,
        isLoading: false,
      });
    } catch (e) {
      setPartial({
        connectionState: 'error',
        errorMessage: e instanceof Error ? e.message : String(e),
        isLoading: false,
      });
    }
  }, []);

  const disconnect = useCallback(async () => {
    await hid.current.disconnect();
    setPartial({
      connectionState: 'disconnected',
      deviceName: '',
      info: null,
      model: null,
      keymap: [],
      trackball: null,
    });
  }, []);

  const setKeycode = useCallback(async (layer: number, row: number, col: number, keycode: number) => {
    await hid.current.setKeycode(layer, row, col, keycode);
    setState(prev => {
      const keymap = prev.keymap.map(l => l.map(r => [...r]));
      if (keymap[layer]?.[row]) keymap[layer][row][col] = keycode;
      return { ...prev, keymap };
    });
  }, []);

  const setTrackball = useCallback(async (cfg: TrackballConfig) => {
    await hid.current.setTrackball(cfg);
    setPartial({ trackball: cfg });
  }, []);

  const setLed = useCallback(async (cfg: LedConfig) => {
    await hid.current.setLed(cfg);
    setPartial({ led: cfg });
  }, []);

  const setMacroSlot = useCallback(async (idx: number, slot: MacroSlot, allSlots: MacroSlot[]) => {
    const updated = allSlots.map((s, i) => i === idx ? slot : s);
    await hid.current.writeMacroBuffer(encodeMacroBuffer(updated));
    setState(prev => {
      const macroSlots = [...prev.macroSlots];
      macroSlots[idx] = slot;
      return { ...prev, macroSlots };
    });
  }, []);

  const setAllMacroSlots = useCallback(async (slots: MacroSlot[]) => {
    await hid.current.writeMacroBuffer(encodeMacroBuffer(slots));
    setState(prev => ({ ...prev, macroSlots: slots }));
  }, []);

  const setTdSlot = useCallback(async (idx: number, slot: TdSlot) => {
    await hid.current.setTdSlot(idx, slot);
    setState(prev => {
      const tdSlots = [...prev.tdSlots];
      tdSlots[idx] = slot;
      return { ...prev, tdSlots };
    });
  }, []);

  const setKbSettings = useCallback(async (s: KbSettings) => {
    await hid.current.setSettings(s);
    setPartial({ kbSettings: s });
  }, []);

  const setGesture = useCallback(async (g: GestureConfig) => {
    await hid.current.setGesture(g);
    setPartial({ gesture: g });
  }, []);

  const save = useCallback(async () => {
    await hid.current.save();
  }, []);

  const resetKeymap = useCallback(async () => {
    await hid.current.resetKeymap();
    // EEPROM再初期化後にキーマップを再読み込み
    const info = await hid.current.getInfo();
    const keymap = await hid.current.getFullKeymap(info.layers, info.rows, info.cols);
    setPartial({ keymap });
  }, []);

  const reboot = useCallback(async () => {
    await hid.current.reboot();
    await hid.current.disconnect();
    setPartial({ connectionState: 'disconnected', deviceName: '', info: null, model: null, keymap: [], trackball: null });
  }, []);

  const setCurrentLayer = useCallback((layer: number) => {
    setPartial({ currentLayer: layer });
  }, []);

  const testLed = useCallback(async (index: number) => {
    await hid.current.testLed(index);
  }, []);

  const getMatrixState = useCallback(async () => {
    return hid.current.getMatrixState();
  }, []);

  const loadPreset = useCallback(async (
    preset: Preset,
    onProgress?: (done: number, total: number) => void,
  ) => {
    const info = await hid.current.getInfo();
    const model = MODEL_MAP[info.model] ?? null;
    if (preset.model !== model) {
      throw new Error(`预设适用于 ${preset.model}，当前连接的是 ${model ?? `型号 ${info.model}`}`);
    }
    if (info.layers < preset.layers.length) {
      throw new Error(`当前固件只有 ${info.layers} 层，预设需要 ${preset.layers.length} 层`);
    }

    const entries: Array<{ layer: number; row: number; col: number; kc: number }> = [];

    for (let layer = 0; layer < preset.layers.length; layer++) {
      const layerMap = preset.layers[layer];
      for (const rowStr of Object.keys(layerMap)) {
        const row = Number(rowStr);
        if (!Number.isInteger(row) || row < 0 || row >= info.rows) {
          throw new Error(`预设包含超出当前固件矩阵的行：${rowStr}`);
        }
        for (const colStr of Object.keys(layerMap[row])) {
          const col = Number(colStr);
          if (!Number.isInteger(col) || col < 0 || col >= info.cols) {
            throw new Error(`预设包含超出当前固件矩阵的列：${colStr}`);
          }
          const kc = layerMap[row][col];
          if (state.keymap[layer]?.[row]?.[col] !== kc) {
            entries.push({ layer, row, col, kc });
          }
        }
      }
    }

    onProgress?.(0, entries.length);
    const written: typeof entries = [];
    const applyWrittenToState = (applied: typeof entries) => {
      setState(prev => {
        const keymap = prev.keymap.map(layer => layer.map(row => [...row]));
        for (const { layer, row, col, kc } of applied) {
          if (keymap[layer]?.[row]) keymap[layer][row][col] = kc;
        }
        return { ...prev, keymap };
      });
    };

    try {
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        await hid.current.setKeycode(entry.layer, entry.row, entry.col, entry.kc);
        written.push(entry);
        onProgress?.(i + 1, entries.length);
      }
    } catch (error) {
      try {
        const keymap = await hid.current.getFullKeymap(info.layers, info.rows, info.cols);
        setPartial({ keymap });
      } catch {
        // 设备已断开时无法重新读取，至少同步已确认写入成功的按键。
        applyWrittenToState(written);
      }
      throw error;
    }

    applyWrittenToState(written);
  }, [state.keymap]);

  // 指定キーマップをデバイスに書き込む（現在値と違うセルだけ書く）。レイヤー並べ替えの保存に使う。
  const writeFullKeymap = useCallback(async (
    target: number[][][],
    onProgress?: (done: number, total: number) => void,
  ) => {
    const info = await hid.current.getInfo();
    const total = info.layers * info.rows * info.cols;
    let done = 0;
    for (let l = 0; l < info.layers; l++) {
      for (let row = 0; row < info.rows; row++) {
        for (let col = 0; col < info.cols; col++) {
          const want = target[l]?.[row]?.[col] ?? 0;
          const cur  = await hid.current.getKeycode(l, row, col);
          if (cur !== want) await hid.current.setKeycode(l, row, col, want);
          onProgress?.(++done, total);
        }
      }
    }
    const keymap = await hid.current.getFullKeymap(info.layers, info.rows, info.cols);
    setPartial({ keymap });
  }, []);

  return { state, connect, disconnect, setKeycode, setTrackball, setLed, setTdSlot, setMacroSlot, setAllMacroSlots, setKbSettings, setGesture, save, reboot, resetKeymap, setCurrentLayer, testLed, getMatrixState, loadPreset, writeFullKeymap };
}
