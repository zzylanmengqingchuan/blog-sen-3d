import { Suspense, useMemo, useRef, useEffect, type MutableRefObject } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import { EffectComposer, Bloom, DepthOfField, SMAA } from '@react-three/postprocessing'
import * as THREE from 'three'
import {
  TIMELINE_NODES,
  FRAMES_PER_NODE,
  RESUME_FRAMES,
  WORKS_ENTRANCE,
  TOTAL_FRAMES,
  buildCameraKeys,
  buildKeyFrames,
  sampleCameraPath,
} from '../data/cameraPath'

// ============================================================================
// 3D 场景：「线稿手办」风 Q 版人物 + 纯代码相机路径 + 眼睛跟随 + DoF/Bloom/SMAA。
//
// 3D 主体 PersonScene：严格按站主的头像线条画（黑白线稿）用 three 基元程序化复刻——
// 配色就是画里的单色语言：纸白（脸/白衣/手）+ 近黑（发/眼镜/眼/笔记本/椅），
// 白色主要部件带黑色漫画描边（drei <Outlines>），靠光影出立体感，像「会动的线稿」。
// 造型逐项对照原画：蓬松凌乱带翘发的黑发、黑色细框大圆眼镜（视觉焦点）、
// 眼镜后的小黑豆点眼、简笔鼻/微笑、左手肘撑桌拳头托下巴（头微侧靠）、
// 右手前伸放键盘、黑色翻盖笔记本（盖上白色圆点）、白面黑腿桌 + 黑色椅背。
// 所有部件坐标/尺寸都是普通常量，可直接微调。
//
// 相机路径由 data/cameraPath.ts 纯代码生成（滚动 → 帧 → 关键帧插值），与主体解耦；
// 眼睛（eye1 / eye2）跟随光标：屏幕投影 + yaw/pitch + slerp 平滑 + 近距离斗鸡眼，移动端关闭。
// ============================================================================

const M = TIMELINE_NODES // 时间轴节点数（= 履历条数），唯一真源见 data/cameraPath.ts
const NODE_LINE = 0.3 // 节点「终点」参考线：条目顶部到达视口该高度（从上 30%）时锁定为该节点

// 相机关键帧与帧号：由节点数参数化生成
const KEYS = buildCameraKeys(M)
const KEY_FRAMES = buildKeyFrames(M)

// 配色：严格按线条画的黑白单色语言（无肤色、无彩色）
const PAPER = '#f5f1e8' // 脸 / 耳朵 / 手 / 白衣（纸白）
const COLLAR = '#e8e4da' // 领口（略灰的白，分出层次）
const INK = '#1a1a1a' // 头发 / 眼镜 / 眼睛 / 笔记本 / 椅子（近黑）
const TABLE = '#d8d4c8' // 桌面浅灰
const LEGS = '#2a2a2a' // 桌腿深色
const OUTLINE = '#1a1a1a' // 漫画描边

const D2R = THREE.MathUtils.degToRad

// 上下渐变背景球（包裹相机），两端颜色可调
function GradientBackground() {
  const top = '#6f906f'
  const bottom = '#dbd3b5'
  const steep = 1.4

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uSteep: { value: 1 },
    }),
    []
  )
  uniforms.uTop.value.set(top)
  uniforms.uBottom.value.set(bottom)
  uniforms.uSteep.value = steep

  return (
    <mesh scale={100}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform float uSteep;
          varying vec3 vDir;
          void main() {
            float t = clamp(vDir.y * uSteep * 0.5 + 0.5, 0.0, 1.0);
            gl_FragColor = vec4(mix(uBottom, uTop, t), 1.0);
          }
        `}
      />
    </mesh>
  )
}

// 所有光源（半球 + 暖主光 + 冷补光 + 弱正面补光）
function Lights() {
  const c = {
    hemiIntensity: 1.35,
    hemiSky: '#ffffff',
    hemiGround: '#404040',
    keyIntensity: 2.35,
    keyColor: '#ffd9c6',
    keyPos: [5, 8, 5] as [number, number, number],
    fillIntensity: 2.25,
    fillColor: '#9fc6ff',
    fillPos: [-5, 4, -4] as [number, number, number],
  }
  return (
    <>
      <hemisphereLight args={[c.hemiSky, c.hemiGround, c.hemiIntensity]} />
      <directionalLight
        position={c.keyPos}
        intensity={c.keyIntensity}
        color={c.keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={c.fillPos} intensity={c.fillIntensity} color={c.fillColor} />
      {/* 弱正面补光：给脸部/桌面一点立体感，避免正脸死白 */}
      <directionalLight position={[0.5, 3.2, 9]} intensity={0.55} color={'#fff2e0'} />
    </>
  )
}

// 两点之间的胶囊肢体（from → to，端点带半球帽，关节自然衔接）
function Limb({
  from,
  to,
  r = 0.14,
  color = PAPER,
}: {
  from: [number, number, number]
  to: [number, number, number]
  r?: number
  color?: string
}) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const dir = b.clone().sub(a)
    const len = Math.max(0.01, dir.length() - r * 0.5)
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    )
    const pos = a.clone().add(b).multiplyScalar(0.5)
    return { pos, quat, len }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <capsuleGeometry args={[r, len, 6, 14]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  )
}

type EyeEntry = { obj: THREE.Object3D; base: THREE.Quaternion; x: number; sx: number }

// 「线稿手办」Q 版人物坐在桌前用笔记本（严格按头像线条画复刻）。
// 部件一览：
//   纸白椭圆脸（黑色描边）+ 耳朵；黑色蓬松乱发（发盖 + 斜扫刘海 + 翘起尖发块 + 鬓角）
//   黑色细框大圆眼镜（双 torus + 横梁，视觉焦点）+ eye1/eye2 小黑豆点眼（偏心轨道实现注视）
//   简笔眉毛/鼻/微笑（黑色小胶囊/弧段）
//   白色宽松长袖躯干（黑色描边）+ 领口；左臂肘撑桌、拳头托下巴；右臂前伸放键盘
//   黑色翻盖笔记本（盖上白色圆点）+ 浅灰桌面细黑腿桌 + 黑色椅背
function PersonScene({ eyesRef }: { eyesRef: MutableRefObject<EyeEntry[]> }) {
  const groupRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const eye1 = useRef<THREE.Group>(null)
  const eye2 = useRef<THREE.Group>(null)

  // 眼球注册：记录基准朝向与左右（sx 用于斗鸡眼内转方向）
  useEffect(() => {
    eyesRef.current = [
      { obj: eye1.current!, base: eye1.current!.quaternion.clone(), x: eye1.current!.position.x, sx: -1 },
      { obj: eye2.current!, base: eye2.current!.quaternion.clone(), x: eye2.current!.position.x, sx: 1 },
    ]
  }, [eyesRef])

  // idle：整体轻微呼吸浮动 + 头部微小摆动
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const g = groupRef.current
    if (g) {
      g.position.y = Math.sin(t * 0.9) * 0.03
      g.rotation.y = Math.sin(t * 0.3) * 0.02
    }
    const h = headRef.current
    if (h) {
      h.rotation.x = Math.sin(t * 0.7) * 0.025
      h.rotation.z = 0.06 + Math.sin(t * 0.45) * 0.02 // 基准向左手微侧（靠向托下巴的拳头）
    }
  })

  return (
    <group ref={groupRef}>
      {/* ---------- 桌子：浅灰桌面 + 细黑腿 ---------- */}
      <mesh position={[0, 1.3, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.12, 1.4]} />
        <meshStandardMaterial color={TABLE} roughness={0.85} flatShading />
      </mesh>
      {([[-1.5, -0.25], [1.5, -0.25], [-1.5, 0.85], [1.5, 0.85]] as const).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.62, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.24, 10]} />
          <meshStandardMaterial color={LEGS} roughness={0.7} flatShading />
        </mesh>
      ))}

      {/* ---------- 椅子（黑色，椅背在身后露出） ---------- */}
      <mesh position={[0.1, 0.8, -0.7]} castShadow>
        <boxGeometry args={[1.0, 0.09, 0.9]} />
        <meshStandardMaterial color={INK} roughness={0.7} flatShading />
      </mesh>
      <mesh position={[0.1, 1.35, -1.15]} castShadow>
        <boxGeometry args={[1.05, 1.0, 0.09]} />
        <meshStandardMaterial color={INK} roughness={0.7} flatShading />
      </mesh>
      {([[-0.32, -1.06], [0.52, -1.06], [-0.32, -0.34], [0.52, -0.34]] as const).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.38, z]}>
          <cylinderGeometry args={[0.04, 0.04, 0.76, 8]} />
          <meshStandardMaterial color={INK} roughness={0.7} flatShading />
        </mesh>
      ))}

      {/* ---------- 笔记本电脑：黑色底座 + 屏幕盖（夹角约 100°），盖背对相机、中央白色圆点 ---------- */}
      <group position={[-0.45, 1.385, 0.35]}>
        <mesh castShadow>
          <boxGeometry args={[0.95, 0.05, 0.66]} />
          <meshStandardMaterial color={INK} roughness={0.55} />
        </mesh>
        {/* 铰链在远离人物的一边（+z），屏幕盖向后倾 10°（与底座夹角 100°） */}
        <group position={[0, 0.025, 0.33]} rotation={[D2R(10), 0, 0]}>
          <mesh position={[0, 0.31, 0]} castShadow>
            <boxGeometry args={[0.95, 0.62, 0.045]} />
            <meshStandardMaterial color={INK} roughness={0.55} />
          </mesh>
          {/* 盖上的白色圆点 logo（朝向相机一侧） */}
          <mesh position={[0, 0.31, 0.028]}>
            <circleGeometry args={[0.08, 24]} />
            <meshStandardMaterial color={PAPER} roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* ---------- 躯干（白色宽松长袖，略前倾，黑色描边） + 领口 + 脖子 ---------- */}
      <mesh position={[0, 1.72, -0.5]} rotation={[0.1, 0, 0]} castShadow>
        <capsuleGeometry args={[0.6, 0.5, 8, 20]} />
        <meshStandardMaterial color={PAPER} roughness={0.85} flatShading />
        <Outlines thickness={0.024} color={OUTLINE} />
      </mesh>
      <mesh position={[0, 2.18, -0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.07, 10, 24]} />
        <meshStandardMaterial color={COLLAR} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.3, -0.35]}>
        <cylinderGeometry args={[0.16, 0.18, 0.3, 12]} />
        <meshStandardMaterial color={PAPER} roughness={0.8} />
      </mesh>

      {/* ---------- 撑下巴的手臂（左：肩 → 肘撑桌面 → 小臂竖起 → 拳头托下颌） ---------- */}
      <Limb from={[-0.55, 2.0, -0.45]} to={[-0.95, 1.38, 0.1]} r={0.16} color={PAPER} />
      <Limb from={[-0.95, 1.38, 0.1]} to={[-0.62, 2.26, -0.02]} r={0.14} color={PAPER} />
      <mesh position={[-0.62, 2.26, -0.02]} castShadow>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshStandardMaterial color={PAPER} roughness={0.8} />
        <Outlines thickness={0.012} color={OUTLINE} />
      </mesh>

      {/* ---------- 打字的手臂（右：肩 → 肘 → 手前伸放键盘） ---------- */}
      <Limb from={[0.58, 2.0, -0.45]} to={[0.78, 1.52, -0.08]} r={0.16} color={PAPER} />
      <Limb from={[0.78, 1.52, -0.08]} to={[-0.02, 1.45, 0.38]} r={0.14} color={PAPER} />
      <mesh position={[-0.02, 1.45, 0.38]} castShadow>
        <sphereGeometry args={[0.14, 16, 12]} />
        <meshStandardMaterial color={PAPER} roughness={0.8} />
        <Outlines thickness={0.012} color={OUTLINE} />
      </mesh>

      {/* ---------- 头部组（idle 微摆动；五官/眼镜/头发都挂在这里） ---------- */}
      <group ref={headRef} position={[0, 2.62, -0.28]}>
        {/* 脸：纸白略椭圆球 + 黑色描边 */}
        <mesh scale={[0.95, 1.02, 0.92]} castShadow>
          <sphereGeometry args={[0.62, 28, 22]} />
          <meshStandardMaterial color={PAPER} roughness={0.8} />
          <Outlines thickness={0.024} color={OUTLINE} />
        </mesh>
        {/* 耳朵（贴两侧） */}
        <mesh position={[-0.58, -0.02, 0.0]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshStandardMaterial color={PAPER} roughness={0.8} />
          <Outlines thickness={0.01} color={OUTLINE} />
        </mesh>
        <mesh position={[0.58, -0.02, 0.0]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshStandardMaterial color={PAPER} roughness={0.8} />
          <Outlines thickness={0.01} color={OUTLINE} />
        </mesh>

        {/* 蓬松乱发：整体发盖（罩头顶偏后）+ 斜扫刘海 + 向左后方翘起的尖发块 + 鬓角 */}
        <mesh position={[-0.03, 0.16, -0.1]} scale={[1.06, 0.94, 1.02]} castShadow>
          <sphereGeometry args={[0.64, 28, 20]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        {/* 刘海：斜扫过前额（左低右高，两块拼出折线感） */}
        <mesh position={[-0.12, 0.34, 0.32]} rotation={[0, 0, D2R(-14)]} scale={[1.9, 0.55, 0.75]}>
          <sphereGeometry args={[0.24, 16, 12]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[-0.38, 0.26, 0.3]} rotation={[0, 0, D2R(-30)]} scale={[1.0, 0.5, 0.7]}>
          <sphereGeometry args={[0.2, 14, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        {/* 翘起尖发块（cone，向左后方翘） */}
        <mesh position={[-0.28, 0.72, -0.12]} rotation={[D2R(-12), 0, D2R(38)]}>
          <coneGeometry args={[0.17, 0.5, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0.08, 0.78, -0.16]} rotation={[D2R(-16), 0, D2R(20)]}>
          <coneGeometry args={[0.15, 0.45, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0.4, 0.62, -0.18]} rotation={[D2R(-10), 0, D2R(-12)]}>
          <coneGeometry args={[0.13, 0.38, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        {/* 左侧被风吹起的大发团（画里头发整体向左飘） */}
        <mesh position={[-0.42, 0.3, -0.05]} scale={[1.1, 0.85, 0.9]}>
          <sphereGeometry args={[0.3, 16, 12]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        {/* 鬓角（两侧到耳上） */}
        <mesh position={[-0.53, 0.05, 0.08]} scale={[0.55, 1.0, 0.7]}>
          <sphereGeometry args={[0.18, 12, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0.53, 0.05, 0.08]} scale={[0.55, 1.0, 0.7]}>
          <sphereGeometry args={[0.18, 12, 10]} />
          <meshStandardMaterial color={INK} roughness={0.6} flatShading />
        </mesh>

        {/* 圆眼镜：黑色细框大圆环（视觉焦点）+ 一小段横梁 */}
        <mesh position={[-0.23, 0.04, 0.54]}>
          <torusGeometry args={[0.2, 0.022, 10, 32]} />
          <meshStandardMaterial color={INK} roughness={0.4} />
        </mesh>
        <mesh position={[0.23, 0.04, 0.54]}>
          <torusGeometry args={[0.2, 0.022, 10, 32]} />
          <meshStandardMaterial color={INK} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.07, 0.55]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.08, 8]} />
          <meshStandardMaterial color={INK} roughness={0.4} />
        </mesh>

        {/* 眉毛：两小段黑色斜线（内端微挑，画里的温和表情） */}
        <mesh position={[-0.24, 0.28, 0.52]} rotation={[0, 0, D2R(18)]}>
          <capsuleGeometry args={[0.018, 0.1, 4, 8]} />
          <meshStandardMaterial color={INK} roughness={0.5} />
        </mesh>
        <mesh position={[0.24, 0.28, 0.52]} rotation={[0, 0, D2R(-18)]}>
          <capsuleGeometry args={[0.018, 0.1, 4, 8]} />
          <meshStandardMaterial color={INK} roughness={0.5} />
        </mesh>

        {/* 豆点眼：eye1（左）/ eye2（右），黑色小点偏心挂在组上，整组旋转 → 豆点在镜片内移动 */}
        <group ref={eye1} name="eye1" position={[-0.23, 0.04, 0.53]}>
          <mesh position={[0, 0, 0.055]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color={INK} roughness={0.35} />
          </mesh>
        </group>
        <group ref={eye2} name="eye2" position={[0.23, 0.04, 0.53]}>
          <mesh position={[0, 0, 0.055]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color={INK} roughness={0.35} />
          </mesh>
        </group>

        {/* 鼻子（一小竖点） + 淡淡小微笑（黑色小弧段，略偏左） */}
        <mesh position={[0.03, -0.13, 0.57]}>
          <capsuleGeometry args={[0.014, 0.04, 4, 8]} />
          <meshStandardMaterial color={INK} roughness={0.5} />
        </mesh>
        <mesh position={[0.0, -0.27, 0.56]} rotation={[D2R(75), 0, Math.PI]}>
          <torusGeometry args={[0.07, 0.014, 8, 16, Math.PI * 0.7]} />
          <meshStandardMaterial color={INK} roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

// 相机装备：滚动 → 帧 → 相机路径插值（含 dwell 停顿 + 阻尼平滑）→ 鼠标轨道视差 → 对焦 → 眼睛跟随。
// 帧推进逻辑与参考站一致（锚点 data-point + 作品区 .wk-gallery 实测），
// 区别仅在于「帧→机位」从 glb 的 CameraAction 换成 data/cameraPath.ts 的代码插值。
function CameraRig({
  focusRef,
  frameRef,
  eyes,
}: {
  focusRef: MutableRefObject<THREE.Vector3>
  frameRef: MutableRefObject<number>
  eyes: MutableRefObject<EyeEntry[]>
}) {
  const cam = {
    damping: 0.1,
    dwell: 0.35,
    parallax: 4,
    parallaxEase: 0.1,
    mobilePullback: 1.2,
    mobileTimelineShift: 0.12,
    // 构图偏移：让主体落在画面左 1/3（时间轴文字在右侧）
    compositionShift: 0.17,
  }
  const eye = {
    enabled: true,
    gain: 3,
    maxYaw: 15,
    maxPitch: 8,
    invertX: false,
    invertY: false,
    smooth: 0.44,
    crossEye: 45,
    crossRadius: 0.25,
  }

  const get = useThree((s) => s.get)

  // window 级鼠标输入（smouse 为缓动后的值）
  const mouse = useRef({ x: 0, y: 0 })
  const smouse = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // 移动端 / 触屏（无鼠标可跟随）：关闭眼睛跟随，眼睛保持默认朝向
  const isMobile = useRef(
    typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches === true || window.innerWidth <= 640)
  )

  // 履历锚点 DOM 元素（决定当前播放到第几段）
  const anchorEls = useRef<any>(null)
  // 作品区画廊 DOM 元素（决定作品入场 / 横移阶段的帧）
  const galleryEl = useRef<any>(null)

  // 复用对象，避免每帧分配
  const frameSmooth = useRef(0)
  const pathPos = useRef(new THREE.Vector3())
  const pathFocus = useRef(new THREE.Vector3())

  const tmpEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const tmpQuat = useRef(new THREE.Quaternion())
  const desiredQuat = useRef(new THREE.Quaternion())
  const tmpVec = useRef(new THREE.Vector3())
  const lookMat = useRef(new THREE.Matrix4())
  const lookQuat = useRef(new THREE.Quaternion())
  const camPos = useRef(new THREE.Vector3())
  const paraEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const paraQuat = useRef(new THREE.Quaternion())

  useFrame((_, dt) => {
    const a = 1 - Math.pow(cam.damping, dt)

    // 1) 由履历锚点（文档坐标）算连续索引 s：顶部 s≈-1，节点 i → s=i
    if (!anchorEls.current) {
      anchorEls.current = KEYS.slice(1, 1 + M).map((_, i) =>
        document.querySelector(`[data-point="focus-${i + 1}"]`)
      )
    }
    const els = anchorEls.current
    // 节点停顿：每段前/后各 dwell 比例停住，段中 smoothstep 过渡
    const d = THREE.MathUtils.clamp(cam.dwell, 0, 0.49)
    const dwell = (t: number) => {
      if (d <= 0) return t
      if (t < d) return 0
      if (t > 1 - d) return 1
      return THREE.MathUtils.smoothstep((t - d) / (1 - 2 * d), 0, 1)
    }
    let sTarget = -1
    if (els && els.length === M && els.every(Boolean)) {
      const refLine = window.scrollY + window.innerHeight * NODE_LINE
      const tops = els.map((el: any) => el.getBoundingClientRect().top + window.scrollY)
      if (refLine <= tops[0]) {
        const heroScroll = Math.max(1, tops[0] - window.innerHeight * NODE_LINE)
        sTarget = -1 + dwell(THREE.MathUtils.clamp(window.scrollY / heroScroll, 0, 1))
      } else if (refLine >= tops[M - 1]) {
        sTarget = M - 1
      } else {
        for (let i = 0; i < M - 1; i++) {
          if (refLine <= tops[i + 1]) {
            const t = (refLine - tops[i]) / Math.max(1, tops[i + 1] - tops[i])
            sTarget = i + dwell(t)
            break
          }
        }
      }
    }

    // 2) 帧驱动：履历区 0–RESUME_FRAMES；作品区 = 入场（滑入）+ 首板块横移，直到末帧
    let frameTarget = THREE.MathUtils.clamp((sTarget + 1) * FRAMES_PER_NODE, 0, RESUME_FRAMES)
    let smoothOff = 0
    if (!galleryEl.current) galleryEl.current = document.querySelector('.wk-gallery')
    if (galleryEl.current) {
      const ih = window.innerHeight
      const rectTop = galleryEl.current.getBoundingClientRect().top
      const range = Math.max(0, galleryEl.current.offsetHeight - ih)
      if (rectTop < ih) {
        const entranceEnd = Math.min(RESUME_FRAMES + WORKS_ENTRANCE, TOTAL_FRAMES)
        if (rectTop > 0) {
          const pA = THREE.MathUtils.clamp(1 - rectTop / ih, 0, 1)
          frameTarget = RESUME_FRAMES + (entranceEnd - RESUME_FRAMES) * pA
        } else {
          const scrolled = THREE.MathUtils.clamp(-rectTop, 0, range)
          const pB = THREE.MathUtils.clamp(scrolled / window.innerWidth, 0, 1)
          frameTarget = entranceEnd + (TOTAL_FRAMES - entranceEnd) * pB
        }
        smoothOff = THREE.MathUtils.smoothstep(frameTarget, RESUME_FRAMES, RESUME_FRAMES + WORKS_ENTRANCE)
      }
    }
    // 入场段渐关平滑；入场后 a=1（直接跟手）
    const aEff = THREE.MathUtils.lerp(a, 1, smoothOff)
    frameSmooth.current += (frameTarget - frameSmooth.current) * aEff
    const frame = frameSmooth.current
    if (frameRef) frameRef.current = frame

    // 3) 帧 → 相机路径采样（代码插值，替代 glb CameraAction）
    sampleCameraPath(frame, KEYS, KEY_FRAMES, pathPos.current, pathFocus.current)
    // DoF 焦点：路径上的 focus 数组插值结果
    if (focusRef) focusRef.current.copy(pathFocus.current)

    // 4) 相机位姿：位置 + 注视焦点；再叠加绕焦点的鼠标轨道视差
    const camera: any = get().camera
    if (camera && camera.isPerspectiveCamera) {
      // 鼠标缓动
      const me = 1 - Math.pow(cam.parallaxEase, dt)
      smouse.current.x += (mouse.current.x - smouse.current.x) * me
      smouse.current.y += (mouse.current.y - smouse.current.y) * me
      const ax = THREE.MathUtils.degToRad(cam.parallax)
      paraEuler.current.set(-smouse.current.y * ax, -smouse.current.x * ax, 0)
      paraQuat.current.setFromEuler(paraEuler.current)
      // 绕焦点旋转相机位置 → 焦点不动，仅四周产生视差
      tmpVec.current.copy(pathPos.current).sub(pathFocus.current).applyQuaternion(paraQuat.current)
      if (isMobile.current) tmpVec.current.multiplyScalar(cam.mobilePullback)
      camPos.current.copy(tmpVec.current).add(pathFocus.current)
      camera.position.copy(camPos.current)
      // 注视焦点（视线方向再叠加视差旋转）
      lookMat.current.lookAt(camPos.current, pathFocus.current, camera.up)
      lookQuat.current.setFromRotationMatrix(lookMat.current)
      camera.quaternion.multiplyQuaternions(paraQuat.current, lookQuat.current)
      // 构图偏移：沿相机局部 +X 平移 → 主体偏画面左侧（桌面端、履历区）
      if (!isMobile.current) {
        const dist = camera.position.distanceTo(pathFocus.current)
        camera.translateX(dist * cam.compositionShift * (1 - smoothOff))
      }
      // 移动端「时间轴阶段」镜头左移，让主体从满宽文字后错开
      if (isMobile.current && cam.mobileTimelineShift !== 0) {
        const s = THREE.MathUtils.clamp(frame / FRAMES_PER_NODE - 1, -1, M - 1)
        const tlWeight = THREE.MathUtils.smoothstep(s, -0.8, 0.3) * (1 - smoothOff)
        if (tlWeight > 0) {
          const dist = camera.position.distanceTo(pathFocus.current)
          camera.translateX(-dist * cam.mobileTimelineShift * tlWeight)
        }
      }
    }

    // 5) 眼睛跟随（投影眼睛到屏幕，yaw/pitch 偏移 + 近距离斗鸡眼）；移动端 / 触屏跳过
    const eyeList = eyes.current
    if (!eye.enabled || eyeList.length === 0 || isMobile.current) return
    const sx = eye.invertX ? -1 : 1
    const sy = eye.invertY ? -1 : 1

    let eax = 0
    let eay = 0
    for (const e of eyeList) {
      e.obj.getWorldPosition(tmpVec.current).project(camera)
      eax += tmpVec.current.x
      eay += tmpVec.current.y
    }
    eax /= eyeList.length
    eay /= eyeList.length

    const mx = mouse.current.x - eax
    const my = mouse.current.y - eay
    const yawBase = sx * mx * THREE.MathUtils.degToRad(eye.maxYaw) * eye.gain
    const pitch = sy * -my * THREE.MathUtils.degToRad(eye.maxPitch) * eye.gain

    const dist = Math.hypot(mx, my)
    const convWeight = THREE.MathUtils.clamp(1 - dist / eye.crossRadius, 0, 1)
    const convRad = THREE.MathUtils.degToRad(eye.crossEye) * convWeight

    for (const e of eyeList) {
      const yaw = yawBase - e.sx * convRad
      tmpEuler.current.set(pitch, yaw, 0)
      tmpQuat.current.setFromEuler(tmpEuler.current)
      desiredQuat.current.copy(tmpQuat.current).multiply(e.base)
      e.obj.quaternion.slerp(desiredQuat.current, eye.smooth)
    }
  })

  return null
}

// 后处理：DepthOfField → Bloom → SMAA。
// DoF 焦点逐帧跟随 focusRef（自动对焦）；履历中段收紧清晰范围、加大虚化，首尾回到宽景深档。
function Post2({
  focusRef,
  frameRef,
}: {
  focusRef: MutableRefObject<THREE.Vector3>
  frameRef: MutableRefObject<number>
}) {
  const post = {
    bloomIntensity: 0.6,
    bloomThreshold: 0.82,
    dof: true,
    startBokeh: 6.0,
    startRange: 2.5,
    focusBokeh: 8.0,
    focusRange: 0.9, // 清晰范围放宽：人物整体在焦内，只糊背景
    startBlendFrame: 48,
    endBlendFrame: RESUME_FRAMES - 50,
  }

  const dofRef = useRef<any>(null)
  useFrame(() => {
    const e = dofRef.current
    if (!e) return
    if (e.target && focusRef) e.target.copy(focusRef.current)
    const f = frameRef ? frameRef.current : 0
    const wStart = 1 - THREE.MathUtils.smoothstep(f, 0, post.startBlendFrame)
    const wEnd = THREE.MathUtils.smoothstep(f, post.endBlendFrame, RESUME_FRAMES)
    const w = Math.max(wStart, wEnd)
    e.bokehScale = THREE.MathUtils.lerp(post.focusBokeh, post.startBokeh, w)
    if (e.cocMaterial) e.cocMaterial.focusRange = THREE.MathUtils.lerp(post.focusRange, post.startRange, w)
  })

  return (
    <EffectComposer multisampling={0} stencilBuffer={false} depthBuffer>
      {(post.dof ? (
        <DepthOfField
          ref={dofRef}
          target={[0, 2.3, 0]}
          worldFocusRange={post.focusRange}
          bokehScale={post.focusBokeh}
          height={480}
        />
      ) : null) as any}
      <Bloom
        mipmapBlur
        intensity={post.bloomIntensity}
        luminanceThreshold={post.bloomThreshold}
        luminanceSmoothing={0.3}
      />
      <SMAA />
    </EffectComposer>
  )
}

// 场景根组件
export default function Scene() {
  const focusRef = useRef(new THREE.Vector3(0, 2.3, 0))
  const frameRef = useRef(0)
  const eyesRef = useRef<EyeEntry[]>([])
  return (
    <>
      <GradientBackground />
      <Suspense fallback={null}>
        <Lights />
        {/* 3D 主体：按头像线条画程序化复刻的「线稿手办」（部件参数见 PersonScene） */}
        <PersonScene eyesRef={eyesRef} />
      </Suspense>
      {/* 底部柔和接地阴影 */}
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 32]} />
        <meshBasicMaterial color={'#233028'} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <CameraRig focusRef={focusRef} frameRef={frameRef} eyes={eyesRef} />
      <Post2 focusRef={focusRef} frameRef={frameRef} />
    </>
  )
}
