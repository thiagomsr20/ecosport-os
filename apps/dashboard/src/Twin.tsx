import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { angles, buildModel, motion, type View } from './model'
import type { Signals } from '@eco/telemetry-contracts'

function studio() {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 512
  const ctx = sheet.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  for (const [at, c] of [
    [0, '#cfdef5'],
    [0.23, '#eff7ff'],
    [0.44, '#7996b7'],
    [0.48, '#26364d'],
    [0.51, '#0c1423'],
    [0.8, '#394d6a'],
    [1, '#101826'],
  ] as const)
    grad.addColorStop(at, c)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 512)
  for (const x of [20, 220, 510, 840]) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x, 100, 140, 94)
    ctx.fillStyle = '#253349'
    ctx.fillRect(x - 8, 120, 8, 112)
  }
  const texture = new T.CanvasTexture(sheet)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
export default function Twin({
  data,
  view = 'Exterior',
  interactive = false,
}: {
  data: Signals
  view?: View
  interactive?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef(motion(data))
  state.current = motion(data)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const el = host.current!
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (!gl) {
      setFailed(true)
      return
    }
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.25), 1.75))
    el.appendChild(canvas)
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(28, 1, 0.1, 70),
      model = buildModel()
    scene.add(model.root)
    scene.environment = studio()
    scene.environmentIntensity = 1.12
    const key = new T.DirectionalLight(0xf1f7ff, 1.9)
    key.position.set(5, 7, 3)
    const rim = new T.DirectionalLight(0x83bcff, 2.9)
    rim.position.set(-5, 3, -3)
    scene.add(key, rim, new T.HemisphereLight(0xe6f1ff, 0x536487, 1.2))
    const target = new T.Vector3(0, view === 'Engine' ? 1 : 0.78, view === 'Engine' ? 1.22 : -0.06)
    camera.position.set(...angles[view])
    camera.lookAt(target)
    const controls = interactive ? new OrbitControls(camera, canvas) : null
    if (controls) {
      controls.target.copy(target)
      controls.minDistance = 3
      controls.maxDistance = 16
      controls.enablePan = false
      controls.update()
    }
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const extent =
        view === 'Engine'
          ? 2.65
          : view === 'Top'
            ? 4.9
            : view === 'Front' || view === 'Rear'
              ? 2.75
              : view === 'Isometric' || view === 'Thermal'
                ? 3.85
                : 2.98
      const width = ['Front', 'Rear', 'Top', 'Engine'].includes(view) ? 3.2 : 4.95
      camera.fov = T.MathUtils.radToDeg(
        2 *
          Math.atan(
            Math.max(extent, width / camera.aspect) /
              2 /
              new T.Vector3(...angles[view]).distanceTo(target),
          ),
      )
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    let id = 0,
      last = 0,
      rendered: ReturnType<typeof motion> | undefined,
      changed = 0
    const loop = (now: number) => {
      id = requestAnimationFrame(loop)
      if (document.hidden || now - last < 31) return
      const s = state.current
      if (rendered !== s) {
        changed = now
        rendered = s
      }
      if (!interactive && !s.speed && !s.left && !s.right && !s.fan && now - changed > 850) return
      model.update(s, view, now / 1000, Math.min(0.08, (now - last) / 1000))
      last = now
      renderer.render(scene, camera)
    }
    id = requestAnimationFrame(loop)
    canvas.addEventListener('webglcontextlost', () => setFailed(true), { once: true })
    return () => {
      cancelAnimationFrame(id)
      observer.disconnect()
      controls?.dispose()
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          m.material.dispose()
        }
      })
      scene.environment?.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [view, interactive])
  return (
    <div ref={host} className="twin" aria-label="EcoSport digital twin">
      {failed && (
        <>
          <img src="./exterior.png" alt="Static EcoSport exterior" />
          <small>2D · WebGL unavailable</small>
        </>
      )}
    </div>
  )
}
