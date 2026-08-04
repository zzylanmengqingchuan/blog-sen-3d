import { Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import * as THREE from 'three'
import Scene from './scene/Scene'
import NoiseOverlay from './ui/NoiseOverlay'
import Resume from './ui/Resume'
import Works from './ui/Works'
import LoadingScreen from './ui/LoadingScreen'
import { useStore } from './store'

function Backdrop() {
  // 点击空白处收起详情
  const setActive = useStore((s) => s.setActive)
  return (
    <mesh position={[0, 0, -40]} onClick={() => setActive(null)}>
      <planeGeometry args={[600, 300]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

// Hero 文案：取自 my-owner-blog 的 src/pages/about.astro（原文）
const HERO = {
  title: '阑梦清川',
  motto: '想都是问题，做才是答案。',
  paragraphs: [
    '我目前是一名软件工程专业的学生，也是一名长期写作者。过去几年，我持续记录自己的学习、工具使用、AI 实践和成长经历。',
    '我关注 AI Agent、知识管理、读书笔记和内容创作。对我来说，写作既是整理知识的方式，也是和自己对话的过程。',
    '阿川 Blog 会持续收纳我的文章、项目、开源工具和阶段性思考。希望这些内容能让你更具体地认识我。',
  ],
}

function Hero({ cueOpacity }: { cueOpacity: MotionValue<number> }) {
  // 用全局 scrollY 驱动（不用 target 进度）：保证零滚动时完全清晰、不透明
  const { scrollY } = useScroll()
  const blur = useTransform(scrollY, [0, 360], ['blur(0px)', 'blur(16px)'])
  const opacity = useTransform(scrollY, [0, 360], [1, 0])
  // 视差：标题上升更快、字距随滚动拉开；正文上升慢一点
  const titleY = useTransform(scrollY, [0, 600], [0, -96])
  const bodyY = useTransform(scrollY, [0, 600], [0, -52])
  const titleSpacing = useTransform(scrollY, [0, 600], ['0.01em', '0.42em'])
  return (
    <section className="hero">
      <motion.div className="about" lang="zh" style={{ filter: blur, opacity }}>
        {/* 入场动画放内层，避免其 fill 锁住 opacity 覆盖外层滚动 opacity */}
        <div className="about-intro">
          <motion.h1 className="about-title" style={{ y: titleY, letterSpacing: titleSpacing }}>
            {HERO.title}
          </motion.h1>
          <motion.p className="about-motto" style={{ y: bodyY }}>
            {HERO.motto}
          </motion.p>
          {HERO.paragraphs.map((p, i) => (
            <motion.p key={i} className="about-body" style={{ y: bodyY }}>
              {p}
            </motion.p>
          ))}
        </div>
      </motion.div>
      <motion.div className="scroll-cue" style={{ opacity: cueOpacity }} aria-hidden="true">
        <span className="scroll-cue-label">向下滚动</span>
        <span className="scroll-cue-track">
          <span className="scroll-cue-dot" />
        </span>
      </motion.div>
    </section>
  )
}

export default function App() {
  const { scrollY } = useScroll()
  // 作品区蒙层：以作品区顶部从视口底进入到视口中部的进度，驱动 3D 渐暗
  const worksRef = useRef(null)
  const { scrollYProgress: worksProgress } = useScroll({
    target: worksRef,
    offset: ['start end', 'start center'],
  })
  const fogBg = useTransform(
    worksProgress,
    [0, 1],
    ['rgba(8, 11, 18, 0)', 'rgba(8, 11, 18, 0.41)']
  )
  // 滚动渐暗：离开首屏后压暗 3D 场景，保证履历文字可读
  const scrimOpacity = useTransform(scrollY, [0, 520], [0, 0.4])
  // 首屏滚动提示随之淡出
  const cueOpacity = useTransform(scrollY, [0, 160], [1, 0])
  // 磨砂右轨：进入履历区后淡入（首屏不磨砂）
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const railOpacity = useTransform(scrollY, [vh * 0.5, vh * 1.1], [0, 1])
  // 首屏装饰画框/角标：滚动后淡出
  const heroChromeOpacity = useTransform(scrollY, [0, 280], [1, 0])
  // 首屏底部柔暗渐变层（压暗亮绿场景、保证 Hero 文字对比度）：随滚动淡出
  const heroShadeOpacity = useTransform(scrollY, [0, 300], [1, 0])

  return (
    <>
      {/* 加载遮罩：场景就绪前覆盖全屏，完成后淡出 */}
      <LoadingScreen />

      {/* 固定的 3D 背景 */}
      <div className="scene-bg">
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={[1, 1.5]}
          camera={{ position: [-1.6, 2.1, 11.5], fov: 39, near: 0.1, far: 500 }}
          gl={{ antialias: false, stencil: false, depth: true, toneMapping: THREE.ACESFilmicToneMapping }}
        >
          <color attach="background" args={['#0a0e16']} />
          <Suspense fallback={null}>
            <Backdrop />
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      {/* 滚动渐暗蒙层 */}
      <motion.div className="scrim" style={{ opacity: scrimOpacity }} aria-hidden="true" />

      {/* 首屏底部柔暗渐变层：压在 3D 之上、内容之下，滚动后淡出 */}
      <motion.div className="hero-shade" style={{ opacity: heroShadeOpacity }} aria-hidden="true" />

      {/* 作品区固定蒙层 */}
      <motion.div className="stage-fog" style={{ background: fogBg }} aria-hidden="true" />

      {/* 固定磨砂右轨（进入履历区淡入） */}
      <motion.div className="glass-rail" style={{ opacity: railOpacity }} aria-hidden="true" />

      {/* 首屏装饰：发丝内框 + 四角定位标 + 角标元数据（随滚动淡出） */}
      <motion.div className="hero-chrome" style={{ opacity: heroChromeOpacity }} aria-hidden="true">
        <div className="hero-frame" />
        <span className="hero-mark tl">+</span>
        <span className="hero-mark tr">+</span>
        <span className="hero-mark bl">+</span>
        <span className="hero-mark br">+</span>
        <div className="hero-meta hm-tl">
          <span className="hm-name">阑梦清川</span>
          <span>AI 爱好者 · 内容创作者</span>
        </div>
        <div className="hero-meta hm-tr">阿川 Blog</div>
        <div className="hero-meta hm-bl">AI Agent · 写作 · 知识管理</div>
        <div className="hero-meta hm-right">软件工程 · 天津</div>
      </motion.div>

      {/* 全屏胶片噪点蒙层（multiply 混合） */}
      <NoiseOverlay />

      {/* 可滚动内容 */}
      <main className="content">
        <Hero cueOpacity={cueOpacity} />
        <Resume />
        <Works innerRef={worksRef} />
        <footer className="site-footer">© 阑梦清川 · 阿川 Blog</footer>
      </main>
    </>
  )
}
