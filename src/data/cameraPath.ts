import * as THREE from 'three'

// ============================================================================
// 相机路径（纯代码驱动，替代参考站 me.glb 里烘焙的 CameraAction 动画）
//
// 结构：时间轴节点数 N 是唯一输入（与 Resume.tsx 的 entries 一一对应）。
// 关键帧由 buildCameraKeys(N) 参数化生成，不写死：
//   key[0]     → Hero 机位（第 0 帧）
//   key[k]     → 第 k 个时间轴节点（第 k·FRAMES_PER_NODE 帧，k = 1…N）
//   key[N+1]   → 作品区入场末机位（第 RESUME_FRAMES + WORKS_ENTRANCE 帧）
//   key[N+2]   → 作品区横移末机位（最后一帧 TOTAL_FRAMES）
// 每个 key 含相机位置 position 与该机位的景深/注视焦点 focus（Vector3 数组，随帧插值）。
//
// ⚠️ 替换为自己的 Blender 模型时：把 glb 放到 public/models/me.glb，
//    相机路径可继续沿用本文件（与模型无关），或参考 Scene.tsx 顶部的替换注释。
// ============================================================================

export interface CameraKey {
  position: THREE.Vector3
  focus: THREE.Vector3
}

// 时间轴节点数（= 履历条数）——相机停靠点数量的唯一真源。
// Scene.tsx 与 Resume.tsx 都从这里取；增删履历时只改这里 + data/resume.ts。
export const TIMELINE_NODES = 9

// 与参考站 glb 动画一致的帧约定：节点 k → 第 k·FRAMES_PER_NODE 帧
export const FRAMES_PER_NODE = 50
export const RESUME_FRAMES = TIMELINE_NODES * FRAMES_PER_NODE
export const WORKS_ENTRANCE = 50 // 作品区「入场」（画廊从底部滑入覆盖）占的帧数
export const TOTAL_FRAMES = RESUME_FRAMES + 2 * WORKS_ENTRANCE

// 3D 主体的世界位置（程序化小人站在那里，相机围绕它运镜）
export const CHARACTER_POS = new THREE.Vector3(0, 0, 0)
// 头部中心大约高度（Q 版人物头心 y≈2.6）
const HEAD = new THREE.Vector3(0, 2.6, 0)

const D2R = THREE.MathUtils.degToRad

// 参数化生成全部相机关键帧。只依赖节点数 N：
// - Hero：正面偏左远景，看得见全身；
// - 节点 k：绕主体走一段弧线（角度、半径、高度均由 k 的确定性函数给出，自带变化），
//   焦点在头部 / 胸口之间交替，让 DoF 焦点也随节点微微移动；
// - 作品区两段：先匀速后拉升高（入场），再向右侧横移（画廊横移的呼应）。
export function buildCameraKeys(nodeCount: number): CameraKey[] {
  const keys: CameraKey[] = []

  // Hero 机位：拉远升高，首屏看到完整的桌前场景（人物约占屏 1/3 高）
  keys.push({
    position: new THREE.Vector3(-1.8, 2.7, 13.5),
    focus: new THREE.Vector3(0, 2.0, 0),
  })

  // 时间轴节点机位：中景/全身景，收窄到正面 ±10°~25° 左右交替（画的视角就是正面微侧），
  // 高度略高于桌面或平视——不绕到侧面/背后暴露手办感
  for (let k = 0; k < nodeCount; k++) {
    const side = k % 2 === 0 ? 1 : -1 // 左右交替
    const angle = D2R(side * (10 + ((k * 7) % 15))) // 10°…24°
    const radius = 6.6 + 0.6 * Math.sin(k * 1.7) // 6.0…7.2 的中景距离
    const height = 2.7 + 0.5 * Math.sin(k * 2.3) // 2.2…3.2，桌面略俯视 ~ 平视
    keys.push({
      position: new THREE.Vector3(
        HEAD.x + radius * Math.sin(angle),
        height,
        HEAD.z + radius * Math.cos(angle)
      ),
      // 焦点：头部与胸口之间交替（y≈2.2–2.6）+ 微小横向偏移
      focus: new THREE.Vector3(
        0.12 * Math.sin(k * 2.1),
        k % 2 === 0 ? 2.55 : 2.2,
        0
      ),
    })
  }

  // 作品区入场末机位：后拉 + 升高，主体让位给画廊
  keys.push({
    position: new THREE.Vector3(0, 3.6, 13.0),
    focus: new THREE.Vector3(0, 2.1, 0),
  })
  // 作品区横移末机位：向右侧移，配合画廊横移的方向感
  keys.push({
    position: new THREE.Vector3(6.0, 3.2, 11.5),
    focus: new THREE.Vector3(0, 1.9, 0),
  })

  return keys
}

// 关键帧对应的帧号（与 keys 一一对应）
export function buildKeyFrames(nodeCount: number): number[] {
  const frames: number[] = [0]
  for (let k = 1; k <= nodeCount; k++) frames.push(k * FRAMES_PER_NODE)
  frames.push(RESUME_FRAMES + WORKS_ENTRANCE)
  frames.push(TOTAL_FRAMES)
  return frames
}

// 按帧号在相邻关键帧间插值（smoothstep 过渡），输出相机位置与焦点。
// 滚动侧另有 dwell 停顿重映射（Scene.tsx），所以这里帧→机位是单调平滑的。
const smooth = (t: number) => t * t * (3 - 2 * t)

export function sampleCameraPath(
  frame: number,
  keys: CameraKey[],
  keyFrames: number[],
  outPos: THREE.Vector3,
  outFocus: THREE.Vector3
): void {
  const f = THREE.MathUtils.clamp(frame, keyFrames[0], keyFrames[keyFrames.length - 1])
  let i = 0
  while (i < keyFrames.length - 2 && f > keyFrames[i + 1]) i++
  const f0 = keyFrames[i]
  const f1 = keyFrames[i + 1]
  const t = f1 === f0 ? 0 : smooth((f - f0) / (f1 - f0))
  outPos.lerpVectors(keys[i].position, keys[i + 1].position, t)
  outFocus.lerpVectors(keys[i].focus, keys[i + 1].focus, t)
}
