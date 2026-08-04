import type { SVGProps } from 'react'

// 自绘单色平台图标（currentColor），契合深色画面。
// GitHub / X 的 path 取自 my-owner-blog 的 src/pages/contact.astro。

export function GitHubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

export function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function MailIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7" />
    </svg>
  )
}

export function ZsxqIcon(props: SVGProps<SVGSVGElement>) {
  // 星球 + 光环 —— 知识星球
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" xmlns="http://www.w3.org/2000/svg" {...props}>
      <circle cx="12" cy="12" r="6" />
      <path d="M3.3 15.3c-1.6-.7-2.4-1.6-2.1-2.6.4-1.2 2.4-1.9 5.4-1.8m14.1-2.4c1.6.7 2.4 1.6 2.1 2.6-.4 1.2-2.4 1.9-5.4 1.8" />
      <path d="M18.5 6.6c.9 1.5.4 3-1.3 4.6-2.4 2.2-6.3 3.4-9.4 3" />
    </svg>
  )
}

export function WeChatIcon(props: SVGProps<SVGSVGElement>) {
  // 两个对话气泡 —— 微信
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M9.5 4C5.36 4 2 6.91 2 10.5c0 2.02 1.1 3.83 2.83 5-.18.66-.53 1.6-1.02 2.5 1.35-.2 2.6-.8 3.44-1.34.71.16 1.46.25 2.25.25h.35A5.98 5.98 0 0 1 9.6 15c0-3.31 3.13-6 7-6 .29 0 .57.02.85.04C16.8 6.22 13.5 4 9.5 4zm-2 3.25a.88.88 0 1 1 0 1.75.88.88 0 0 1 0-1.75zm4.5 0a.88.88 0 1 1 0 1.75.88.88 0 0 1 0-1.75zM16.5 10c-3.31 0-6 2.24-6 5s2.69 5 6 5c.62 0 1.21-.08 1.77-.22.7.44 1.67.92 2.73 1.1-.4-.74-.66-1.5-.8-2.13C21.61 17.87 22.5 16.5 22.5 15c0-2.76-2.69-5-6-5zm-2.13 2.5a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5zm4.25 0a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5z" />
    </svg>
  )
}

export function ColaIcon(props: SVGProps<SVGSVGElement>) {
  // 玻璃杯 + 吸管 —— Cola
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M6 3h12l-1.5 18h-9L6 3z" />
      <path d="M6.6 9h10.8" />
      <path d="M13 3l2-2" />
    </svg>
  )
}

export const SOCIAL_ICONS = {
  github: GitHubIcon,
  x: XIcon,
  mail: MailIcon,
  zsxq: ZsxqIcon,
  wechat: WeChatIcon,
  cola: ColaIcon,
}
