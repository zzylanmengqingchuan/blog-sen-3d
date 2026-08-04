// 画廊板块数据：01 GitHub 项目 / 02 文章 / 03 顺手的工具 / 04 联系。
// 纯数据驱动：增删板块 / 条目只改本文件（文章清单来自 docs.ts 的 ARTICLES）。
//
// 板块字段：
//   id        唯一标识
//   no        编号 '01'…
//   title     板块标题
//   tagline   标题旁一句话
//   cover     卡片右侧小横图（public/covers 下）
//   items[]   清单行：{ name, meta?, tags?, link?, slug? }；slug 关联 src/content/{works,articles}/<slug>.md
//   docDir    本板块 slug 指向哪个内容目录（works | articles）
//   contacts  「联系」板块：联系方式列表（有 href 可点，无则纯展示）
//   footer    底部小字一行（可选）

import { ARTICLES } from './docs'
import { CONTACT_LIST, type SocialLink } from './contact'

export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  slug?: string
}

export interface WorkSection {
  id: string
  no: string
  title: string
  tagline: string
  cover?: string
  docDir?: 'works' | 'articles'
  items?: WorkListItem[]
  contacts?: SocialLink[]
  footer?: string
}

const BASE = import.meta.env.BASE_URL

export const WORKS_TITLE = '作品与文章'
export const WORKS_HINT = '继续下滑'

export const SECTIONS: WorkSection[] = [
  {
    id: 'projects',
    no: '01',
    title: 'GitHub 项目',
    tagline: '开源 · Skill · 小工具',
    cover: `${BASE}covers/27.jpg`,
    docDir: 'works',
    items: [
      { name: '计算机组成原理可视化 Skill', tags: ['Claude', 'Skill'], slug: 'claude-computer-organization-visualize' },
      { name: '计算机网络可视化 Skill', tags: ['Claude', 'Skill'], slug: 'claude-netphase-visualize' },
      { name: '操作系统可视化 Skill', tags: ['Claude', 'Skill'], slug: 'claude-os-visualize' },
      { name: 'ModelScope Z-Image-Turbo Skill', tags: ['ModelScope', 'AI 生图'], slug: 'modelscope-z-image-turbo-skill' },
      { name: 'X 文章发布插件', tags: ['X', '插件'], slug: 'x-article-publish' },
    ],
    footer: '点击任意一行查看项目介绍与仓库地址',
  },
  {
    id: 'articles',
    no: '02',
    title: '文章',
    tagline: 'AI Agent · 工具 · 写作',
    cover: `${BASE}covers/25.png`,
    docDir: 'articles',
    items: ARTICLES.map((a) => ({
      name: a.title || a.slug,
      meta: a.date,
      tags: a.category ? [a.category] : undefined,
      slug: a.slug,
    })),
    footer: '点击任意一行阅读全文',
  },
  {
    id: 'tools',
    no: '03',
    title: '顺手的工具',
    tagline: '每天都在用的 AI 与效率工具',
    items: [
      { name: 'Cola', meta: 'agent产品', tags: ['邀请码：KOL-TMN3KD83', 'mac下载：colaos.ai'], link: 'https://colaos.ai' },
      { name: 'Typeless', meta: '语音输入法', link: 'https://www.typeless.com/refer?code=QZODE3F' },
      { name: 'Note2MP', meta: '公众号一键发布插件，可关注插件开发者“孙博士研究所”' },
      { name: 'Typora', meta: 'Markdown 编辑器' },
      { name: 'Obsidian', meta: '知识管理本地工具' },
      { name: 'Readwise Reader', meta: '信息聚合平台 Readwise Reader阅读器' },
    ],
  },
  {
    id: 'contact',
    no: '04',
    title: '联系',
    tagline: '有想法、合作或交流，欢迎找到我',
    contacts: CONTACT_LIST,
    footer: '通常在 24 小时内回复邮件',
  },
]

export function sectionCount(section: WorkSection): number {
  if (section.items) return section.items.length
  if (section.contacts) return section.contacts.length
  return 0
}
