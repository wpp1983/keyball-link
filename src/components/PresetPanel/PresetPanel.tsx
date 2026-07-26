import { useMemo, useState } from 'react';
import type { Preset } from '../../lib/presets';

interface PresetProgress {
  done: number;
  total: number;
}

interface PresetPanelProps {
  presets: Preset[];
  ballSide: 'left' | 'right';
  applyingId: string | null;
  progress: PresetProgress | null;
  onExport: () => void;
  onApply: (preset: Preset) => void;
}

export function PresetPanel({
  presets,
  ballSide,
  applyingId,
  progress,
  onExport,
  onApply,
}: PresetPanelProps) {
  const [selectedId, setSelectedId] = useState(presets[0]?.id ?? '');
  const effectiveSelectedId = presets.some(preset => preset.id === selectedId)
    ? selectedId
    : (presets[0]?.id ?? '');

  const selected = useMemo(
    () => presets.find(preset => preset.id === effectiveSelectedId) ?? null,
    [presets, effectiveSelectedId],
  );

  if (!selected) {
    return (
      <div className="preset-panel preset-panel--empty">
        当前型号暂时没有可用预设。你仍然可以手动编辑键位或导入 JSON。
      </div>
    );
  }

  const sideCompatible = selected.ballSide === 'either' || selected.ballSide === ballSide;
  const applying = applyingId === selected.id;
  const busy = applyingId !== null;
  const sideName = selected.ballSide === 'either'
    ? '左右球通用'
    : `${selected.ballSide === 'right' ? '右' : '左'}球`;

  return (
    <div className="preset-panel">
      <div className="preset-toolbar">
        <label className="preset-field">
          <span className="preset-field__label">可用预设</span>
          <select
            className="preset-select"
            value={selected.id}
            disabled={busy}
            onChange={event => setSelectedId(event.target.value)}
          >
            {presets.map(preset => (
              <option key={preset.id} value={preset.id}>{preset.name}</option>
            ))}
          </select>
        </label>

        <div className="preset-badges" aria-label="预设兼容信息">
          <span className="preset-badge">{selected.model.replace('keyball', 'Keyball')}</span>
          <span className="preset-badge preset-badge--accent">{selected.keyLayout}</span>
          <span className={`preset-badge ${sideCompatible ? '' : 'preset-badge--warning'}`}>{sideName}</span>
        </div>
      </div>

      <div className="preset-summary">
        <div>
          <h3>{selected.name}</h3>
          <p>{selected.description}</p>
        </div>
        {selected.sourceUrl && (
          <a href={selected.sourceUrl} target="_blank" rel="noreferrer">
            {selected.sourceLabel ?? '查看来源'}
          </a>
        )}
      </div>

      <div className="preset-layers" aria-label="预设层说明">
        {selected.layerSummaries.map((summary, index) => (
          <div className="preset-layer" key={`${selected.id}-${index}`}>
            <span>Layer {index}</span>
            <strong>{summary}</strong>
          </div>
        ))}
      </div>

      {!sideCompatible && (
        <p className="preset-notice preset-notice--warning">
          当前网页选择的是{ballSide === 'right' ? '右' : '左'}球，但此预设面向{sideName}。请先切换球位，避免拇指区按键落在轨迹球占用位置。
        </p>
      )}

      <p className="preset-notice">
        应用时会先自动下载当前键位与宏的 JSON 备份，然后覆盖四层键位。宏、轨迹球参数和高级设置不会被修改。
      </p>

      {applying && progress && (
        <div className="preset-progress" aria-live="polite">
          <progress value={progress.done} max={Math.max(progress.total, 1)} />
          <span>正在写入 {progress.done} / {progress.total}</span>
        </div>
      )}

      <div className="preset-actions">
        <button className="btn btn--ghost" disabled={busy} onClick={onExport}>
          单独导出备份
        </button>
        <button
          className="btn btn--primary"
          disabled={busy || !sideCompatible}
          onClick={() => onApply(selected)}
        >
          {applying ? '正在应用...' : `应用“${selected.name}”`}
        </button>
      </div>
    </div>
  );
}
