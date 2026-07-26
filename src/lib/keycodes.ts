// QMK キーコード定義（よく使うキーのみ）

export interface KeycodeEntry {
  code:    number;
  label:   string;   // キーキャップ表示
  short:   string;   // 短い表示名
  group:   string;   // カテゴリ
  layout?: 'JIS' | 'US';  // 指定がある場合、その配列でのみパレットに表示
}

export const KC_NO    = 0x0000;
export const KC_TRNS  = 0x0001;  // _______（透過）

const K = (code: number, label: string, short: string, group: string): KeycodeEntry =>
  ({ code, label, short, group });
const KL = (code: number, label: string, short: string, group: string, layout: 'JIS' | 'US'): KeycodeEntry =>
  ({ code, label, short, group, layout });

export const KEYCODES: KeycodeEntry[] = [
  // 特殊
  K(0x0000, 'NONE',  'KC_NO',   '特殊'),
  K(0x0001, '▽',     'TRNS',    '特殊'),

  // 文字
  K(0x0004, 'A', 'A', '字母'), K(0x0005, 'B', 'B', '字母'), K(0x0006, 'C', 'C', '字母'),
  K(0x0007, 'D', 'D', '字母'), K(0x0008, 'E', 'E', '字母'), K(0x0009, 'F', 'F', '字母'),
  K(0x000A, 'G', 'G', '字母'), K(0x000B, 'H', 'H', '字母'), K(0x000C, 'I', 'I', '字母'),
  K(0x000D, 'J', 'J', '字母'), K(0x000E, 'K', 'K', '字母'), K(0x000F, 'L', 'L', '字母'),
  K(0x0010, 'M', 'M', '字母'), K(0x0011, 'N', 'N', '字母'), K(0x0012, 'O', 'O', '字母'),
  K(0x0013, 'P', 'P', '字母'), K(0x0014, 'Q', 'Q', '字母'), K(0x0015, 'R', 'R', '字母'),
  K(0x0016, 'S', 'S', '字母'), K(0x0017, 'T', 'T', '字母'), K(0x0018, 'U', 'U', '字母'),
  K(0x0019, 'V', 'V', '字母'), K(0x001A, 'W', 'W', '字母'), K(0x001B, 'X', 'X', '字母'),
  K(0x001C, 'Y', 'Y', '字母'), K(0x001D, 'Z', 'Z', '字母'),

  // 数字
  K(0x001E, '1', '1', '数字'), K(0x001F, '2', '2', '数字'), K(0x0020, '3', '3', '数字'),
  K(0x0021, '4', '4', '数字'), K(0x0022, '5', '5', '数字'), K(0x0023, '6', '6', '数字'),
  K(0x0024, '7', '7', '数字'), K(0x0025, '8', '8', '数字'), K(0x0026, '9', '9', '数字'),
  K(0x0027, '0', '0', '数字'),

  // 記号・句読点
  K(0x002C, 'Space',  'SPC',   '基础'),
  K(0x0028, 'Enter',  'ENT',   '基础'),
  K(0x002A, 'BS',     'BSPC',  '基础'),
  K(0x0029, 'Esc',    'ESC',   '基础'),
  K(0x002B, 'Tab',    'TAB',   '基础'),
  K(0x0039, 'CapsLk', 'CAPS',  '基础'),
  K(0x004C, 'Del',    'DEL',   '基础'),
  K(0x0049, 'Ins',    'INS',   '基础'),
  K(0x004A, 'Home',   'HOME',  '基础'),
  K(0x004D, 'End',    'END',   '基础'),
  K(0x004B, 'PgUp',   'PGUP',  '基础'),
  K(0x004E, 'PgDn',   'PGDN',  '基础'),

  // 矢印
  K(0x004F, '→', 'RIGHT', '方向键'),
  K(0x0050, '←', 'LEFT',  '方向键'),
  K(0x0051, '↓', 'DOWN',  '方向键'),
  K(0x0052, '↑', 'UP',    '方向键'),

  // ファンクション
  K(0x003A, 'F1',  'F1',  'F'),  K(0x003B, 'F2',  'F2',  'F'),
  K(0x003C, 'F3',  'F3',  'F'),  K(0x003D, 'F4',  'F4',  'F'),
  K(0x003E, 'F5',  'F5',  'F'),  K(0x003F, 'F6',  'F6',  'F'),
  K(0x0040, 'F7',  'F7',  'F'),  K(0x0041, 'F8',  'F8',  'F'),
  K(0x0042, 'F9',  'F9',  'F'),  K(0x0043, 'F10', 'F10', 'F'),
  K(0x0044, 'F11', 'F11', 'F'),  K(0x0045, 'F12', 'F12', 'F'),

  // 修飾キー
  K(0x00E0, 'LCtrl',  'LCTL', '修饰键'),
  K(0x00E1, 'LShift', 'LSFT', '修饰键'),
  K(0x00E2, 'LAlt',   'LALT', '修饰键'),
  K(0x00E3, 'LWin(⌘)', 'LGUI', '修饰键'),
  K(0x00E4, 'RCtrl',  'RCTL', '修饰键'),
  K(0x00E5, 'RShift', 'RSFT', '修饰键'),
  K(0x00E6, 'RAlt',   'RALT', '修饰键'),
  K(0x00E7, 'RWin(⌘)', 'RGUI', '修饰键'),

  // 記号
  K(0x002D, '-',  'MINS', '符号'), K(0x002E, '=',  'EQL',  '符号'),
  K(0x002F, '[',  'LBRC', '符号'), K(0x0030, ']',  'RBRC', '符号'),
  K(0x0031, '\\', 'BSLS', '符号'), K(0x0033, ';',  'SCLN', '符号'),
  K(0x0034, "'",  'QUOT', '符号'), K(0x0035, '`',  'GRV',  '符号'),
  K(0x0036, ',',  'COMM', '符号'), K(0x0037, '.',  'DOT',  '符号'),
  K(0x0038, '/',  'SLSH', '符号'),

  // マウスボタン（QMK 0.30: MS_BTN1〜5）
  K(0x00D1, 'MB1', 'MB1', '鼠标'), K(0x00D2, 'MB2', 'MB2', '鼠标'),
  K(0x00D3, 'MB3', 'MB3', '鼠标'), K(0x00D4, 'MB4', 'MB4', '鼠标'),
  K(0x00D5, 'MB5', 'MB5', '鼠标'),

  // 日本語キー
  K(0x0087, 'ろ',          'KC_RO',       '日语键'),
  K(0x0088, '假名 (JIS)',   'KANA(JIS)',   '日语键'),
  K(0x0089, '¥',           'JYEN',        '日语键'),
  K(0x008A, '转换',        'HENK',        '日语键'),
  K(0x008B, '不转换',      'MHEN',        '日语键'),
  K(0x0090, '假名（Mac）', 'LANG1（假名）/ Mac 推荐', '日语键'),
  K(0x0091, '英数（Mac）', 'LANG2（英数）/ Mac 推荐', '日语键'),

  // レイヤー切替
  K(0x5221, 'MO(1)', 'MO1', '层'),
  K(0x5222, 'MO(2)', 'MO2', '层'),
  K(0x5223, 'MO(3)', 'MO3', '层'),
  K(0x5200, 'TO(0)', 'TO0', '层'),
  K(0x5201, 'TO(1)', 'TO1', '层'),
  K(0x5202, 'TO(2)', 'TO2', '层'),
  K(0x5203, 'TO(3)', 'TO3', '层'),
  K(0x5261, 'TG(1)', 'TG1', '层'),
  K(0x5262, 'TG(2)', 'TG2', '层'),
  K(0x5263, 'TG(3)', 'TG3', '层'),

  // Keyball 独自キー
  K(0x7E00, 'KB RST',  'KBC_RST',  'Keyball'),
  K(0x7E01, 'KB SAVE', 'KBC_SAVE', 'Keyball'),
  K(0x7E02, 'CPI+100', 'CPI+100',  'Keyball'),
  K(0x7E03, 'CPI-100', 'CPI-100',  'Keyball'),
  K(0x7E04, 'CPI+1K',  'CPI+1K',   'Keyball'),
  K(0x7E05, 'CPI-1K',  'CPI-1K',   'Keyball'),
  K(0x7E06, 'SCL_TO',  'SCRL_TO',  'Keyball'),
  K(0x7E07, 'SCL_MO',  'SCRL_MO',  'Keyball'),
  K(0x7E08, 'SCL_DVI', 'SCL_DVI',  'Keyball'),
  K(0x7E09, 'SCL_DVD', 'SCL_DVD',  'Keyball'),

  // QK_BOOT
  K(0x7C00, 'BOOT', 'BOOT', '特殊'),

  // Shift+記号（QK_LSFT = 0x0200, 例: S(KC_2) = 0x021F = @）
  K(0x021E, '!',  'EXLM', 'Shift 符号'),
  K(0x021F, '@',  'AT',   'Shift 符号'),
  K(0x0220, '#',  'HASH', 'Shift 符号'),
  K(0x0221, '$',  'DLR',  'Shift 符号'),
  K(0x0222, '%',  'PERC', 'Shift 符号'),
  K(0x0223, '^',  'CIRC', 'Shift 符号'),
  K(0x0224, '&',  'AMPR', 'Shift 符号'),
  K(0x0225, '*',  'ASTR', 'Shift 符号'),
  K(0x0226, '(',  'LPRN', 'Shift 符号'),
  K(0x0227, ')',  'RPRN', 'Shift 符号'),
  KL(0x0287, '_', 'S_INT1', 'Shift 符号', 'JIS'),  // JIS: Shift+ろ
  KL(0x022D, '_', 'UNDS',  'Shift 符号', 'US'),   // US: Shift+-
  K(0x022E, '+',  'PLUS', 'Shift 符号'),
  K(0x022F, '{',  'LCBR', 'Shift 符号'),
  K(0x0230, '}',  'RCBR', 'Shift 符号'),
  K(0x0231, '|',  'PIPE', 'Shift 符号'),
  K(0x0233, ':',  'COLN', 'Shift 符号'),
  K(0x0234, '"',  'DQUO', 'Shift 符号'),
  K(0x0235, '~',  'TILD', 'Shift 符号'),
  K(0x0236, '<',  'LABK', 'Shift 符号'),
  K(0x0237, '>',  'RABK', 'Shift 符号'),
  K(0x0238, '?',  'QUES', 'Shift 符号'),

  // タップダンス (TD(0)〜TD(7): QK_TAP_DANCE = 0x5700)
  K(0x5700, 'TD(0)', 'TD0', 'Tap Dance'),
  K(0x5701, 'TD(1)', 'TD1', 'Tap Dance'),
  K(0x5702, 'TD(2)', 'TD2', 'Tap Dance'),
  K(0x5703, 'TD(3)', 'TD3', 'Tap Dance'),
  K(0x5704, 'TD(4)', 'TD4', 'Tap Dance'),
  K(0x5705, 'TD(5)', 'TD5', 'Tap Dance'),
  K(0x5706, 'TD(6)', 'TD6', 'Tap Dance'),
  K(0x5707, 'TD(7)', 'TD7', 'Tap Dance'),

  // システムキー
  K(0x0046, 'PrtSc',  'PSCR',  '系统'),
  K(0x0047, 'ScrLk',  'SCRL',  '系统'),
  K(0x0048, 'Pause',  'PAUS',  '系统'),
  K(0x0053, 'NumLk',  'NUM',   '系统'),
  K(0x0065, 'App',    'APP',   '系统'),

  // テンキー
  K(0x0054, 'KP /',   'KP_SL', '数字键盘'),
  K(0x0055, 'KP *',   'KP_AS', '数字键盘'),
  K(0x0056, 'KP -',   'KP_MN', '数字键盘'),
  K(0x0057, 'KP +',   'KP_PL', '数字键盘'),
  K(0x0058, 'KP Ent', 'KP_EN', '数字键盘'),
  K(0x0059, 'KP 1',   'KP1',   '数字键盘'),
  K(0x005A, 'KP 2',   'KP2',   '数字键盘'),
  K(0x005B, 'KP 3',   'KP3',   '数字键盘'),
  K(0x005C, 'KP 4',   'KP4',   '数字键盘'),
  K(0x005D, 'KP 5',   'KP5',   '数字键盘'),
  K(0x005E, 'KP 6',   'KP6',   '数字键盘'),
  K(0x005F, 'KP 7',   'KP7',   '数字键盘'),
  K(0x0060, 'KP 8',   'KP8',   '数字键盘'),
  K(0x0061, 'KP 9',   'KP9',   '数字键盘'),
  K(0x0062, 'KP 0',   'KP0',   '数字键盘'),
  K(0x0063, 'KP .',   'KP_DT', '数字键盘'),

  // メディア
  K(0x00A8, 'Mute',   'MUTE',  '媒体'),
  K(0x00A9, 'Vol+',   'VOLU',  '媒体'),
  K(0x00AA, 'Vol-',   'VOLD',  '媒体'),
  K(0x00AB, 'Next',   'MNXT',  '媒体'),
  K(0x00AC, 'Prev',   'MPRV',  '媒体'),
  K(0x00AD, 'Stop',   'MSTP',  '媒体'),
  K(0x00AE, 'Play',   'MPLY',  '媒体'),
  K(0x00AF, 'Select', 'MSEL',  '媒体'),

  // マウス移動・ホイール（既存 MB1〜MB5 に追加）
  K(0x00CD, 'M↑',    'MS_U',  '鼠标'),
  K(0x00CE, 'M↓',    'MS_D',  '鼠标'),
  K(0x00CF, 'M←',    'MS_L',  '鼠标'),
  K(0x00D0, 'M→',    'MS_R',  '鼠标'),
  K(0x00D9, 'WH↑',   'WH_U',  '鼠标'),
  K(0x00DA, 'WH↓',   'WH_D',  '鼠标'),
  K(0x00DB, 'WH←',   'WH_L',  '鼠标'),
  K(0x00DC, 'WH→',   'WH_R',  '鼠标'),
  K(0x00DD, 'ACL0',  'ACL0',  '鼠标'),
  K(0x00DE, 'ACL1',  'ACL1',  '鼠标'),
  K(0x00DF, 'ACL2',  'ACL2',  '鼠标'),

  // RGB / LED（QK_UNDERGLOW = 0x5B00）
  K(0x5B00, 'UG Toggle',    'UG_TOG',  'RGB'),
  K(0x5B01, 'RGB Mod+',     'RGB_MOD', 'RGB'),
  K(0x5B02, 'RGB Mod-',     'RGB_RMD', 'RGB'),
  K(0x5B03, 'Hue+',         'RGB_HUI', 'RGB'),
  K(0x5B04, 'Hue-',         'RGB_HUD', 'RGB'),
  K(0x5B05, 'Sat+',         'RGB_SAI', 'RGB'),
  K(0x5B06, 'Sat-',         'RGB_SAD', 'RGB'),
  K(0x5B07, 'Val+',         'RGB_VAI', 'RGB'),
  K(0x5B08, 'Val-',         'RGB_VAD', 'RGB'),
  K(0x5B09, 'Speed+',       'RGB_SPI', 'RGB'),
  K(0x5B0A, 'Speed-',       'RGB_SPD', 'RGB'),
  K(0x5B0B, 'RGB Plain',    'RGB_M_P', 'RGB'),
  K(0x5B0C, 'RGB Breathe',  'RGB_M_B', 'RGB'),
  K(0x5B0D, 'RGB Rainbow',  'RGB_M_R', 'RGB'),
  K(0x5B0E, 'RGB Swirl',    'RGB_M_SW','RGB'),
  K(0x5B0F, 'RGB Snake',    'RGB_M_SN','RGB'),
  K(0x5B10, 'RGB Knight',   'RGB_M_K', 'RGB'),
  K(0x5B11, 'RGB Xmas',     'RGB_M_X', 'RGB'),
  K(0x5B12, 'RGB Gradient', 'RGB_M_G', 'RGB'),
  K(0x5B13, 'RGB Twinkle',  'RGB_M_T', 'RGB'),

  // Keyball 拡張（Kb10〜Kb12）
  K(0x7E0A, 'Kb 10', 'KB10', 'Keyball'),
  K(0x7E0B, 'Kb 11', 'KB11', 'Keyball'),
  K(0x7E0C, 'Kb 12', 'KB12', 'Keyball'),
  K(0x7E10, '手势', 'GST_HOLD', 'Keyball'),  // 押しながらトラックボールを振るとジェスチャー

  // レイヤー拡張（DF / OSL / TT）
  K(0x5240, 'DF(0)', 'DF0', '层'),
  K(0x5241, 'DF(1)', 'DF1', '层'),
  K(0x5242, 'DF(2)', 'DF2', '层'),
  K(0x5243, 'DF(3)', 'DF3', '层'),
  K(0x5281, 'OSL(1)', 'OSL1', '层'),
  K(0x5282, 'OSL(2)', 'OSL2', '层'),
  K(0x5283, 'OSL(3)', 'OSL3', '层'),
  K(0x52C1, 'TT(1)', 'TT1', '层'),
  K(0x52C2, 'TT(2)', 'TT2', '层'),
  K(0x52C3, 'TT(3)', 'TT3', '层'),

  // ワンショット修飾（OSM: QK_ONE_SHOT_MOD = 0x5500）
  K(0x5501, 'OSM(Ctrl)',  'OSM_C', '一次性修饰键'),
  K(0x5502, 'OSM(Shift)', 'OSM_S', '一次性修饰键'),
  K(0x5504, 'OSM(Alt)',   'OSM_A', '一次性修饰键'),
  K(0x5508, 'OSM(GUI)',   'OSM_G', '一次性修饰键'),

  // マクロ（QK_MACRO = 0x7700）
  K(0x7700, 'Macro 0', 'M0', '宏'),
  K(0x7701, 'Macro 1', 'M1', '宏'),
  K(0x7702, 'Macro 2', 'M2', '宏'),
  K(0x7703, 'Macro 3', 'M3', '宏'),
  K(0x7704, 'Macro 4', 'M4', '宏'),
  K(0x7705, 'Macro 5', 'M5', '宏'),
  K(0x7706, 'Macro 6', 'M6', '宏'),
  K(0x7707, 'Macro 7', 'M7', '宏'),
  K(0x7708, 'Macro 8', 'M8', '宏'),
  K(0x7709, 'Macro 9', 'M9', '宏'),
];

const codeMap = new Map<number, KeycodeEntry>(KEYCODES.map(e => [e.code, e]));

// JIS配列で US配列と異なる文字を出力するキーコードのマッピング
const JIS_CHAR_MAP: Record<number, string> = {
  // 基本記号キー（unshifted）
  0x002E: '^',    // KC_EQL  → US:= / JIS:^
  0x002F: '@',    // KC_LBRC → US:[ / JIS:@
  0x0030: '[',    // KC_RBRC → US:] / JIS:[
  0x0031: ']',    // KC_BSLS → US:\\ / JIS:]
  0x0034: ':',    // KC_QUOT → US:' / JIS::
  0x0035: '半角', // KC_GRV  → US:` / JIS:半角/全角
  // Shiftキー組み合わせ
  0x021F: '"',    // S+2 → US:@ / JIS:"
  0x0223: '&',    // S+6 → US:^ / JIS:&
  0x0224: "'",    // S+7 → US:& / JIS:'
  0x0225: '(',    // S+8 → US:* / JIS:(
  0x0226: ')',    // S+9 → US:( / JIS:)
  0x022D: '=',    // S+MINS → US:_ / JIS:=
  0x022E: '~',    // S+EQL  → US:+ / JIS:~
  0x022F: '`',    // S+LBRC → US:{ / JIS:`
  0x0230: '{',    // S+RBRC → US:} / JIS:{
  0x0231: '}',    // S+BSLS → US:| / JIS:}
  0x0233: '+',    // S+SCLN → US:: / JIS:+
  0x0234: '*',    // S+QUOT → US:" / JIS:*
};

const MOD_NAMES: Record<number, string> = {
  0x01: 'Ctrl', 0x02: 'Sft', 0x04: 'Alt', 0x08: 'GUI',
  0x11: 'RCtrl', 0x12: 'RSft', 0x14: 'RAlt', 0x18: 'RGUI',
};

function baseLabel(kc: number): string {
  return codeMap.get(kc)?.short ?? `0x${kc.toString(16)}`;
}

export function findKeycode(code: number): KeycodeEntry {
  if (codeMap.has(code)) return codeMap.get(code)!;

  // MODS (mod+key): 0x0100–0x1FFF  例: LCTL(KC_A) = 0x0104
  if (code >= 0x0100 && code <= 0x1FFF) {
    const mod = (code >> 8) & 0x1F;
    const kc  = code & 0xFF;
    const right = (mod & 0x10) !== 0;
    const m = mod & 0x0F;
    const parts: string[] = [];
    if (m & 0x01) parts.push(right ? 'RCtrl' : 'Ctrl');
    if (m & 0x02) parts.push(right ? 'RSft'  : 'Sft');
    if (m & 0x04) parts.push(right ? 'RAlt'  : 'Alt');
    if (m & 0x08) parts.push(right ? 'RGUI'  : 'GUI');
    const modStr = parts.join('+');
    const kcName = baseLabel(kc);
    const label  = `${modStr}(${kcName})`;
    return { code, label, short: label, group: 'Mod+Key' };
  }

  // MT (Mod-Tap): 0x2000–0x3FFF  例: MT(LSFT, 英数) = 0x2291
  if (code >= 0x2000 && code <= 0x3FFF) {
    const mod = (code >> 8) & 0x1F;
    const kc  = code & 0xFF;
    const modName = MOD_NAMES[mod] ?? `M${mod}`;
    const kcName  = baseLabel(kc);
    const label = `${kcName}\n${modName}`;
    return { code, label, short: `${kcName}/${modName}`, group: 'Mod-Tap' };
  }

  // LT (Layer-Tap): 0x4000–0x4FFF  例: LT(1, SPC) = 0x412C
  if (code >= 0x4000 && code <= 0x4FFF) {
    const layer = (code >> 8) & 0xF;
    const kc    = code & 0xFF;
    const kcName = baseLabel(kc);
    const label = `${kcName}\nL${layer}`;
    return { code, label, short: `${kcName}/L${layer}`, group: 'Layer-Tap' };
  }

  return { code, label: `0x${code.toString(16).toUpperCase()}`, short: `0x${code.toString(16)}`, group: '未知' };
}

export const KEYCODE_GROUPS = [...new Set(KEYCODES.map(e => e.group))];

export type KeyLayout = 'JIS' | 'US';

// Shift押下時の文字を返す（数字・記号キーのみ。なければ null）
export function getShiftLabel(code: number, layout: KeyLayout): string | null {
  const isNumber = code >= 0x001E && code <= 0x0027;
  const isSymbol = code >= 0x002D && code <= 0x0038;
  if (!isNumber && !isSymbol) return null;

  const shiftCode = code + 0x0200;
  if (layout === 'JIS' && JIS_CHAR_MAP[shiftCode] !== undefined) {
    return JIS_CHAR_MAP[shiftCode];
  }
  return codeMap.get(shiftCode)?.label ?? null;
}

// キーコードを配列設定に応じた表示文字に変換する
export function getKeyDisplayLabel(code: number, layout: KeyLayout): string {
  // JIS配列オーバーライド（直接マップに存在するキー）
  if (layout === 'JIS' && JIS_CHAR_MAP[code] !== undefined) {
    return JIS_CHAR_MAP[code];
  }

  // LT (Layer-Tap): 0x4000–0x4FFF
  if (code >= 0x4000 && code <= 0x4FFF) {
    const layer = (code >> 8) & 0xF;
    const kc    = code & 0xFF;
    const tapCh = (layout === 'JIS' && JIS_CHAR_MAP[kc] !== undefined)
      ? JIS_CHAR_MAP[kc]
      : (codeMap.get(kc)?.label ?? `0x${kc.toString(16)}`);
    return `${tapCh}\nL${layer}`;
  }

  // MT (Mod-Tap): 0x2000–0x3FFF
  if (code >= 0x2000 && code <= 0x3FFF) {
    const mod    = (code >> 8) & 0x1F;
    const kc     = code & 0xFF;
    const tapCh  = (layout === 'JIS' && JIS_CHAR_MAP[kc] !== undefined)
      ? JIS_CHAR_MAP[kc]
      : (codeMap.get(kc)?.label ?? `0x${kc.toString(16)}`);
    const modName = MOD_NAMES[mod] ?? `M${mod}`;
    return `${tapCh}\n${modName}`;
  }

  return findKeycode(code).label;
}

// JIS配列記号: macOS日本語キーボード設定で出力される文字 → 対応する基本キーコード
// いずれも 0xFF 以下の有効な基本キーコードなので MT/LT のタップキーに使用可能
export const JIS_TAP_KEYS: KeycodeEntry[] = [
  { code: 0x002E, label: '^ (JIS)', short: '^ (JIS)', group: 'JIS 符号' },
  { code: 0x002F, label: '@ (JIS)', short: '@ (JIS)', group: 'JIS 符号' },
  { code: 0x0030, label: '[ (JIS)', short: '[ (JIS)', group: 'JIS 符号' },
  { code: 0x0031, label: '] (JIS)', short: '] (JIS)', group: 'JIS 符号' },
  { code: 0x0034, label: ': (JIS)', short: ': (JIS)', group: 'JIS 符号' },
];

// 修飾キーの日本語名（MODS/Mod-Tap説明用）
function modBitsToJa(mod: number): string {
  const right = (mod & 0x10) !== 0;
  const pre = right ? '右侧' : '';
  const parts: string[] = [];
  if (mod & 0x01) parts.push(pre + 'Ctrl');
  if (mod & 0x02) parts.push(pre + 'Shift');
  if (mod & 0x04) parts.push(pre + 'Alt');
  if (mod & 0x08) parts.push(pre + 'GUI(⌘)');
  return parts.join('+');
}

// キーが「何をするか」の説明文を返す（ホバー時のツールチップ用）
export function getKeyDescription(code: number, layout: KeyLayout): string {
  const disp = getKeyDisplayLabel(code, layout).replace('\n', ' / ');
  const J = layout === 'JIS';

  if (code === KC_NO)   return '没有分配任何内容';
  if (code === KC_TRNS) return '透明键：沿用下一层同一位置的按键。';

  // ── 個別キーの具体的な説明 ──────────────────────────────
  // 基本操作
  if (code === 0x002C) return '输入一个空格';
  if (code === 0x0028) return '换行/确认 (Enter)';
  if (code === 0x002A) return '删除光标左侧的一个字符（退格键）';
  if (code === 0x0029) return '取消操作 (Esc)';
  if (code === 0x002B) return '输入选项卡/移动到下一个输入字段（选项卡）';
  if (code === 0x0039) return '切换大小写锁定 (CapsLock)';
  if (code === 0x004C) return '删除光标右侧的一个字符（Delete）';
  if (code === 0x0049) return '切换覆盖输入模式（Insert）';
  if (code === 0x004A) return '移至行首（Home）';
  if (code === 0x004D) return '移动到行尾（End）';
  if (code === 0x004B) return '向上滚动一屏 (PageUp)';
  if (code === 0x004E) return '向下滚动一屏 (PageDown)';

  // 矢印
  if (code === 0x004F) return '将光标向右移动一个字符';
  if (code === 0x0050) return '将光标向左移动一个字符';
  if (code === 0x0051) return '将光标向下移动一行';
  if (code === 0x0052) return '将光标向上移动一行';

  // ファンクション
  if (code === 0x003A) return 'F1：帮助显示等（因应用程序而异）';
  if (code === 0x003B) return 'F2：更改文件名等（因应用程序而异）';
  if (code === 0x003C) return 'F3：搜索等（取决于应用程序）';
  if (code === 0x003D) return 'F4：地址栏等（因应用程序而异）';
  if (code === 0x003E) return 'F5：页面刷新（浏览器）等（因应用程序而异）';
  if (code >= 0x003F && code <= 0x0045) return `F${code - 0x003A + 1}：功能键，具体行为取决于当前应用。`;

  // 修飾キー
  if (code === 0x00E0) return '按下时，它充当 Ctrl（控件）（例如使用 Ctrl+C 进行复制）';
  if (code === 0x00E1) return '按下时，它的作用相当于 Shift（大写字母输入/符号输入）';
  if (code === 0x00E2) return '按下时可用作 Alt（macOS：选项）';
  if (code === 0x00E3) return '按下 ⌘ 时充当命令（Windows：Windows 键）';
  if (code === 0x00E4) return '按下时，它充当右 Ctrl（与左 Ctrl 效果相同）';
  if (code === 0x00E5) return '按下时，相当于右移';
  if (code === 0x00E6) return '按下时，用作右 Alt（macOS：右选项）';
  if (code === 0x00E7) return '按下时，右⌘充当命令';

  // 記号（JIS/USで出力が異なるキー）
  if (code === 0x002D) return J ? '输入连字符 (-) 和长音符 (-)' : '输入减号连字符 (-)';
  if (code === 0x002E) return J ? '输入插入符号 (^)' : '输入等于 (=)';
  if (code === 0x002F) return J ? '输入 at 符号 (@)' : '输入左方括号（[）';
  if (code === 0x0030) return J ? '输入左方括号（[）' : '输入右方括号 (])';
  if (code === 0x0031) return J ? '输入右方括号（]）' : '输入反斜杠（\\）或日元符号（¥）';
  if (code === 0x0033) return '输入分号 (;)';
  if (code === 0x0034) return J ? '输入冒号 (:)' : "输入单引号 (')";
  if (code === 0x0035) return J ? '切换半角/全角（日语输入开/关）' : '输入反引号 (`)';
  if (code === 0x0036) return '输入逗号 (,)';
  if (code === 0x0037) return '输入句点 (.)';
  if (code === 0x0038) return '输入斜杠 (/)';

  // Shift記号（0x0200番台はMODS範囲だが個別に明示）
  if (code === 0x021E) return '输入感叹号（！）';
  if (code === 0x021F) return J ? '输入双引号 (")' : '输入 at 符号 (@)';
  if (code === 0x0220) return '输入哈希值 (#)';
  if (code === 0x0221) return '输入美元符号 ($)';
  if (code === 0x0222) return '输入百分比（%）';
  if (code === 0x0223) return J ? '输入与号 (&)' : '输入插入符号 (^)';
  if (code === 0x0224) return J ? "输入单引号 (')" : '输入与号 (&)';
  if (code === 0x0225) return J ? '输入左括号 (()' : '输入星号 (*)';
  if (code === 0x0226) return J ? '输入右括号 ())' : '输入左括号 (()';
  if (code === 0x0227) return J ? '输入等于 (=)' : '输入右括号 ())';
  if (code === 0x0287) return '输入下划线 (_)（JIS：Shift+ro）';
  if (code === 0x022D) return J ? '输入等于 (=)（JIS：Shift+-）' : '输入下划线（_）';
  if (code === 0x022E) return J ? '输入波形符 (~)' : '输入加号 (+)';
  if (code === 0x022F) return J ? '输入反引号 (`)' : '输入左大括号 ({)';
  if (code === 0x0230) return J ? '输入左大括号 ({)' : '输入右花括号 (})';
  if (code === 0x0231) return J ? '输入右花括号 (})' : '输入管道 (|)';
  if (code === 0x0233) return J ? '输入加号 (+)' : '输入冒号 (:)';
  if (code === 0x0234) return J ? '输入星号 (*)' : '输入双引号 (")';
  if (code === 0x0235) return J ? '波形符 (~) 是脱字符号 (^) 的移位 (JIS)' : '输入波形符 (~)';
  if (code === 0x0236) return '输入左尖括号/小于号(<)';
  if (code === 0x0237) return '输入右尖括号/大于号 (>)';
  if (code === 0x0238) return '输入问号（？）';

  // マウスボタン
  if (code === 0x00D1) return '左键单击 (MB1)';
  if (code === 0x00D2) return '右键单击 (MB2)';
  if (code === 0x00D3) return '中键单击（滚轮按钮）(MB3)';
  if (code === 0x00D4) return '按浏览器的“后退”按钮 (MB4)';
  if (code === 0x00D5) return '按浏览器的“前进”按钮 (MB5)';
  if (code === 0x00CD) return '向上移动鼠标光标';
  if (code === 0x00CE) return '向下移动鼠标光标';
  if (code === 0x00CF) return '将鼠标光标向左移动';
  if (code === 0x00D0) return '将鼠标光标向右移动';
  if (code === 0x00D9) return '滚轮向上';
  if (code === 0x00DA) return '向下滚动滚轮';
  if (code === 0x00DB) return '向左滚动滚轮（水平滚动）';
  if (code === 0x00DC) return '向右滚动滚轮（水平滚动）';
  if (code === 0x00DD) return '将鼠标移动速度设置为慢（精确操作）（ACL0）';
  if (code === 0x00DE) return '将鼠标移动速度设置为中速（ACL1）';
  if (code === 0x00DF) return '提高鼠标移动速度（ACL2）';

  // 日本語
  if (code === 0x0087) return '输入“ろ”键（仅限 JIS 布局）';
  if (code === 0x0088) return '切换到假名输入模式（仅限 JIS 布局）';
  if (code === 0x0089) return '输入日元符号（¥，仅限 JIS 布局）';
  if (code === 0x008A) return '转换键：转换日语输入（仅限 JIS 布局）';
  if (code === 0x008B) return '无转换键：取消日语输入（仅限 JIS 布局）';
  if (code === 0x0090) return '切换到假名输入模式（macOS 推荐：LANG1）';
  if (code === 0x0091) return '切换到英数输入模式（macOS 推荐：LANG2）';

  // メディア
  if (code === 0x00A8) return '静音/取消静音（静音）';
  if (code === 0x00A9) return '调高音量';
  if (code === 0x00AA) return '调低音量';
  if (code === 0x00AB) return '继续下一曲目（Next Track）';
  if (code === 0x00AC) return '返回上一曲目（Previous Track）';
  if (code === 0x00AD) return '停止播放（停止）';
  if (code === 0x00AE) return '播放/暂停切换（播放/暂停）';
  if (code === 0x00AF) return '打开媒体选择对话框（选择）';

  // システム
  if (code === 0x0046) return '截取屏幕截图（屏幕截图）（打印屏幕）';
  if (code === 0x0047) return '切换滚动锁（Scroll Lock）';
  if (code === 0x0048) return '暂停';
  if (code === 0x0053) return '切换数字键盘上的锁定（Num Lock）';
  if (code === 0x0065) return '打开上下文菜单（与右键单击相同）';

  // テンキー
  if (code === 0x0054) return '在数字键盘上输入 ÷（除法）';
  if (code === 0x0055) return '在数字键盘上输入 ×（乘法）';
  if (code === 0x0056) return '在数字键盘上输入 -（减法）';
  if (code === 0x0057) return '在数字键盘上输入 +（加法）';
  if (code === 0x0058) return '在数字键盘上输入 Enter';
  if (code >= 0x0059 && code <= 0x0062) return `输入数字键盘上的 ${code - 0x0059}`;
  if (code === 0x0063) return '进入 。数字键盘上的（小数点）';

  // RGB / LED
  if (code === 0x5B00) return '打开/关闭 LED';
  if (code === 0x5B01) return '继续下一个 LED 照明模式';
  if (code === 0x5B02) return '将 LED 照明模式返回到前一个模式';
  if (code === 0x5B03) return '更改 LED 的色调（颜色） (Hue+)';
  if (code === 0x5B04) return '返回 LED 色调（颜色）（Hue-）';
  if (code === 0x5B05) return '增加 LED 的饱和度（颜色强度）';
  if (code === 0x5B06) return '降低 LED 的饱和度（颜色强度）';
  if (code === 0x5B07) return '增加 LED 亮度';
  if (code === 0x5B08) return '降低 LED 亮度';
  if (code === 0x5B09) return '提高 LED 动画的速度';
  if (code === 0x5B0A) return '降低 LED 动画的速度';
  if (code === 0x5B0B) return 'LED：设置为常亮（普通）模式';
  if (code === 0x5B0C) return 'LED：像呼吸一样闪烁（呼吸）';
  if (code === 0x5B0D) return 'LED：以彩虹色点亮（Rainbow）';
  if (code === 0x5B0E) return 'LED：漩涡';
  if (code === 0x5B0F) return 'LED：像移动的蛇一样发光（Snake）';
  if (code === 0x5B10) return 'LED：像骑士一样来回发光（Knight）';
  if (code === 0x5B11) return 'LED：像圣诞节一样亮起（Xmas）';
  if (code === 0x5B12) return 'LED：渐变发光（渐变）';
  if (code === 0x5B13) return 'LED：闪烁';

  // Keyball 独自
  if (code === 0x7E00) return '重置所有按键设置（需要重新启动）';
  if (code === 0x7E01) return '将当前设置保存到 EEPROM';
  if (code === 0x7E02) return '将轨迹球速度 (CPI) 提高 100';
  if (code === 0x7E03) return '将轨迹球速度 (CPI) 降低 100';
  if (code === 0x7E04) return '将轨迹球速度 (CPI) 提高 1000';
  if (code === 0x7E05) return '将轨迹球速度 (CPI) 降低 1000';
  if (code === 0x7E06) return '打开/关闭滚动模式（轨迹球变为滚动操作）';
  if (code === 0x7E07) return '仅当您按住它时它才会进入滚动模式。';
  if (code === 0x7E08) return '增加滚动速度（增加分频值）';
  if (code === 0x7E09) return '降低滚动速度（降低分数值）';
  if (code === 0x7E10) return '按住并上下左右摇动轨迹球来激活手势（您可以在设置选项卡上更改各个方向的操作）';

  // ワンショット修飾
  if (code === 0x5501) return '只有以下一个键可以作为 Ctrl（一键）';
  if (code === 0x5502) return '只有下面的1个键可以作为Shift键（一键）';
  if (code === 0x5504) return '只有以下1个键可以作为Alt（一键）';
  if (code === 0x5508) return '仅以下 1 个键可用作 ⌘ Command（一键）';

  // ブートローダー
  if (code === 0x7C00) return '进入固件写入模式（引导加载程序）。推荐长按。';

  // タップダンス
  if (code >= 0x5700 && code <= 0x5707) return `Tap Dance ${code - 0x5700}：根据点按次数或长按触发不同动作，可在 Tap Dance 设置中配置。`;

  // マクロ
  if (code >= 0x7700 && code <= 0x770F) return `执行宏 ${code - 0x7700}，可在“宏”页面中编辑和检查内容。`;

  // ── 組み合わせキーコードの範囲 ──────────────────────────
  // MODS（修飾＋キー同時送信）
  if (code >= 0x0100 && code <= 0x1FFF) {
    const mod = (code >> 8) & 0x1F;
    const kc  = code & 0xFF;
    const kcCh = (J && JIS_CHAR_MAP[kc] !== undefined) ? JIS_CHAR_MAP[kc] : (codeMap.get(kc)?.label ?? '');
    return `按住 ${modBitsToJa(mod)} 的同时输入 ${kcCh}`;
  }
  // Mod-Tap
  if (code >= 0x2000 && code <= 0x3FFF) {
    const mod = (code >> 8) & 0x1F;
    const kc  = code & 0xFF;
    const kcCh = (J && JIS_CHAR_MAP[kc] !== undefined) ? JIS_CHAR_MAP[kc] : (codeMap.get(kc)?.label ?? '');
    return `点按：输入 ${kcCh} ／ 长按：作为 ${modBitsToJa(mod)} 使用`;
  }
  // Layer-Tap
  if (code >= 0x4000 && code <= 0x4FFF) {
    const layer = (code >> 8) & 0xF;
    const kc    = code & 0xFF;
    const kcCh = (J && JIS_CHAR_MAP[kc] !== undefined) ? JIS_CHAR_MAP[kc] : (codeMap.get(kc)?.label ?? '');
    return `点按：输入 ${kcCh} ／ 长按：切换到第 ${layer} 层`;
  }
  // レイヤー操作（MO/TO/TG/DF/OSL/TT）
  if (code >= 0x5220 && code <= 0x523F) return `按住时切换到第 ${code & 0x1F} 层（MO）`;
  if (code >= 0x5200 && code <= 0x521F) return `仅启用第 ${code & 0x1F} 层，同时关闭其他层（TO）`;
  if (code >= 0x5260 && code <= 0x527F) return `切换第 ${code & 0x1F} 层的开启状态（TG）`;
  if (code >= 0x5240 && code <= 0x525F) return `将默认基础层设为第 ${code & 0x1F} 层（DF）`;
  if (code >= 0x5280 && code <= 0x529F) return `仅让下一个按键使用第 ${code & 0x1F} 层（OSL）`;
  if (code >= 0x52A0 && code <= 0x52BF) return '仅让下一个按键使用指定修饰键（One Shot）';
  if (code >= 0x52C0 && code <= 0x52DF) return `点按切换层，连续点按 ${code & 0x1F} 次后锁定（TT）`;

  return disp;
}

// 接続中ファームで各機能が使えるか（未接続なら不明＝true扱いでグレーアウトしない）
export interface FirmwareAvail {
  media:   boolean;  // メディアキー（EXTRAKEY）。非LED版のみ
  gesture: boolean;  // ジェスチャーキー（GST_HOLD）。非LED版のみ
  rgb:     boolean;  // RGB系キー。LED版のみ
}

export const FW_ALL_AVAILABLE: FirmwareAvail = { media: true, gesture: true, rgb: true };

// このキーコードが接続中ファームで機能しない（グレーアウトすべき）なら true
export function isKeycodeUnavailable(
  entry: { group: string; short: string },
  avail: FirmwareAvail,
): boolean {
  if (entry.group === '媒体' && !avail.media)   return true;
  if (entry.group === 'RGB'      && !avail.rgb)     return true;
  if (entry.short === 'GST_HOLD' && !avail.gesture) return true;
  return false;
}
