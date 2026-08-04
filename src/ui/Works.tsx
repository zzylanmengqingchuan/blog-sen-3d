import { useEffect, useRef, useState, type Ref } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { SECTIONS, WORKS_TITLE, WORKS_HINT, type WorkListItem, type WorkSection } from '../data/works'
import { getWorkDoc, getArticleDoc, type ContentDoc } from '../data/docs'
import { SOCIAL_ICONS } from './SocialIcons'

const EASE = [0.22, 1, 0.36, 1]
const BASE = import.meta.env.BASE_URL

// 极简清单的一行：标题靠左、数据(日期/标签)靠右、发丝线分隔；整行可点开全屏详情
function WorkLine({ item, onOpen }: { item: WorkListItem; onOpen: (item: WorkListItem) => void }) {
  const hasMeta = item.meta || (item.tags && item.tags.length)
  return (
    <li className="wk-line">
      <button className="wk-line-btn" onClick={() => onOpen(item)}>
        <span className="wk-line-name">{item.name}</span>
        {hasMeta && (
          <span className="wk-line-meta">
            {item.meta && <span className="wk-line-num">{item.meta}</span>}
            {item.tags &&
              item.tags.map((t, i) => (
                <span key={i} className="wk-line-tag">
                  {t}
                </span>
              ))}
          </span>
        )}
      </button>
    </li>
  )
}

// 一张全高板块卡：编号 + 标题 + 右侧小横图 + 清单（或联系方式）
function SectionCard({
  section,
  onOpen,
}: {
  section: WorkSection
  onOpen: (item: WorkListItem, section: WorkSection) => void
}) {
  const [coverError, setCoverError] = useState(false)
  return (
    <div className="wk-card">
      <div className="wk-card-head">
        <span className="wk-card-no">{section.no}</span>
        <h3 className="wk-card-title">{section.title}</h3>
        <span className="wk-card-tagline">{section.tagline}</span>
      </div>
      {section.cover && !coverError && (
        <div className="wk-card-cover">
          <img src={section.cover} alt="" loading="lazy" onError={() => setCoverError(true)} />
        </div>
      )}
      <div className="wk-card-body">
        {section.items && (
          <ul className="wk-list">
            {section.items.map((it, i) => (
              <WorkLine key={i} item={it} onOpen={(item) => onOpen(item, section)} />
            ))}
          </ul>
        )}

        {section.contacts && (
          <ul className="wk-contact">
            {section.contacts.map((c, i) => {
              const Icon = SOCIAL_ICONS[c.id as keyof typeof SOCIAL_ICONS]
              const row = (
                <>
                  <span className="wk-contact-icon">{Icon && <Icon />}</span>
                  <span className="wk-contact-label">{c.label}</span>
                  <span className="wk-contact-value">{c.value}</span>
                </>
              )
              return (
                <li key={i} className="wk-contact-row">
                  {c.href ? (
                    <a href={c.href} target="_blank" rel="noopener noreferrer">
                      {row}
                    </a>
                  ) : (
                    <span className="wk-contact-static">{row}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {section.footer && (
          <div className="wk-foot">
            <p className="wk-foot-line">{section.footer}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// 全屏沉浸详情：渲染条目的 md（banner + 标题 + markdown 正文 + 外链）；
// 无 md 时回退到标题 + 简介 + 可选外链（如工具条目）
function WorkDetail({
  item,
  doc,
  visitLabel,
  onClose,
}: {
  item: WorkListItem
  doc: ContentDoc | null
  visitLabel: string
  onClose: () => void
}) {
  const [bannerError, setBannerError] = useState(false)
  const title = (doc && doc.title) || item.name
  // 封面：本地 /covers/ 挂 BASE_URL，外部 URL 直接用
  let banner = doc && doc.cover
  if (banner && banner.startsWith('/')) banner = BASE + banner.slice(1)
  // 有 md 详情时展示完整信息；无 md 时保留标签 + 统一占位简介
  const link = doc ? doc.repo || item.link : item.link
  const tags = doc ? doc.tags || item.tags : item.tags
  const sub = doc
    ? [item.meta, doc.category].filter(Boolean).join('  ·  ')
    : item.meta || ''

  return (
    <>
      <motion.div
        className="wk-detail-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      />
      <motion.div
        className="wk-detail"
        initial={{ opacity: 0, scale: 0.985, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.99, y: 6 }}
        transition={{ duration: 0.42, ease: EASE }}
      >
        <button className="wk-detail-close" onClick={onClose} aria-label="返回">
          ✕
        </button>

        {banner && !bannerError ? (
          <div className="wk-detail-banner">
            <img src={banner} alt={title} onError={() => setBannerError(true)} />
          </div>
        ) : (
          <div className="wk-detail-banner is-ph" aria-hidden="true">
            <span className="wk-detail-ph-text">{title}</span>
          </div>
        )}

        <article className="wk-detail-article">
          <header className="wk-detail-head">
            <h3 className="wk-detail-title">{title}</h3>
            {sub && <div className="wk-detail-sub">{sub}</div>}
            {tags && tags.length > 0 && (
              <div className="wk-detail-tags">
                {tags.map((t, i) => (
                  <span key={i} className="wk-badge">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </header>

          {doc && doc.body ? (
            <div className="wk-md">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                {doc.body}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="wk-detail-desc">{item.meta || item.name}</p>
          )}

          {link && (
            <a className="wk-detail-link" href={link} target="_blank" rel="noopener noreferrer">
              {visitLabel} <span aria-hidden="true">↗</span>
            </a>
          )}
        </article>
      </motion.div>
    </>
  )
}

export default function Works({ innerRef }: { innerRef: Ref<HTMLElement> }) {
  const sections = SECTIONS
  const count = sections.length

  // 当前打开详情的条目（记录所属板块以决定 doc 来源与按钮文案）
  const [active, setActive] = useState<{ item: WorkListItem; section: WorkSection } | null>(null)

  // 竖滚 pin 转横移：测量整排卡片的实际可横移距离（px），竖滚进度 → 横移
  const galleryRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: galleryRef,
    offset: ['start start', 'end end'],
  })

  // track 实际宽度 - 视口宽 = 需要横移的距离；随尺寸变化重测
  const [scrollRange, setScrollRange] = useState(0)
  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const measure = () => setScrollRange(Math.max(0, el.scrollWidth - window.innerWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [count])

  // px 数值插值；竖滚行程与横移 1:1
  const x = useTransform(scrollYProgress, [0, 1], [0, -scrollRange])
  // 横移到底时「继续下滑」提示渐隐
  const hintOpacity = useTransform(scrollYProgress, [0.85, 1], [1, 0])

  // 详情打开时锁滚动 + ESC 关闭
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setActive(null)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [active])

  const activeDoc = active
    ? active.section.docDir === 'articles'
      ? getArticleDoc(active.item.slug)
      : active.section.docDir === 'works'
        ? getWorkDoc(active.item.slug)
        : null
    : null
  const visitLabel = active?.section.docDir === 'works' ? '访问仓库' : '访问链接'

  return (
    <section className="works" lang="zh" ref={innerRef}>
      <div
        className="wk-gallery"
        ref={galleryRef}
        style={{ height: `calc(100vh + ${scrollRange}px)` }}
      >
        <div className="wk-gallery-sticky">
          <span className="wk-gallery-title">{WORKS_TITLE}</span>

          <motion.div className="wk-track" ref={trackRef} style={{ x }}>
            {sections.map((s) => (
              <SectionCard key={s.id} section={s} onOpen={(item, section) => setActive({ item, section })} />
            ))}
          </motion.div>

          <div className="wk-progress" aria-hidden="true">
            <motion.div className="wk-progress-fill" style={{ scaleX: scrollYProgress }} />
          </div>
          <motion.span className="wk-hint" style={{ opacity: hintOpacity }} aria-hidden="true">
            {WORKS_HINT}
          </motion.span>
        </div>
      </div>

      <AnimatePresence>
        {active && (
          <WorkDetail
            key={active.item.slug || active.item.name}
            item={active.item}
            doc={activeDoc}
            visitLabel={visitLabel}
            onClose={() => setActive(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
