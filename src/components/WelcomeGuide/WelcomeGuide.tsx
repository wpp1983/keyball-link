import { useEffect, useState, type CSSProperties } from 'react';

export type GuideStep =
  | 'flash' | 'connect' | 'click' | 'assign'
  | 'mods' | 'layers' | 'save' | 'trackball' | 'done'
  | 'backToKeymap';  // キーマップタブ以外にいるときの誘導（擬似ステップ）

interface WelcomeGuideProps {
  step: GuideStep;
  onDismiss: () => void;
  onNext?: () => void;  // 「次へ」で手動進行するステップ用
}

const STEP_ORDER: GuideStep[] = ['flash', 'connect', 'click', 'assign', 'mods', 'layers', 'save', 'trackball', 'done'];

interface StepDef {
  title: string;
  desc: string;
  targets: string[];   // 吹き出しを付ける対象（先頭から順に探し、見つかった要素に付ける）
  manual?: boolean;    // trueなら「次へ」ボタンで進行
}

const STEP_DEFS: Partial<Record<GuideStep, StepDef>> = {
  flash: {
    title: '写入固件',
    desc: '首次使用时，请在“固件”页面刷写专用固件。完成后点击“下一步”。',
    targets: ['[data-guide="firmware-tab"]'],
    manual: true,
  },
  connect: {
    title: '连接键盘',
    desc: '点击此按钮，然后从设备列表中选择 Keyball。',
    targets: ['[data-guide="connect-btn"]'],
  },
  click: {
    title: '点击按键',
    desc: '点击需要修改的按键，按键设置面板会自动打开。',
    targets: ['[data-guide="keyboard"]'],
  },
  assign: {
    title: '选择新按键',
    desc: '从列表中点击需要分配的按键，即可应用到当前键位。',
    targets: ['[data-guide="key-picker"]', '[data-guide="keyboard"]'],
  },
  mods: {
    title: '设置点按与长按',
    desc: '在按键设置的“长按”页中，可以让一个按键承担两种功能：点按输入普通按键，长按触发 Shift、Ctrl 或切换层。',
    targets: ['[data-guide="hold-tab"]', '[data-guide="keyboard"]'],
    manual: true,
  },
  layers: {
    title: '层',
    desc: '层是可以切换的键位映射。按住 MO(1) 等切换键时会启用对应层，你可以在这里编辑每一层。',
    targets: ['[data-guide="layer-tabs"]'],
    manual: true,
  },
  save: {
    title: '保存',
    desc: '点击此按钮，将当前设置保存到键盘。',
    targets: ['[data-guide="save-btn"]'],
  },
  trackball: {
    title: '轨迹球设置',
    desc: '在这里可以调整轨迹球速度（CPI）、滚动和自动鼠标层等参数。完成这一步后，基本设置就结束了。',
    targets: ['[data-guide="trackball-card"]'],
    manual: true,
  },
  backToKeymap: {
    title: '返回键位映射',
    desc: '单击“键位映射”选项卡继续进行下一步设置。',
    targets: ['[data-guide="keymap-tab"]'],
  },
};

interface Rect { top: number; left: number; width: number; height: number; bottom: number }

function findTargetRect(selectors: string[]): Rect | null {
  for (const sel of selectors) {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom };
      }
    }
  }
  return null;
}

const BUBBLE_W = 320;

export function WelcomeGuide({ step, onDismiss, onNext }: WelcomeGuideProps) {
  const [rect, setRect] = useState<Rect | null>(null);
  const def = STEP_DEFS[step];

  // 対象要素の位置を追跡（モーダルの開閉・リサイズ・スクロールに追従）
  useEffect(() => {
    if (!def) return;
    let prevKey = '';
    const update = () => {
      const r = findTargetRect(def.targets);
      const key = r ? [r.top, r.left, r.width, r.height].map(Math.round).join(',') : 'none';
      if (key !== prevKey) { prevKey = key; setRect(r); }
    };
    update();
    const timer = setInterval(update, 300);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [def]);

  // 完了表示は少し見せてから自動で閉じる
  useEffect(() => {
    if (step !== 'done') return;
    const t = setTimeout(onDismiss, 2500);
    return () => clearTimeout(t);
  }, [step, onDismiss]);

  if (step === 'done') {
    return <div className="guide-done">基本设置已完成</div>;
  }
  if (!def) return null;

  const idx = STEP_ORDER.indexOf(step);
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let bubbleStyle: CSSProperties = {};
  let arrow: { style: CSSProperties; dir: 'below' | 'above' } | null = null;
  let highlight: CSSProperties | null = null;

  if (rect) {
    const below = rect.bottom + 180 < vh;
    const above = !below && rect.top > 180;
    const left = Math.min(Math.max(rect.left + rect.width / 2 - BUBBLE_W / 2, 12), Math.max(vw - BUBBLE_W - 12, 12));
    if (below || above) {
      bubbleStyle = below
        ? { top: rect.bottom + 14, left }
        : { top: rect.top - 14, left, transform: 'translateY(-100%)' };
      const arrowLeft = Math.min(Math.max(rect.left + rect.width / 2 - 6, left + 14), left + BUBBLE_W - 26);
      arrow = below
        ? { style: { top: rect.bottom + 8, left: arrowLeft }, dir: 'below' }
        : { style: { top: rect.top - 20, left: arrowLeft }, dir: 'above' };
    }
    // 上下どちらにも入らない（対象が画面いっぱい等）場合は画面下部中央に表示（bubbleStyle空のまま）
    highlight = { top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 };
  }

  return (
    <>
      {highlight && <div className="guide-highlight" style={highlight} />}
      {arrow && <div className={`guide-arrow guide-arrow--${arrow.dir}`} style={arrow.style} />}
      <div className={`guide-tooltip ${arrow ? '' : 'guide-tooltip--floating'}`} style={bubbleStyle}>
        <div className="guide-tooltip__head">
          <span className="guide-tooltip__step">
            {idx >= 0 ? `步骤 ${idx + 1} / ${STEP_ORDER.length - 1}` : '教程'}
          </span>
          <button className="guide-tooltip__close" onClick={onDismiss}>✕ 关闭</button>
        </div>
        <div className="guide-tooltip__title">{def.title}</div>
        <div className="guide-tooltip__desc">{def.desc}</div>
        {onNext && (
          <div className="guide-tooltip__actions">
            <button className="btn btn--primary btn--small" onClick={onNext}>
              {step === 'trackball' ? '完成' : '下一步'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
