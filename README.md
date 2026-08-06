# Keyball Link 中文版

面向 Keyball39、Keyball44 和 Keyball61 的中文网页配置工具。它通过 WebHID 与键盘通信，并可通过 Web Serial 在浏览器中刷写固件。

本项目基于 [Yowkees/keyball-link](https://github.com/Yowkees/keyball-link) 开发，保留原项目的硬件通信协议、配置功能和许可证声明。

## 浏览器要求

请使用支持 WebHID 和 Web Serial 的桌面浏览器：

- Google Chrome
- Microsoft Edge

Safari 和 Firefox 暂不支持相关浏览器接口。

## 主要功能

- 编辑全部键位层，支持拖放、撤销和重做
- 一键应用与备份完整键位预设，内置 Windows 优先的 Keyball61 HHKB 布局
- 配置 Mod-Tap、Layer-Tap 和 Tap Dance
- 录制、编辑和分配宏
- 调整轨迹球 CPI、滚动、加速和自动鼠标层
- 配置轨迹球手势
- 配置 LED 灯效
- 导入、导出 JSON 配置
- 测试按键矩阵
- 直接刷写 Keyball 专用固件
- 一键刷入 Keyball61 官方焊接与 RGB LED 测试固件

## 本地开发

```bash
npm install
npm run dev
```

开发服务器默认运行在 `http://localhost:5173`。

构建和检查：

```bash
npm run lint
npm run build
```

## 同步本地 QMK 构建产物

仓库已经包含可用的预编译固件。需要用本地 QMK 编译结果替换标准版固件时，可以执行：

```bash
QMK_FIRMWARE_DIR=/path/to/qmk_firmware npm run copy-firmware
```

重新同步 Keyball61 官方 v1.3.2 测试固件时，可以执行：

```bash
npm run sync-test-firmware
```

同步脚本会验证固定的 SHA-256，校验失败时不会写入文件。

## 上游同步

建议将原项目配置为 `upstream`：

```bash
git fetch upstream
git merge upstream/main
```

中文化修改应在独立分支维护，合并上游后运行 `npm run lint` 和 `npm run build`。

## 许可证

- 网页应用源码使用 [MIT License](LICENSE)
- `public/firmware/*.hex` 基于 QMK Firmware，使用 GPL-2.0
- 固件源码位于 [Yowkees/keyball-link-firmware](https://github.com/Yowkees/keyball-link-firmware)

Keyball61 HHKB Windows 预设参考了 Windows 用户公开的
[Keyball61 配置实践](https://note.com/nice_pika3937/n/n91916ad45cc0?hl=en)
以及 Keyball 官方物理矩阵定义，并针对本项目的四层 Web 配置固件重新整理。

使用固件刷写功能前，请先备份现有键位配置。刷写和硬件修改风险由使用者自行承担。
