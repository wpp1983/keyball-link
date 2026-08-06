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
const KEYBALL61_TEST_FIRMWARE = '/firmware/keyball_keyball61_test_v1.3.2.hex';
const MODEL_LABELS: Record<ModelKey, string> = {
  keyball39: 'Keyball39',
  keyball44: 'Keyball44',
  keyball61: 'Keyball61',
};

type FirmwareMode = 'daily' | 'hardware-test';
type FirmwareSource = 'builtin' | 'file';
type Phase = 'idle' | 'port' | 'flashing' | 'done' | 'error';

interface FirmwareFlasherProps {
  detectedModel: ModelKey | null;
  isHIDConnected: boolean;
  onReboot: () => Promise<void>;
}

export function FirmwareFlasher({ detectedModel, isHIDConnected, onReboot }: FirmwareFlasherProps) {
  const [mode, setMode] = useState<FirmwareMode>('daily');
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
  const isHardwareTest = mode === 'hardware-test';
  const hasModelMismatch = isHardwareTest && detectedModel !== null && detectedModel !== 'keyball61';

  const loadFirmware = async (): Promise<Uint8Array> => {
    if (isHardwareTest) {
      const res = await fetch(KEYBALL61_TEST_FIRMWARE);
      if (!res.ok) throw new Error(`测试固件获取失败：${res.status}`);
      return parseIntelHex(await res.text());
    }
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
      setMessage(isHardwareTest
        ? '测试固件写入完成，键盘将重新启动。请观察 LED 是否按红、绿、蓝循环，并逐个测试按键。'
        : '固件写入完成，键盘将重新启动。');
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

  const changeMode = (nextMode: FirmwareMode) => {
    if (isWorking || nextMode === mode) return;
    reset();
    setMode(nextMode);
    if (nextMode === 'hardware-test') {
      setSource('builtin');
      setSelectedModel('keyball61');
    }
  };

  const canFlash = supported && phase === 'idle' &&
    !hasModelMismatch &&
    (isHardwareTest || source === 'builtin' || customFile !== null);
  const isWorking = phase === 'port' || phase === 'flashing';

  return (
    <div className="firmware-flasher">
      <h3 className="settings-title">固件刷写</h3>

      <div className="firmware-mode-picker" aria-label="选择固件用途">
        <button
          type="button"
          className={`firmware-mode-option ${mode === 'daily' ? 'firmware-mode-option--active' : ''}`}
          onClick={() => changeMode('daily')}
          disabled={isWorking}
          aria-pressed={mode === 'daily'}
        >
          <span className="firmware-mode-option__eyebrow">日常使用</span>
          <strong>配置固件</strong>
          <span>支持工具箱连接、键位设置和日常功能</span>
        </button>
        <button
          type="button"
          className={`firmware-mode-option firmware-mode-option--test ${isHardwareTest ? 'firmware-mode-option--active' : ''}`}
          onClick={() => changeMode('hardware-test')}
          disabled={isWorking}
          aria-pressed={isHardwareTest}
        >
          <span className="firmware-mode-option__eyebrow">硬件排查</span>
          <strong>Keyball61 测试固件</strong>
          <span>循环测试 RGB LED，并提供易于检查的按键布局</span>
        </button>
      </div>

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

      {isHardwareTest ? (
        <section className="hardware-test-panel" aria-labelledby="hardware-test-title">
          <div className="hardware-test-panel__header">
            <div>
              <span className="hardware-test-panel__kicker">官方 Keyball v1.3.2</span>
              <h4 id="hardware-test-title">焊接与 LED 测试</h4>
            </div>
            <a
              href="https://github.com/Yowkees/keyball/releases/tag/v1.3.2"
              target="_blank"
              rel="noreferrer"
              className="hardware-test-panel__source"
            >
              查看官方来源
            </a>
          </div>

          <div className="led-test-sequence" aria-label="LED 将依次显示红色、绿色和蓝色">
            <span className="led-test-chip led-test-chip--red">红</span>
            <span className="led-test-arrow" aria-hidden="true">→</span>
            <span className="led-test-chip led-test-chip--green">绿</span>
            <span className="led-test-arrow" aria-hidden="true">→</span>
            <span className="led-test-chip led-test-chip--blue">蓝</span>
            <span className="led-test-loop">循环</span>
          </div>

          <ul className="hardware-test-checklist">
            <li>全部 LED 连续变色，说明 RGB 通道和串联数据链路基本正常。</li>
            <li>从某一颗开始后续全部熄灭，检查第一颗不亮的 LED，以及前一颗的 DOUT 焊点。</li>
            <li>测试固件不支持 Remap、VIA 和本工具箱配置，完成测试后请切回“日常使用”并刷回配置固件。</li>
          </ul>
        </section>
      ) : (
        <details className="flash-alert flash-alert--warn flash-alert--collapsible">
          <summary>从官方固件切换前请先阅读</summary>
          <p>

            刷写后不会继承现有键位设置。<br />
            请先使用 <strong>Remap</strong> 等工具备份当前键位映射。
          </p>
        </details>
      )}

      {/* Step 1 */}
      <div className="flash-step">
        <span className="flash-step-num">1</span>
        <div className="flash-step-body">
          <p className="flash-step-label">{isHardwareTest ? '确认测试对象' : '选择固件'}</p>

          {isHardwareTest ? (
            <>
              <div className="test-firmware-target">
                <span className="test-firmware-target__model">Keyball61</span>
                <span className="test-firmware-target__file">keyball_keyball61_test_v1.3.2.hex</span>
              </div>
              {hasModelMismatch && (
                <div className="flash-alert flash-alert--error">
                  当前连接的是 <strong>{MODEL_LABELS[detectedModel!]}</strong>，测试固件仅适用于 Keyball61，已阻止刷写。
                </div>
              )}
              {!detectedModel && (
                <p className="test-firmware-target__note">
                  当前未连接可识别的键盘。继续前请确认主板型号确实是 Keyball61。
                </p>
              )}
            </>
          ) : (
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
          )}

          {!isHardwareTest && source === 'builtin' && (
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

          {!isHardwareTest && source === 'builtin' && BUILTIN_FIRMWARE_LED[selectedModel] && (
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

          {!isHardwareTest && source === 'file' && (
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

            {isHardwareTest ? '刷入 Keyball61 测试固件' : '写入固件'}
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
