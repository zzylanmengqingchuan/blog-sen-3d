import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

// 全屏加载遮罩：读取 three LoadingManager 进度（useProgress），
// 资源加载完（或确认无异步资源）后淡出并卸载，确保进入时场景已就绪。
// 纯动态 UI：随真实进度填充的旋转圆环，无文字。
export default function LoadingScreen() {
  const { progress, active } = useProgress()
  // reached：进度是否到过 100%（或确认无加载任务；单向 false→true）
  const [reached, setReached] = useState(false)
  const [hiding, setHiding] = useState(false) // 开始淡出
  const [removed, setRemoved] = useState(false) // 彻底卸载
  const peak = useRef(0)
  peak.current = Math.max(peak.current, Math.min(Math.max(progress, 0), 100))

  useEffect(() => {
    if (progress >= 100) setReached(true)
  }, [progress])

  // 本项目 3D 主体为程序化生成、无异步模型：首帧后若 LoadingManager 空闲即视为就绪
  useEffect(() => {
    const t = setTimeout(() => {
      if (!active) setReached(true)
    }, 600)
    return () => clearTimeout(t)
  }, [active])

  // 就绪后：停留片刻 → 淡出 → 卸载（一次性，锁定不受后续进度变化影响）
  useEffect(() => {
    if (!reached) return
    const t1 = setTimeout(() => setHiding(true), 400)
    const t2 = setTimeout(() => setRemoved(true), 1100)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [reached])

  if (removed) return null

  const R = 34
  const C = 2 * Math.PI * R
  const offset = C * (1 - peak.current / 100)

  return (
    <div className={`loading-screen${hiding ? ' is-hidden' : ''}`} aria-hidden="true">
      <div className="loading-ring">
        <svg viewBox="0 0 80 80">
          <circle className="lr-track" cx="40" cy="40" r={R} />
          <circle
            className="lr-arc"
            cx="40"
            cy="40"
            r={R}
            style={{ strokeDasharray: C, strokeDashoffset: offset }}
          />
        </svg>
      </div>
    </div>
  )
}
