import { useState, useRef } from 'react';
import { AVR109, isWebSerialSupported } from '../../lib/avr109';
import { parseIntelHex } from '../../lib/ihex';
import type { ModelKey } from '../../layouts';

const BUILTIN_FIRMWARE: Record<ModelKey, string> = {
  keyball39: '/firmware/keyball_keyball39_web_configurator.hex',
  keyball44: '/firmware/keyball_keyball44_web_configurator.hex',
  keyball61: '/firmware/keyball_keyball61_web_configurator.hex',
};
// LED版（全機種）。LED有効・メディアキー無効・per-key/ジェスチャー削減の最小機能版
const BUILTIN_FIRMWARE_LED: Partial<Record<ModelKey, string>> = {
  keyball39: '/firmware/keyball_keyball39_web_configurator_led.hex',
  keyball44: '/firmware/keyball_keyball44_web_configurator_led.hex',
  keyball61: '/firmware/keyball_keyball61_web_configurator_led.hex',
};
const MODEL_LABELS: Record<ModelKey, string> = {
  keyball39: 'Keyball39',
  keyball44: 'Keyball44',
  keyball61: 'Keyball61',
};

type FirmwareSource = 'builtin' | 'file';
type Phase = 'idle' | 'port' | 'flashing' | 'done' | 'error';

interface FirmwareFlasherProps {
  detectedModel: ModelKey | null;
  isHIDConnected: boolean;
  onReboot: () => Promise<void>;
}

export function FirmwareFlasher({ detectedModel, isHIDConnected, onReboot }: FirmwareFlasherProps) {
  const [source, setSource] = useState<FirmwareSource>('builtin');
  const [selectedModel, setSelectedModel] = useState<ModelKey>(detectedModel ?? 'keyball39');
  const [ledVersion, setLedVersion] = useState(false);
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const firmwareRef = useRef<Uint8Array | null>(null);

  const supported = isWebSerialSupported();

  const loadFirmware = async (): Promise<Uint8Array> => {
    if (source === 'builtin') {
      const ledPath = BUILTIN_FIRMWARE_LED[selectedModel];
      const path = ledVersion && ledPath ? ledPath : BUILTIN_FIRMWARE[selectedModel];
      const res = await fetch(path);
      if (!res.ok) throw new Error(`固件获取失败：${res.status}`);
      return parseIntelHex(await res.text());
    }
    if (!customFile) throw new Error('未选择文件');
    return parseIntelHex(await customFile.text());
  };

  const handleFlash = async () => {
    setProgress(0);
    setMessage('');

    try {
      setMessage('正在加载固件...');
      firmwareRef.current = await loadFirmware();

      if (isHIDConnected) {
        setMessage('正在切换到引导加载程序模式...');
        await onReboot();
        // ブートローダーが起動するまで1.5秒待つ
        await new Promise(r => setTimeout(r, 1500));
      }

      await openPortAndFlash();
    } catch (e) {
      setPhase('error');
      setMessage(e instanceof Error ? e.message : String(e));
    }
  };

  const openPortAndFlash = async () => {
    if (!('serial' in navigator)) {
      setPhase('error');
      setMessage('当前浏览器不支持 Web Serial，无法刷写固件。请使用 Chrome 或 Edge。');
      return;
    }
    setPhase('port');
    setMessage('请选择串口（选择“ProMicro 5V”）');

    let port: SerialPort;
    try {
      port = await navigator.serial.requestPort();
    } catch {
      setPhase('idle');
      setMessage('端口选择已取消。');
      return;
    }

    setPhase('flashing');
    const flasher = new AVR109(port);
    try {
      setMessage('正在连接到端口...');
      await flasher.open();
      await flasher.flash(firmwareRef.current!, (pct, msg) => {
        setProgress(pct);
        setMessage(msg);
      });
      setPhase('done');
      setMessage('固件写入完成，键盘将重新启动。');
    } catch (e) {
      setPhase('error');
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      await flasher.close();
    }
  };

  const reset = () => {
    setPhase('idle');
    setProgress(0);
    setMessage('');
    setCustomFile(null);
    firmwareRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const canFlash = supported && phase === 'idle' &&
    (source === 'builtin' || customFile !== null);
  const isWorking = phase === 'port' || phase === 'flashing';

  return (
    <div className="firmware-flasher">
      <h3 className="settings-title">固件刷写</h3>

      {!supported && (
        <div className="flash-alert flash-alert--warn">

          当前浏览器不支持 Web Serial API，请使用 Chrome 或 Edge。
        </div>
      )}

      {supported && !isHIDConnected && (
        <details className="flash-alert flash-alert--warn flash-alert--collapsible">
          <summary>浏览器刷写失败时，可使用 QMK Toolbox</summary>
          <p>

            某些系统环境可能无法直接从浏览器刷写。<br />
            如果刷写失败，请使用 <strong>QMK Toolbox</strong> 完成首次刷写。<br />
            首次刷写完成后，连接键盘并点击“写入固件”，即可自动进入引导加载程序。
          </p>
        </details>
      )}

      <details className="flash-alert flash-alert--warn flash-alert--collapsible">
        <summary>从官方固件切换前请先阅读</summary>
        <p>

          刷写后不会继承现有键位设置。<br />
          请先使用 <strong>Remap</strong> 等工具备份当前键位映射。
        </p>
      </details>

      {/* Step 1 */}
      <div className="flash-step">
        <span className="flash-step-num">1</span>
        <div className="flash-step-body">
          <p className="flash-step-label">选择固件</p>
          <div className="fw-source-tabs">
            <button className={`fw-source-tab ${source === 'builtin' ? 'fw-source-tab--active' : ''}`}
              onClick={() => setSource('builtin')} disabled={isWorking}>

              内置固件
            </button>
            <button className={`fw-source-tab ${source === 'file' ? 'fw-source-tab--active' : ''}`}
              onClick={() => setSource('file')} disabled={isWorking}>

              选择 .hex 文件
            </button>
          </div>

          {source === 'builtin' && (
            <div className="model-selector">
              {(Object.keys(BUILTIN_FIRMWARE) as ModelKey[]).map(model => (
                <button key={model}
                  className={`btn btn--layer ${selectedModel === model ? 'btn--layer-active' : ''}`}
                  onClick={() => setSelectedModel(model)} disabled={isWorking}>
                  {MODEL_LABELS[model]}
                </button>
              ))}
              {detectedModel && (
                <span className="detected-model">
                  {detectedModel === selectedModel ? '✓ 与当前连接设备一致' : `⚠ 当前连接：${MODEL_LABELS[detectedModel]}`}
                </span>
              )}
            </div>
          )}

          {source === 'builtin' && BUILTIN_FIRMWARE_LED[selectedModel] && (
            <div className="version-selector" style={{ marginTop: 12 }}>
              <p className="flash-step-label" style={{ marginBottom: 6 }}>

                固件版本，受芯片容量限制分为两种
              </p>
              <div className="fw-source-tabs">
                <button className={`fw-source-tab ${!ledVersion ? 'fw-source-tab--active' : ''}`}
                  onClick={() => setLedVersion(false)} disabled={isWorking}>

                  标准版（支持媒体键，无 LED）
                </button>
                <button className={`fw-source-tab ${ledVersion ? 'fw-source-tab--active' : ''}`}
                  onClick={() => setLedVersion(true)} disabled={isWorking}>

                  LED 版（支持 LED，无媒体键）
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 6, lineHeight: 1.6 }}>
                {ledVersion
                  ? '支持 LED 灯效，但不支持媒体键、手势、按键级高级设置和轨迹球加速。'
                  : '支持媒体键、手势和按键级高级设置，但不支持 LED 灯效。'}
              </p>
            </div>
          )}

          {source === 'file' && (
            <>
              <input ref={fileInputRef} type="file" accept=".hex" className="file-input"
                onChange={e => { setCustomFile(e.target.files?.[0] ?? null); setPhase('idle'); }}
                disabled={isWorking} />
              {customFile && <p className="flash-file-name">✓ {customFile.name}</p>}
            </>
          )}
        </div>
      </div>

      {/* Step 2 */}
      <div className="flash-step">
        <span className="flash-step-num">2</span>
        <div className="flash-step-body">
          {isHIDConnected ? (
            <p className="flash-step-label">点击“写入固件”后，键盘会自动进入引导加载程序。</p>
          ) : (
            <div className="flash-alert flash-alert--info" style={{ marginTop: 0 }}>

              💡 点击“写入固件”打开端口选择对话框。<br />
              {'　　'}对话框打开后，<strong>快速按两次重置按钮</strong>。<br />
              {'　　'}当列表中出现“ProMicro 5V”时，选择它开始写入。
            </div>
          )}

          <button className="btn btn--primary" onClick={handleFlash} disabled={!canFlash}>

            写入固件
          </button>
        </div>
      </div>

      {/* メッセージ */}
      {message && (
        <div className={`flash-alert ${
          phase === 'error' ? 'flash-alert--error' :
          phase === 'done'  ? 'flash-alert--done'  : 'flash-alert--info'
        }`} style={{ whiteSpace: 'pre-wrap' }}>
          {message}
        </div>
      )}

      {/* プログレスバー */}
      {phase === 'flashing' && progress > 0 && (
        <div className="flash-progress-wrap">
          <div className="flash-progress-bar" style={{ width: `${progress}%` }} />
          <span className="flash-progress-label">{progress}%</span>
        </div>
      )}

      {(phase === 'done' || phase === 'error') && (
        <button className="btn btn--ghost btn--small" onClick={reset} style={{ marginTop: 8 }}>

          重新刷写
        </button>
      )}
    </div>
  );
}
