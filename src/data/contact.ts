// 社交媒体 + 联系方式。
// 内容来源：my-owner-blog 的 src/data/social.ts 与 src/pages/contact.astro。

export interface SocialLink {
  id: string // 对应 ui/SocialIcons.tsx 的图标 key
  label: string
  value: string
  href?: string // 无链接时纯展示 value
}

// 时间轴结束后的一排圆形按钮（有链接的）
export const SOCIAL_BUTTONS: SocialLink[] = [
  { id: 'github', label: 'GitHub', value: 'zzylanmengqingchuan', href: 'https://github.com/zzylanmengqingchuan' },
  { id: 'x', label: 'X', value: '@zzy17813100102', href: 'https://x.com/zzy17813100102' },
  { id: 'mail', label: '邮箱', value: '3258580458@qq.com', href: 'mailto:3258580458@qq.com' },
  { id: 'zsxq', label: '知识星球', value: '象牙塔研习社', href: 'https://wx.zsxq.com/group/28882558852421' },
  { id: 'wechat', label: '微信公众号', value: '阑梦清川' },
]

// 画廊末尾「联系」卡片列出的全部方式
export const CONTACT_LIST: SocialLink[] = [
  { id: 'github', label: 'GitHub', value: 'zzylanmengqingchuan', href: 'https://github.com/zzylanmengqingchuan' },
  { id: 'x', label: 'X / Twitter', value: '@zzy17813100102', href: 'https://x.com/zzy17813100102' },
  { id: 'zsxq', label: '知识星球', value: '象牙塔研习社', href: 'https://wx.zsxq.com/group/28882558852421' },
  { id: 'mail', label: '邮箱', value: '3258580458@qq.com', href: 'mailto:3258580458@qq.com' },
  { id: 'wechat', label: '微信公众号', value: '阑梦清川' },
  { id: 'wechat', label: '微信公众号', value: '阿川的知识管理' },
  { id: 'cola', label: '通过 Cola 添加我', value: 'zhu_zhaoyu_0d13.' },
]
