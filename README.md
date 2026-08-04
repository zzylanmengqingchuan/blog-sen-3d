# 阑梦清川 · 阿川 Blog（滚动式 3D 个人网站）

单页滚动个人网站：固定 3D 背景 + Hero → 成长经历时间轴（9 节点）→ 横向画廊（GitHub 项目 / 文章 / 顺手的工具 / 联系）→ 页脚。
技术栈：React 18 + TypeScript + Vite 5 + @react-three/fiber 8 + drei + @react-three/postprocessing + framer-motion 11 + zustand。

视觉风格与交互结构借鉴自 MIT 许可的参考项目（深色底 `#0a0e16`、暖米白 `#f4f1ea`、蜜桃橙 `#ffd9b3`、
Mansalva / Cormorant Upright / Chiron GoRound TC 字体、scrim / glass-rail / stage-fog / 胶片噪点蒙层体系），
但 **3D 主体与相机动画为纯代码实现**（参考站的 `me.glb` 是作者个人素材，未复用）。

## 本地运行

```bash
npm install
npm run dev       # 开发服务器 http://localhost:5173
npm run build     # 产物到 dist/（tsc -b && vite build）
npm run preview   # 本地预览构建产物
npm run typecheck # 仅类型检查
```

## 文件结构

```
index.html              # 入口（title / meta description / favicon / Google Fonts）
public/
  logo.jpg              # 站点 logo（favicon）
  covers/               # 封面图（经历 20-24、成长 16-19、作品 26/28-31、文章 1-15、25.png、27.jpg）
src/
  main.tsx
  App.tsx               # 页面骨架：Canvas 背景 + 蒙层体系 + Hero + 履历 + 画廊 + 页脚
  styles.css            # 全站样式（含 ≤640px 移动端竖排退化）
  store.ts              # zustand 全局状态
  data/
    cameraPath.ts       # 相机路径：由节点数参数化生成关键帧（替代 glb 烘焙的 CameraAction）
    resume.ts           # 时间轴 9 节点数据（教育 5 + 成长 4）
    works.ts            # 画廊 4 个板块（项目 / 文章 / 工具 / 联系）
    docs.ts             # import.meta.glob 加载 content 下的 md + frontmatter 解析
    contact.ts          # 社交按钮 + 联系方式清单
  content/
    works/*.md          # 5 个 GitHub 项目详情（frontmatter: title/description/tags/repo/cover + 正文）
    articles/*.md       # 18 篇文章全文（frontmatter: title/description/date/category/tags/cover + 正文）
  scene/
    Scene.tsx           # 3D 场景：程序化 Q 版人物 + 相机装备 + 眼睛跟随 + DoF/Bloom/SMAA
  ui/
    LoadingScreen.tsx   # 纯黑 + 旋转进度环加载遮罩
    NoiseOverlay.tsx    # 胶片噪点（独立 1fps demand Canvas，multiply 混合）
    Resume.tsx          # 履历时间轴 + 社交按钮排
    Works.tsx           # 竖滚 pin 转横移画廊 + 全屏 markdown 详情弹层
    SocialIcons.tsx     # 自绘单色 SVG 图标（GitHub / X / 邮箱 / 星球 / 微信 / Cola）
```

## 改数据去哪里

- 个人介绍 / motto：`src/App.tsx` 顶部 `HERO` 常量。
- 时间轴条目：`src/data/resume.ts`。**条目数必须与 `src/data/cameraPath.ts` 的 `TIMELINE_NODES` 一致**
  （相机停靠点数量由它决定；`Resume.tsx` 的 `data-point="focus-N"` 锚点按顺序自动对应）。
- 画廊板块与条目：`src/data/works.ts`（项目条目改 `src/content/works/*.md`，文章增删 `src/content/articles/*.md` 即可，清单自动更新）。
- 联系方式 / 社交按钮：`src/data/contact.ts`。
- 封面图：放 `public/covers/`，用 `${import.meta.env.BASE_URL}covers/xx.png` 引用（外部 URL 也支持）。

## 3D 主体：「线稿手办」Q 版人物

当前 3D 主体是 `src/scene/Scene.tsx` 里的 `PersonScene`：严格按站主的头像线条画（黑白线稿）
用 three.js 基元（sphere / capsule / box / cylinder / cone / torus）程序化复刻的 Q 版人物场景——
配色就是画里的单色语言：纸白（脸 / 白衣 / 手，`#f5f1e8`）+ 近黑（发 / 眼镜 / 眼 / 笔记本 / 椅，`#1a1a1a`），
白色主要部件带黑色漫画描边（drei `<Outlines>`），像「会动的线稿」。
造型逐项对照原画：蓬松凌乱带翘发的黑发（发盖 + 斜扫刘海 + 翘起尖发块 + 鬓角）、
黑色细框大圆眼镜（视觉焦点）、眼镜后的小黑豆点眼、简笔眉 / 鼻 / 微笑、
左手肘撑桌拳头托下巴、右手前伸放键盘；黑色翻盖笔记本（盖上白色圆点 logo）、
浅灰桌面细黑腿桌 + 黑色椅背。豆点眼 `eye1` / `eye2` 会跟随光标（屏幕投影 + slerp 平滑，移动端关闭）。
**所有部件坐标/尺寸都是 Scene.tsx 里的普通常量，想调整造型/姿势直接改参数即可。**

相机动画由 `src/data/cameraPath.ts` 纯代码生成（滚动 → 帧 → 关键帧插值），与 3D 主体解耦；
时间轴机位收窄到正面 ±25° 以内（与原画视角一致）。
如以后想做真人 3D 模型，可参考参考站教程自制 `me.glb`（`CameraAction` / `focus-N` / `eye*` 命名约定）替换 `PersonScene`。

## 部署

`vite.config.ts` 已设 `base: './'`，产物为相对路径，可直接放任意子目录。

- **GitHub Pages**：`npm run build` 后把 `dist/` 推到 `gh-pages` 分支，或用 GitHub Actions
  （`actions/configure-pages` + 上传 `dist` 工件）发布，无需改 base。
- **Cloudflare Pages**：构建命令 `npm run build`，输出目录 `dist`。

> 提示：Google Fonts 走 CDN，离线/内网环境下标题字体会回退到系统中文字体。
