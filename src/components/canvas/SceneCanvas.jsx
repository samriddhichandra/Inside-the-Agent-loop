import { Suspense, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Html, Lightformer, OrbitControls, PerformanceMonitor, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { SceneLoader } from '../loaders/SceneLoader.jsx'
import { STAGE_ORDER, STAGES } from '../../data/lessonData.js'

/* ───────── layout & helpers ───────── */
const R = 1.45
const Z = [0.28, -0.28, 0.28, -0.28] // slight depth stagger so the loop reads as 3D
const POS = STAGE_ORDER.map((_, i) => {
  const a = Math.PI / 2 - (i * Math.PI) / 2 // observe top → decide right → act bottom → check left
  return new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, Z[i])
})
const LABEL = [[0, 0.72, 0], [0.92, 0, 0], [0, -0.72, 0], [-0.92, 0, 0]]
const COLORS = STAGE_ORDER.map(id => new THREE.Color(STAGES[id].color))
const lerp = THREE.MathUtils.lerp
const damp = (dt, k = 6) => 1 - Math.exp(-k * dt)
const none = () => null // opt-out of raycasting for decorative meshes

const SimCtx = createContext(null)
const useSim = () => useContext(SimCtx)

let glowTexture
function glowMap() {
  if (glowTexture) return glowTexture
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, 'rgba(255,255,255,1)')
  gr.addColorStop(0.25, 'rgba(255,255,255,.55)')
  gr.addColorStop(0.6, 'rgba(255,255,255,.12)')
  gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  glowTexture = new THREE.CanvasTexture(c)
  return glowTexture
}

function Glow({ color, scale, opacity, spriteRef }) {
  return (
    <sprite ref={spriteRef} scale={[scale, scale, 1]} raycast={none}>
      <spriteMaterial map={glowMap()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  )
}

/* ───────── connections: glowing tube + travelling energy particles ───────── */
function Edge({ i }) {
  const sim = useSim()
  const data = useMemo(() => {
    const a = POS[i], b = POS[(i + 1) % 4]
    const ctrl = a.clone().add(b).multiplyScalar(0.5).setZ(0).normalize().multiplyScalar(R * 1.3)
    const curve = new THREE.QuadraticBezierCurve3(a, ctrl, b)
    const seg = 48, rad = 6
    const tube = new THREE.TubeGeometry(curve, seg, 0.012, rad, false)
    const cA = COLORS[i], cB = COLORS[(i + 1) % 4]
    const col = new Float32Array(tube.attributes.position.count * 3)
    const c = new THREE.Color()
    for (let k = 0; k <= seg; k++) {
      c.copy(cA).lerp(cB, k / seg)
      for (let j = 0; j <= rad; j++) {
        const o = (k * (rad + 1) + j) * 3
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b
      }
    }
    tube.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const tubeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false })
    const N = 9
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    const mat = new THREE.PointsMaterial({ size: 0.45, map: glowMap(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })
    return { curve, tube, tubeMat, geo, mat, N, cA, cB }
  }, [i])
  useEffect(() => () => { data.tube.dispose(); data.tubeMat.dispose(); data.geo.dispose(); data.mat.dispose() }, [data])

  const st = useRef({ speed: 0.8, phase: i * 0.25 })
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const c = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const s = sim.current, k = damp(dt, 4), me = st.current
    const out = s.active === i // edge leaves the active node: energy fires forward
    const inc = (s.active + 3) % 4 === i // edge feeds the active node
    me.speed = lerp(me.speed, out ? 2.6 : inc ? 1.7 : 0.8, k)
    if (s.playing) me.phase = (me.phase + dt * me.speed * 0.16) % 1
    data.tubeMat.opacity = lerp(data.tubeMat.opacity, out ? 0.95 : inc ? 0.5 : 0.2, k)
    data.mat.opacity = lerp(data.mat.opacity, out ? 1 : inc ? 0.85 : 0.5, k)
    data.mat.size = lerp(data.mat.size, out ? 0.8 : inc ? 0.6 : 0.42, k)
    const pos = data.geo.attributes.position, col = data.geo.attributes.color
    for (let n = 0; n < data.N; n++) {
      const t = (me.phase + n / data.N) % 1
      data.curve.getPoint(t, tmp)
      pos.setXYZ(n, tmp.x, tmp.y, tmp.z)
      c.copy(data.cA).lerp(data.cB, t)
      col.setXYZ(n, c.r, c.g, c.b)
    }
    pos.needsUpdate = true
    col.needsUpdate = true
  })

  return (
    <group>
      <mesh geometry={data.tube} material={data.tubeMat} raycast={none} />
      <points geometry={data.geo} material={data.mat} frustumCulled={false} raycast={none} />
    </group>
  )
}

/* ───────── core → node spokes with a pulse that fires toward the active stage ───────── */
function Spoke({ i }) {
  const sim = useSim()
  const { mid, quat, len, p0, p1 } = useMemo(() => {
    const dir = POS[i].clone().normalize()
    const p0 = dir.clone().multiplyScalar(0.46)
    const p1 = dir.clone().multiplyScalar(POS[i].length() - 0.42)
    return {
      p0, p1,
      len: p0.distanceTo(p1),
      mid: p0.clone().add(p1).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    }
  }, [i])
  const mat = useRef(), sprite = useRef(), phase = useRef(i * 0.3)

  useFrame((_, dt) => {
    const s = sim.current, k = damp(dt, 5), on = s.active === i
    mat.current.opacity = lerp(mat.current.opacity, on ? 0.7 : 0.1, k)
    if (s.playing) phase.current = (phase.current + dt * (on ? 1.1 : 0.45)) % 1
    const p = phase.current
    sprite.current.position.lerpVectors(p0, p1, p)
    const sm = sprite.current.material
    sm.opacity = lerp(sm.opacity, on ? Math.sin(p * Math.PI) : 0, k)
  })

  return (
    <group>
      <mesh position={mid} quaternion={quat} raycast={none}>
        <cylinderGeometry args={[0.005, 0.005, len, 6]} />
        <meshBasicMaterial ref={mat} color={COLORS[i]} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <sprite ref={sprite} scale={[0.34, 0.34, 1]} raycast={none}>
        <spriteMaterial map={glowMap()} color={COLORS[i]} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  )
}

/* ───────── per-stage "signature" animation, mounted only on the active node ───────── */
function ActiveFX({ id, color }) {
  const sim = useSim()
  const r1 = useRef(), r2 = useRef(), orbit = useRef(), dash = useRef()
  useFrame(() => {
    const t = sim.current.t
    if (id === 'observe' || id === 'act') {
      const period = id === 'act' ? 0.85 : 2.2 // ACT fires fast shockwaves, OBSERVE sweeps slowly
      const reach = id === 'act' ? 1.0 : 0.9
      const peak = id === 'act' ? 0.75 : 0.5
      ;[r1, r2].forEach((r, k) => {
        if (!r.current) return
        const p = (t / period + k * 0.5) % 1
        r.current.scale.setScalar(0.45 + p * reach)
        r.current.material.opacity = (1 - p) * peak
      })
    }
    if (id === 'decide' && orbit.current) orbit.current.rotation.z = t * 1.9
    if (id === 'check' && dash.current) dash.current.rotation.z = -t * 1.1
  })

  const ring = ref => (
    <mesh ref={ref} raycast={none}>
      <ringGeometry args={[0.96, 1, 64]} />
      <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
  )

  if (id === 'observe' || id === 'act') return <group>{ring(r1)}{ring(r2)}</group>
  if (id === 'decide') {
    return (
      <group rotation={[1.0, 0.3, 0]}>
        <group ref={orbit}>
          {[0, Math.PI].map(a => (
            <mesh key={a} position={[Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0]} raycast={none}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
        </group>
      </group>
    )
  }
  return (
    <group ref={dash}>
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2
        return (
          <mesh key={k} position={[Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0]} rotation={[0, 0, a]} raycast={none}>
            <boxGeometry args={[0.02, 0.1, 0.02]} />
            <meshBasicMaterial color={color} />
          </mesh>
        )
      })}
    </group>
  )
}

/* ───────── clickable stage node ───────── */
const geometryFor = i => [
  <icosahedronGeometry key="a" args={[0.3, 1]} />,
  <octahedronGeometry key="b" args={[0.37, 0]} />,
  <tetrahedronGeometry key="c" args={[0.4, 0]} />,
  <dodecahedronGeometry key="d" args={[0.33, 0]} />
][i]

function StageNode({ i, isActive, onSelect }) {
  const sim = useSim()
  const id = STAGE_ORDER[i], stage = STAGES[id]
  const group = useRef(), body = useRef(), shell = useRef(), halo = useRef(), mat = useRef(), shellMat = useRef()
  const hover = useRef(false)

  useFrame((_, dt) => {
    const s = sim.current, k = damp(dt, 7)
    const pulse = 1 + Math.sin(s.t * 2.4 + i * 1.6) * (isActive ? 0.07 : 0.035)
    const target = (isActive ? 1.22 : hover.current ? 1.12 : 1) * pulse
    group.current.scale.setScalar(lerp(group.current.scale.x, target, k))
    mat.current.emissiveIntensity = lerp(mat.current.emissiveIntensity, isActive ? 1.45 : hover.current ? 1.1 : 0.7, k)
    shellMat.current.opacity = lerp(shellMat.current.opacity, isActive ? 0.85 : hover.current ? 0.55 : 0.28, k)
    halo.current.scale.setScalar(lerp(halo.current.scale.x, (isActive ? 2.25 : hover.current ? 1.9 : 1.5) * pulse, k))
    halo.current.material.opacity = lerp(halo.current.material.opacity, isActive ? 0.6 : hover.current ? 0.5 : 0.32, k)
    if (s.playing) {
      const spin = dt * (isActive ? 1.1 : 0.4)
      body.current.rotation.y += spin
      body.current.rotation.x += spin * 0.4
      shell.current.rotation.y -= spin * 0.8
      shell.current.rotation.z += spin * 0.5
    }
  })

  const over = e => { e.stopPropagation(); hover.current = true; document.body.style.cursor = 'pointer' }
  const out = () => { hover.current = false; document.body.style.cursor = '' }
  const click = e => { e.stopPropagation(); if (e.delta > 6) return; onSelect(id) } // ignore orbit drags

  return (
    <group ref={group} position={POS[i]} onPointerOver={over} onPointerOut={out} onClick={click}>
      <mesh ref={body} castShadow>
        {geometryFor(i)}
        <meshStandardMaterial ref={mat} color={stage.color} emissive={stage.color} emissiveIntensity={0.75} metalness={0.3} roughness={0.28} flatShading />
      </mesh>
      <mesh ref={shell} scale={1.55} raycast={none}>
        {geometryFor(i)}
        <meshBasicMaterial ref={shellMat} color={stage.color} wireframe transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <Glow color={stage.color} scale={1} opacity={0.36} spriteRef={halo} />
      <mesh>
        <sphereGeometry args={[0.62, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {isActive && <ActiveFX id={id} color={stage.color} />}
      <Html center position={LABEL[i]} zIndexRange={[20, 0]} className="stage-tag-wrap">
        <div className={`stage-tag${isActive ? ' on' : ''}`} style={{ '--c': stage.color }}>{stage.name}</div>
      </Html>
    </group>
  )
}

/* ───────── central AI core with holographic rings ───────── */
const RINGS = [
  { r: 0.64, tilt: [1.2, 0, 0], spd: 0.5, color: '#2de2f0' },
  { r: 0.82, tilt: [0.3, 1.1, 0], spd: -0.35, color: '#9d6bff' },
  { r: 1.0, tilt: [0, 0.5, 0.9], spd: 0.25, color: '#3b82ff' }
]

function Core() {
  const sim = useSim()
  const body = useRef(), wire = useRef(), glow = useRef(), mat = useRef(), rings = useRef([])
  const tmp = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const s = sim.current, k = damp(dt, 5)
    tmp.copy(COLORS[s.active])
    glow.current.material.color.lerp(tmp, k)
    mat.current.emissive.lerp(tmp, k)
    const pulse = 1 + Math.sin(s.t * 1.8) * 0.05
    glow.current.scale.setScalar(2.3 * pulse)
    body.current.scale.setScalar(pulse)
    if (s.playing) {
      body.current.rotation.y += dt * 0.6
      body.current.rotation.x += dt * 0.25
      wire.current.rotation.y -= dt * 0.35
      wire.current.rotation.z += dt * 0.2
      rings.current.forEach((r, n) => { if (r) r.rotation.z += dt * RINGS[n].spd })
    }
  })

  return (
    <group>
      <mesh ref={body} castShadow>
        <icosahedronGeometry args={[0.34, 1]} />
        <meshStandardMaterial ref={mat} color="#e8ecff" emissive="#2de2f0" emissiveIntensity={0.9} metalness={0.6} roughness={0.22} flatShading />
      </mesh>
      <mesh ref={wire} raycast={none}>
        <icosahedronGeometry args={[0.52, 1]} />
        <meshBasicMaterial color="#8fa4ff" wireframe transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <Glow color="#2de2f0" scale={2.3} opacity={0.55} spriteRef={glow} />
      {RINGS.map((r, n) => (
        <group key={n} rotation={r.tilt}>
          <mesh ref={el => (rings.current[n] = el)} raycast={none}>
            <torusGeometry args={[r.r, 0.006, 8, 96]} />
            <meshBasicMaterial color={r.color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* A point light that glides to the active node so the lighting follows the lesson. */
function ActiveLight() {
  const sim = useSim()
  const light = useRef()
  const tmp = useMemo(() => new THREE.Color(), [])
  useFrame((_, dt) => {
    const k = damp(dt, 4)
    light.current.position.lerp(POS[sim.current.active], k)
    light.current.color.lerp(tmp.copy(COLORS[sim.current.active]), k)
  })
  return <pointLight ref={light} intensity={7} distance={5} decay={2} position={[0, R, 0.6]} />
}

/* Gentle sway + cursor-responsive tilt for the whole model. */
function Rig({ children }) {
  const sim = useSim()
  const ref = useRef()
  useFrame((state, dt) => {
    const g = ref.current, k = damp(dt, 3)
    g.rotation.y = lerp(g.rotation.y, Math.sin(sim.current.t * 0.35) * 0.18 + state.pointer.x * 0.28, k)
    g.rotation.x = lerp(g.rotation.x, -state.pointer.y * 0.16, k)
  })
  return <group ref={ref}>{children}</group>
}

function Scene({ active, playing, resetKey, onSelect, coarse }) {
  const activeIndex = Math.max(0, STAGE_ORDER.indexOf(active))
  const sim = useRef({ t: 0, active: activeIndex, playing })
  sim.current.active = activeIndex
  sim.current.playing = playing

  useFrame((_, dt) => { if (sim.current.playing) sim.current.t += Math.min(dt, 0.05) })

  const controls = useRef()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    controls.current?.reset?.()
  }, [resetKey])
  useEffect(() => () => { document.body.style.cursor = '' }, [])

  return (
    <SimCtx.Provider value={sim}>
      <fog attach="fog" args={['#030303', 8, 18]} />
      <ambientLight intensity={0.35} />
      <spotLight position={[2.5, 5.5, 4]} angle={0.55} penumbra={1} intensity={90} color="#cfd6ff" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <pointLight position={[-3.5, -1, 2.5]} intensity={14} color="#2de2f0" />
      <pointLight position={[3.5, 2, -2]} intensity={14} color="#9d6bff" />

      <Float speed={1.2} rotationIntensity={0.1} floatIntensity={0.35}>
        <Rig>
          <mesh raycast={none}>
            <torusGeometry args={[R, 0.006, 8, 160]} />
            <meshBasicMaterial color="#5b64a0" transparent opacity={0.28} />
          </mesh>
          <Core />
          {STAGE_ORDER.map((id, i) => <Spoke key={`s${id}`} i={i} />)}
          {STAGE_ORDER.map((id, i) => <Edge key={`e${id}`} i={i} />)}
          {STAGE_ORDER.map((id, i) => <StageNode key={id} i={i} isActive={i === activeIndex} onSelect={onSelect} />)}
          <ActiveLight />
        </Rig>
      </Float>

      <Sparkles count={60} scale={[7, 4.5, 4]} size={2.2} speed={0.25} color="#9db4ff" opacity={0.7} />

      <mesh rotation-x={-Math.PI / 2} position-y={-2.2} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <shadowMaterial transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <ContactShadows position={[0, -2.19, 0]} opacity={0.5} scale={7} blur={2.6} far={4.5} resolution={512} />

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.6} color="#7b63ff" position={[-4, 3, -2]} scale={[7, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#2de2f0" position={[4, -1, 2]} scale={[6, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1} color="#3b82ff" position={[0, 5, -4]} scale={4} target={[0, 0, 0]} />
      </Environment>

      {!coarse && (
        <OrbitControls
          ref={controls}
          enablePan={false}
          enableDamping
          rotateSpeed={0.6}
          minDistance={5}
          maxDistance={11}
          minPolarAngle={Math.PI * 0.3}
          maxPolarAngle={Math.PI * 0.62}
          minAzimuthAngle={-1}
          maxAzimuthAngle={1}
        />
      )}
    </SimCtx.Provider>
  )
}

/* ───────── canvas shell ───────── */
export default function SceneCanvas({ active = 'observe', playing = true, resetKey = 0, onSelect = () => {} }) {
  const wrap = useRef(null)
  const [visible, setVisible] = useState(true)
  const [dpr, setDpr] = useState(1.5)
  const coarse = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, [])
  const camZ = typeof window !== 'undefined' && window.innerWidth < 640 ? 9 : 7.8

  // Stop rendering entirely while the scene is scrolled out of view.
  useEffect(() => {
    const el = wrap.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="scene-canvas" role="img" aria-label="Interactive 3D model of the agent loop: observe, decide, act, check">
      <Canvas
        shadows
        dpr={dpr}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [0, 0.4, camZ], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
        <Suspense fallback={<SceneLoader />}>
          <Scene active={active} playing={playing} resetKey={resetKey} onSelect={onSelect} coarse={coarse} />
        </Suspense>
      </Canvas>
    </div>
  )
}
