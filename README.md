# NEON RIFT · 霓虹裂隙

[竖屏直接游玩](https://remixjc.github.io/neon-rift/)

在霓虹都市的屋顶守住五波来袭的无人机。固定站位的第一人称射击，所有战斗操作只需一根手指。桌面浏览器用鼠标左键按住拖动。

- 在舒适的位置按住并滑动，瞄准红色核心。锁定后自动开火，击中核心造成 1.8 倍伤害。松手或打空自动换弹。
- 优先处理有红色倒计时的敌机。屏幕边缘的箭头指向视野外的目标。
- 2.5 秒内连续击破可累加得分倍率，最高 8 倍。每达成 5 连击，立即补满弹匣并获得 3 秒高速无限弹药。
- 波次间三选一强化。第五波击败旗舰及其护卫后可进入无尽挑战。每五波都会遇到旗舰。
- 累计击破 30、100、250 架可在首页画笔菜单装备新涂装。最高分、累计击破、涂装和声音开关保存在当前浏览器本地，清除站点数据会重置。
- 切出页面自动暂停，桌面可按 Escape 暂停或继续。

## 本地开发

使用 Node.js 24，运行 `npm ci` 和 `npm run dev`。需要支持 WebGL 2 的浏览器。无需后端或 API 密钥。

- `npm test` 运行战斗与进度测试。
- 本地服务启动后，运行 `npm run smoke`，使用已安装的 Chrome 验证触摸输入并将截图放在 `output/playwright/`。可用 `npm run smoke -- https://remixjc.github.io/neon-rift/` 验证线上版本。
- `npm run build` 执行类型检查并构建到 `dist/`。向 main 推送时，GitHub Actions 运行测试并发布到 Pages。

## 实现

[视觉与交互规范](docs/design-spec.md) · [验收记录](docs/verification.md)

使用 TypeScript、Three.js、Vite。战斗模拟在 src/game.ts，镜头与特效在 src/view.ts，程序化模型及城市着色在 src/models.ts 与 src/city.ts。音效由 Web Audio 合成。界面采用 Lucide 图标，Orbitron 和 Rajdhani 由 Fontsource 本地打包。
