// 履历时间轴数据：5 段教育经历 + 4 个成长节点，按时间排序。
// 内容来源：my-owner-blog 的 src/content/experience/*.md 与 src/content/growth/*.md 的 frontmatter。
// 条目数必须等于 data/cameraPath.ts 的 TIMELINE_NODES（相机停靠点唯一真源）。

export type EntryKind = '教育' | '成长'

export interface ResumeEntry {
  kind: EntryKind
  period: string
  place: string
  sub?: string // 地点 / 主题
  desc: string
  cover?: string // public/covers 下的封面
}

const BASE = import.meta.env.BASE_URL

export const RESUME_TITLE = '经历'

export const RESUME_ENTRIES: ResumeEntry[] = [
  {
    kind: '教育',
    period: '2011 – 2016',
    place: '朱庄镇第一中心小学',
    sub: '河南',
    desc: '少年时光的起点，在这里认识了很多优秀的同学和老师。五年级后转校，也第一次感受到成长中的迁移。',
    cover: `${BASE}covers/20.png`,
  },
  {
    kind: '教育',
    period: '2016 – 2017',
    place: '城关镇实验小学',
    sub: '河南',
    desc: '只停留了一年，却清楚感受到城乡之间教育资源的差距，也开始理解环境变化对人的影响。',
    cover: `${BASE}covers/21.png`,
  },
  {
    kind: '教育',
    period: '2017 – 2020',
    place: '桐柏县方树群中学',
    sub: '河南桐柏',
    desc: '美好而短暂的初中阶段，经历疫情，也留下了很多刻骨铭心的回忆。',
    cover: `${BASE}covers/22.png`,
  },
  {
    kind: '教育',
    period: '2020 – 2023',
    place: '桐柏县第一高级中学',
    sub: '河南桐柏',
    desc: '高中三年选择理科，经历挫折和低迷，也重新思考学习、成长和自我调整。',
    cover: `${BASE}covers/23.png`,
  },
  {
    kind: '教育',
    period: '2023 – 至今',
    place: '天津中德应用技术大学',
    sub: '天津 · 软件工程',
    desc: '主修软件工程，在接受大学教育的同时，也持续自主学习 AI、编程、写作和知识管理。',
    cover: `${BASE}covers/24.png`,
  },
  {
    kind: '成长',
    period: '2024.1',
    place: '写下第一篇博客',
    sub: '写作',
    desc: '2024 年 1 月 16 日，开始写下自己的第一篇博客。写作成为持续学习、获得正反馈和连接他人的重要方式。',
    cover: `${BASE}covers/16.png`,
  },
  {
    kind: '成长',
    period: '2025',
    place: '从技术博客到内容创作',
    sub: '创作',
    desc: '从 CSDN、腾讯云开发者社区到微信公众号，逐渐把写作当成长期的内容创作系统。',
    cover: `${BASE}covers/17.png`,
  },
  {
    kind: '成长',
    period: '2025 – 至今',
    place: '成为 AI Agent 的深度用户',
    sub: 'AI',
    desc: '从 DeepSeek、Trae、CodeBuddy、Claude Code 到 Codex，持续体验和记录 AI Agent 工具的变化。',
    cover: `${BASE}covers/18.png`,
  },
  {
    kind: '成长',
    period: '2025.6 – 至今',
    place: '建立自己的写作工作流',
    sub: '学习',
    desc: '从 Typora 到 Obsidian，再到 Typeless 语音输入，写作工具的变化推动了内容创作效率和表达方式的变化。',
    cover: `${BASE}covers/19.png`,
  },
]
