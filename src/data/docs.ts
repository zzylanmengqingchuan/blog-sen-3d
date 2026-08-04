// markdown 内容加载：构建期把 src/content/{works,articles}/*.md 作为原始字符串内联，
// 解析极简 frontmatter（key: value，数组用 [a, b]）——避免引入依赖 Buffer 的库。
//
// works/*.md frontmatter：title / description / date / tags[] / repo / cover
// articles/*.md frontmatter：title / description / date / category / tags[] / cover

export interface ContentDoc {
  slug: string
  title?: string
  description?: string
  date?: string
  category?: string
  tags?: string[]
  repo?: string
  cover?: string
  body: string
}

function parseFrontmatter(raw: string): {
  data: Record<string, string | string[]>
  body: string
} {
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw)
  if (!m) return { data: {}, body: raw }
  const data: Record<string, string | string[]> = {}
  for (const line of m[1].split('\n')) {
    const mm = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line.trim())
    if (!mm) continue
    const rawVal = mm[2].trim()
    let val: string | string[]
    if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      val = rawVal
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    } else {
      val = rawVal.replace(/^['"]|['"]$/g, '')
    }
    data[mm[1]] = val
  }
  return { data, body: m[2].trim() }
}

// 正文里的 /covers/ 绝对路径改挂 BASE_URL（GitHub Pages 子路径部署也能命中）
function rebaseAssets(body: string): string {
  const base = import.meta.env.BASE_URL
  return body.replace(/\(\/covers\//g, `(${base}covers/`).replace(/"\/covers\//g, `"${base}covers/`)
}

function load(dir: 'works' | 'articles'): Record<string, ContentDoc> {
  const files = import.meta.glob(`../content/*/*.md`, {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>
  const docs: Record<string, ContentDoc> = {}
  for (const path in files) {
    if (!path.includes(`/content/${dir}/`)) continue
    const slug = path.split('/').pop()!.replace(/\.md$/, '')
    const { data, body } = parseFrontmatter(files[path])
    docs[slug] = { slug, ...(data as object), body: rebaseAssets(body) } as ContentDoc
  }
  return docs
}

const workDocs = load('works')
const articleDocs = load('articles')

export function getWorkDoc(slug?: string): ContentDoc | null {
  return slug ? workDocs[slug] || null : null
}

export function getArticleDoc(slug?: string): ContentDoc | null {
  return slug ? articleDocs[slug] || null : null
}

// 文章列表（按日期倒序），画廊「02 文章」板块的清单数据源
export const ARTICLES: ContentDoc[] = Object.values(articleDocs).sort((a, b) =>
  (b.date || '').localeCompare(a.date || '')
)
