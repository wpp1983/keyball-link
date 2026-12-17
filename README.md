# Keyball Link 中文版

面向 Keyball39、Keyball44、Keyball61 和 Keyball+ 的中文网页配置工具。它通过 WebHID 在浏览器里直接与键盘通信，也可以在浏览器里刷写固件。

本项目基于 [Yowkees/keyball-link](https://github.com/Yowkees/keyball-link)，界面文字通过上游的多语言机制加入了简体中文（`src/locales/zh.ts`），默认显示中文，右上角按钮可在 中文 / English / 日本語 之间切换。硬件通信协议、功能和许可证与上游一致。

## 浏览器要求

请使用支持 WebHID 和 Web Serial 的桌面浏览器：

- Google Chrome
- Microsoft Edge

Safari 和 Firefox 不支持这些浏览器接口。

## 主要功能

- 编辑全部键位层，支持拖放、撤销和重做；可拖动标签页调整层的顺序
- Mod-Tap、Layer-Tap、Tap Dance、组合键
- 录制、编辑和分配宏（可记录按键间隔）
- 轨迹球设置：CPI、滚动、加速、自动鼠标层
- 轨迹球手势：甩动轨迹球触发上下左右的操作
- LED 灯效（仅 LED 版固件）
- 高级设置：按键单独调整 Tapping Term、Permissive Hold 等
- 导入、导出 JSON 配置
- 按键矩阵测试
- 在浏览器中直接刷写固件

## 使用方法

1. 用 USB 线把 Keyball 连接到电脑
2. 用 Chrome 或 Edge 打开本工具
3. 点击“连接键盘”，选择设备
4. 点击按键修改分配
5. 点击右上角的“保存”写入键盘

## 关于固件

本工具需要配套的专用固件（基于 QMK），可以在“固件”标签页里直接用浏览器刷写。

受容量限制，每个型号都有两种固件：

| 版本 | 内容 |
|---|---|
| 标准版 | 媒体键、手势、按键单独的高级设置等全部功能（无 LED） |
| LED 版 | 支持 LED 灯效的精简版（无媒体键和手势） |

固件源码：Keyball39/44/61 见 [keyball-link-firmware](https://github.com/Yowkees/keyball-link-firmware)，Keyball+ 见 [keyball-plus-firmware](https://github.com/ineno771/keyball-plus-firmware)。固件版本号与本工具的版本号不联动。

## 本地开发

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务器（http://localhost:5173）
npm run build    # 生产构建（输出到 dist/）
npm run lint     # 代码检查
node scripts/check-i18n.cjs   # 检查英文、中文词典是否有缺译
```

界面文字的写法：源码里用 `t('日文原文')` 包住，英文和中文分别在 `src/locales/en.ts`、`src/locales/zh.ts` 中按日文原文查表。合并上游后，运行 `node scripts/check-i18n.cjs`，把上游新增的文字补进 `zh.ts`。

## 上游同步

```bash
git remote add upstream https://github.com/Yowkees/keyball-link.git   # 只需执行一次
git fetch upstream
git merge upstream/main
node scripts/check-i18n.cjs
npm run lint && npm run build
```

## 许可证

- 网页应用源码：[MIT License](LICENSE)
- 预编译固件（`public/firmware/`）：GPL-2.0（来自 [QMK Firmware](https://qmk.fm/)），源码见 [keyball-link-firmware](https://github.com/Yowkees/keyball-link-firmware)

## 免责声明

使用本工具和固件的风险由使用者自行承担。刷写前请先导出备份现有配置。
