import { motion } from 'framer-motion'
import { SOCIAL_ICONS } from './SocialIcons'
import { RESUME_TITLE, RESUME_ENTRIES, type ResumeEntry } from '../data/resume'
import { SOCIAL_BUTTONS } from '../data/contact'

const EASE = [0.22, 1, 0.36, 1]
const containerV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
}
const itemV = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
}

function Entry({ entry, index }: { entry: ResumeEntry; index: number }) {
  return (
    <motion.div
      className="tl-entry"
      data-point={`focus-${index + 1}`}
      variants={containerV}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-12% 0px -12% 0px' }}
    >
      <motion.span className="tl-dot" variants={itemV} aria-hidden="true" />
      <div className="tl-body">
        <motion.div className="tl-period" variants={itemV}>
          {entry.period}
          <span className={`tl-chip is-${entry.kind === '教育' ? 'edu' : 'growth'}`}>{entry.kind}</span>
        </motion.div>
        <motion.div className="tl-head" variants={itemV}>
          {entry.cover && (
            <span className="tl-logo-chip">
              <img src={entry.cover} alt={entry.place} loading="lazy" />
            </span>
          )}
          <h3 className="tl-place">{entry.place}</h3>
        </motion.div>
        {entry.sub && (
          <motion.div className="tl-role" variants={itemV}>
            {entry.sub}
          </motion.div>
        )}
        <motion.p className="tl-desc" variants={itemV}>
          {entry.desc}
        </motion.p>
      </div>
    </motion.div>
  )
}

export default function Resume() {
  return (
    <section className="resume" lang="zh">
      <motion.h2
        className="resume-title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {RESUME_TITLE}
      </motion.h2>
      <div className="timeline">
        {RESUME_ENTRIES.map((e, i) => (
          <Entry key={i} entry={e} index={i} />
        ))}
        {/* 时间轴收尾：社交按钮一排 */}
        <motion.div
          className="tl-social"
          variants={containerV}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-8% 0px' }}
        >
          <motion.div className="tl-social-label" variants={itemV}>
            找到我
          </motion.div>
          <motion.div className="tl-logos" variants={itemV}>
            {SOCIAL_BUTTONS.map((l) => {
              const Icon = SOCIAL_ICONS[l.id as keyof typeof SOCIAL_ICONS]
              const inner = <Icon />
              return l.href ? (
                <a
                  key={l.id + l.label}
                  className="tl-logo"
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  title={`${l.label} · ${l.value}`}
                >
                  {inner}
                </a>
              ) : (
                <span key={l.id + l.value} className="tl-logo is-static" title={`${l.label} · ${l.value}`}>
                  {inner}
                </span>
              )
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
