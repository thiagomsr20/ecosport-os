import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { numberValue, usable, type Signals } from '@eco/telemetry-contracts'

export const views = [
  'Exterior',
  'Side',
  'Front',
  'Rear',
  'Top',
  'Isometric',
  'Engine',
  'Thermal',
  'Diagnostics',
  'X-Ray',
] as const
export type View = (typeof views)[number]
type Point = [number, number, number]
export const angles: Record<View, Point> = {
  Exterior: [6.3, 2.65, 5.4],
  Side: [8, 1.4, 0],
  Front: [0, 1.6, 6.3],
  Rear: [0, 1.8, -6.6],
  Top: [0, 11, 0.01],
  Isometric: [5.8, 5.5, 5.8],
  Engine: [2.4, 4.6, 3.7],
  Thermal: [5, 4.8, 4.6],
  Diagnostics: [-6, 3, 5],
  'X-Ray': [6, 3, 5],
}
export const wheelKeys = ['fl', 'fr', 'rl', 'rr']
export const doorKeys = ['front_left', 'front_right', 'rear_left', 'rear_right', 'tailgate', 'hood']
export function motion(data: Signals) {
  const active = (id: string) => usable(data[id]) === true
  const speed = numberValue(data['vehicle.speed'])
  return {
    speed,
    steer: numberValue(data['vehicle.steering']),
    fan: active('cooling.fan'),
    lights: active('electrical.low_beam'),
    high: active('electrical.high_beam'),
    brake: active('electrical.brake_lights'),
    reverse: active('electrical.reverse'),
    parking: active('electrical.parking'),
    fog: active('electrical.fog'),
    left: active('electrical.left') || active('electrical.hazards'),
    right: active('electrical.right') || active('electrical.hazards'),
    fault: active('diagnostic.mil'),
    temp:
      data['engine.coolant_temperature']?.quality === 'simulated'
        ? numberValue(data['engine.coolant_temperature'])
        : null,
    doors: doorKeys.map((k) => active('vehicle.' + k)),
    tires: wheelKeys.map((k) =>
      data['vehicle.tire_' + k]?.quality === 'simulated' ? numberValue(data['vehicle.tire_' + k]) : null,
    ),
  }
}
export function buildModel() {
  const root = new T.Group()
  root.name = 'Vehicle'
  function group(parent: T.Group, name: string, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.name = name
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const body = group(root, 'Body'),
    doors = group(root, 'Doors'),
    wheels = group(root, 'Wheels'),
    lights = group(root, 'Lights')
  const mat = (color: string, metalness = 0.25, roughness = 0.43) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
  const paint = mat('#a1bccf', 0.58, 0.33),
    trim = mat('#1c2632'),
    dark = mat('#080e16', 0.1, 0.56),
    glass = mat('#122333', 0.46, 0.17),
    chrome = mat('#ccdeed', 0.85, 0.2),
    alloy = mat('#97adbf', 0.7, 0.3),
    rubber = mat('#0d1118', 0, 0.84),
    black = mat('#04070c'),
    blue = mat('#0b3974')
  const lamp = mat('#cae6ed'),
    brights = mat('#dce6f4'),
    tail = mat('#9f1124'),
    stop = mat('#921622'),
    reverse = mat('#b8ced9'),
    fog = mat('#627582'),
    amber = [mat('#dd8127'), mat('#dd8127')],
    engineMat = mat('#546777'),
    warn = wheelKeys.map(() => mat('#afc1d0', 0.74, 0.27))
  const geometries = new Map<string, T.BufferGeometry>()
  function mesh(g: T.Group, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
    const a = new T.Mesh(geo, m)
    a.position.set(x, y, z)
    g.add(a)
    return a
  }
  function box(
    g: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const key = [w, h, d, r].join('/')
    if (!geometries.has(key))
      geometries.set(key, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d))
    return mesh(g, geometries.get(key)!, m, x, y, z)
  }
  function disc(
    g: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    len: number,
    axis = 'z',
    sides = 32,
  ) {
    const a = mesh(g, new T.CylinderGeometry(r, r, len, sides), m, x, y, z)
    if (axis === 'z') a.rotation.x = Math.PI / 2
    if (axis === 'x') a.rotation.z = Math.PI / 2
    return a
  }
  function face(g: T.Group, m: T.Material, points: Point[]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    const index = []
    for (let i = 2; i < points.length; i++) index.push(0, i - 1, i)
    geo.setIndex(index)
    geo.computeVertexNormals()
    return mesh(g, geo, m, 0, 0, 0)
  }
  function bar(g: T.Group, m: T.Material, a: Point, b: Point, r = 0.018) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      mid = start.clone().lerp(end, 0.5)
    const tube = disc(g, m, mid.x, mid.y, mid.z, r, start.distanceTo(end), 'y', 10)
    tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
  }
  // Roof, shoulder and beltline. Local +Z points toward the grille.
  box(body, dark, 0, 0.43, 0, 1.58, 0.34, 3.63, 0.1)
  box(body, paint, 0, 0.79, -0.398, 1.71, 0.63, 2.984, 0.13)
  box(body, dark, 0, 0.64, 1.477, 1.35, 0.3, 0.776, 0.06)
  for (const side of [-1, 1]) box(body, paint, side * 0.771, 0.783, 1.478, 0.168, 0.538, 0.829, 0.075)
  box(body, paint, 0, 1.02, -0.34, 1.7, 0.18, 3.05, 0.082)
  box(body, paint, 0, 1.593, -0.62, 1.53, 0.112, 2.32, 0.055)
  box(body, dark, 0, 1.55, -0.61, 1.525, 0.035, 2.28, 0.015)
  box(body, black, 0, 1.06, -0.52, 1.54, 0.1, 2.57)
  // Windshield and rear quarter glass
  face(body, glass, [
    [-0.805, 1.074, 1.115],
    [0.805, 1.074, 1.115],
    [0.71, 1.565, 0.474],
    [-0.71, 1.565, 0.474],
  ])
  box(body, trim, 0, 1.095, 1.1, 1.6, 0.048, 0.105, 0.018)
  for (const k of [-1, 1]) {
    bar(body, paint, [0.803 * k, 1.05, 1.134], [0.713 * k, 1.59, 0.466], 0.052)
    bar(body, dark, [0.78 * k, 1.06, 1.08], [0.692 * k, 1.557, 0.459], 0.022)
    bar(body, paint, [0.805 * k, 1.05, -1.84], [0.71 * k, 1.59, -1.69], 0.074)
    bar(body, paint, [0.788 * k, 1.053, -1.073], [0.709 * k, 1.59, -1.018], 0.047)
    face(body, glass, [
      [k * 0.814, 1.092, -1.115],
      [k * 0.74, 1.533, -1.075],
      [k * 0.74, 1.533, -1.64],
      [k * 0.814, 1.092, -1.79],
    ])
    box(body, trim, 0.619 * k, 1.712, -0.641, 0.067, 0.07, 2.1, 0.031)
    box(body, alloy, 0.619 * k, 1.739, -0.641, 0.053, 0.02, 1.82, 0.008)
    for (const z of [-1.53, 0.25, -0.62])
      box(body, trim, 0.619 * k, 1.669, z, 0.084, 0.091, 0.174, 0.034)
    for (const z of [-1.23, -0.03]) box(body, trim, 0, 1.717, z, 1.23, 0.035, 0.06, 0.014)
    box(body, trim, k * 0.855, 0.411, -0.035, 0.115, 0.165, 1.76, 0.052)
    box(body, alloy, k * 0.891, 0.337, -0.035, 0.115, 0.051, 1.71, 0.025)
    // Rear bumper, front bumper corners, side repeaters
    box(body, trim, k * 0.703, 0.51, -1.735, 0.37, 0.36, 0.38, 0.086)
    box(body, trim, k * 0.698, 0.525, 1.739, 0.38, 0.385, 0.42, 0.1)
    box(lights, amber[k > 0 ? 0 : 1], k * 0.863, 0.971, 1.139, 0.025, 0.045, 0.134, 0.012)
    for (const z of [-1.24, 1.24]) {
      const geo = new T.TorusGeometry(0.393, 0.062, 8, 40, Math.PI * 1.1)
      const arch = mesh(body, geo, trim, 0.87 * k, 0.379, z)
      arch.rotation.order = 'YXZ'
      arch.rotation.y = Math.PI / 2
      arch.rotation.z = -0.157
      disc(body, black, k * 0.861, 0.378, z, 0.395, 0.026, 'x')
    }
  }
  // Independently pivoting doors, trim, windows and mirrors
  const hinges: T.Group[] = []
  for (let i = 0; i < 4; i++) {
    const k = i % 2 ? -1 : 1,
      front = i < 2,
      a = front ? 1.005 : -0.045,
      b = front ? -0.031 : -1.048,
      len = a - b
    const d = group(doors, ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'][i], k * 0.858, 0, a)
    hinges.push(d)
    box(d, paint, 0, 0.792, -len / 2, 0.049, 0.572, len - 0.009, 0.022)
    bar(d, alloy, [0.024 * k, 0.873, -len + 0.01], [0.024 * k, 0.873, -0.01], 0.004)
    box(d, trim, 0.016 * k, 0.563, -len / 2, 0.046, 0.15, len - 0.012, 0.015)
    box(d, trim, 0.012 * k, 1.081, -len / 2, 0.034, 0.035, len, 0.008)
    box(d, trim, 0.026 * k, 0.959, -len + 0.172, 0.034, 0.049, 0.176, 0.014)
    box(d, chrome, 0.042 * k, 0.965, -len + 0.172, 0.022, 0.024, 0.134, 0.008)
    const q: Point[] = [
      [k * -0.019, 1.098, -0.017],
      [k * -0.107, 1.533, front ? -0.55 : -0.027],
      [k * -0.107, 1.533, -len + 0.043],
      [k * -0.019, 1.098, -len + 0.02],
    ]
    face(d, glass, q)
    for (let j = 0; j < 3; j++) bar(d, trim, q[j], q[j + 1], j === 2 ? 0.03 : 0.024)
    bar(d, dark, [k * 0.022, 0.53, -len], [k * 0.022, 1.07, -len], 0.006)
    if (front) {
      box(d, trim, 0.033 * k, 1.122, -0.122, 0.164, 0.062, 0.086, 0.026)
      box(d, trim, 0.122 * k, 1.169, -0.135, 0.214, 0.144, 0.14, 0.043)
      box(d, paint, 0.122 * k, 1.185, -0.092, 0.212, 0.108, 0.103, 0.039)
      box(d, glass, 0.122 * k, 1.17, -0.21, 0.167, 0.088, 0.01, 0.004)
    }
  }
  const rear = group(doors, 'Tailgate', -0.77, 0, -1.879)
  hinges.push(rear)
  box(rear, paint, 0.77, 0.859, 0, 1.451, 0.55, 0.092, 0.042)
  box(rear, glass, 0.77, 1.321, 0.08, 1.36, 0.467, 0.047, 0.021).rotation.x = 0.26
  box(rear, stop, 0.77, 1.555, 0.108, 0.447, 0.043, 0.057, 0.014)
  box(body, trim, 0, 0.436, -1.875, 1.712, 0.255, 0.22, 0.075)
  for (const k of [-1, 1]) {
    box(lights, tail, k * 0.763, 1.173, -1.824, 0.149, 0.487, 0.12, 0.056)
    box(lights, stop, k * 0.763, 1.258, -1.88, 0.142, 0.139, 0.069, 0.027)
    box(lights, reverse, k * 0.763, 1.098, -1.88, 0.142, 0.08, 0.069, 0.027)
    box(lights, amber[k > 0 ? 0 : 1], k * 0.763, 1.006, -1.88, 0.142, 0.074, 0.069, 0.027)
  }
  for (const x of [-0.35, 0.35]) {
    bar(body, trim, [x - 0.23, 1.133, 1.048], [x + 0.25, 1.127, 1.07], 0.012)
    bar(body, trim, [x, 1.12, 1.08], [x + 0.16, 1.147, 1.052], 0.009)
  }
  const hood = group(root, 'Hood', 0, 1.103, 1.121)
  hinges.push(hood)
  box(hood, paint, 0, -0.041, 0.381, 1.675, 0.105, 0.812, 0.05).rotation.x = 0.105
  for (const k of [-1, 1]) bar(hood, paint, [k * 0.558, 0.014, 0.01], [k * 0.452, -0.056, 0.727], 0.014)
  // Squared early front fascia, horizontal grille slats and inset fog lamps
  box(body, trim, 0, 0.573, 1.866, 1.704, 0.365, 0.244, 0.099)
  box(body, black, 0, 0.887, 1.897, 1.013, 0.267, 0.078, 0.034)
  for (let j = 0; j < 4; j++)
    box(body, j === 3 ? alloy : trim, 0, 0.79 + j * 0.059, 1.943, 0.979, 0.02, 0.021, 0.009)
  disc(body, chrome, 0, 0.899, 1.963, 0.069, 0.025).scale.x = 2.12
  disc(body, blue, 0, 0.899, 1.979, 0.056, 0.018).scale.x = 2.18
  box(body, dark, 0, 0.482, 1.996, 1.01, 0.139, 0.035, 0.017)
  box(body, alloy, 0, 0.385, 1.947, 1.135, 0.057, 0.13, 0.025)
  box(body, trim, 0, 0.651, 1.986, 1.47, 0.072, 0.074, 0.032)
  box(body, black, 0, 0.636, 2.034, 0.544, 0.13, 0.018, 0.008)
  for (const k of [-1, 1]) {
    const h = group(lights, 'Headlights', 0.648 * k, 0.895, 1.864)
    h.rotation.y = k * 0.234
    box(h, dark, 0, 0, 0, 0.415, 0.248, 0.139, 0.052)
    box(h, lamp, 0, 0.003, 0.048, 0.391, 0.208, 0.093, 0.043)
    for (const x of [-0.081, 0.061]) {
      disc(h, chrome, x * k, 0.004, 0.102, 0.081, 0.026)
      disc(h, x < 0 ? brights : lamp, x * k, 0.004, 0.119, 0.065, 0.018)
    }
    box(h, amber[k > 0 ? 0 : 1], 0.164 * k, 0.001, 0.081, 0.047, 0.157, 0.057, 0.02)
    disc(lights, dark, k * 0.672, 0.5, 1.988, 0.107, 0.056)
    disc(lights, alloy, k * 0.672, 0.5, 2.019, 0.075, 0.022)
    disc(lights, fog, k * 0.672, 0.5, 2.032, 0.062, 0.014)
  }
  // Wheels rotate about their axles inside independent steering groups
  const axles: T.Group[] = [],
    roll: T.Group[] = []
  for (let i = 0; i < 5; i++) {
    const k = i % 2 ? -1 : 1
    const a =
      i === 4
        ? group(rear, 'Spare', 0.89, 0.912, -0.188)
        : group(
            wheels,
            ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'][i],
            k * 0.829,
            0.357,
            i < 2 ? 1.24 : -1.24,
          )
    if (i === 4) a.rotation.y = Math.PI / 2
    const w = group(a, 'Rim')
    axles.push(a)
    roll.push(w)
    const tire = mesh(w, new T.TorusGeometry(0.275, 0.084, 12, 40), rubber, 0, 0, 0)
    tire.rotation.y = Math.PI / 2
    tire.scale.z = 1.42
    disc(w, rubber, 0, 0, 0, 0.306, 0.216, 'x', 40)
    disc(w, alloy, k * 0.106, 0, 0, 0.235, 0.023, 'x')
    disc(w, trim, k * 0.122, 0, 0, 0.209, 0.019, 'x')
    disc(w, alloy, k * 0.137, 0, 0, 0.077, 0.028, 'x')
    disc(w, blue, k * 0.154, 0, 0, 0.038, 0.018, 'x')
    for (let j = 0; j < 5; j++) {
      const q = (j * 2 * Math.PI) / 5
      for (const offset of [-0.108, 0.108]) {
        const t = q + offset
        box(
          w,
          warn[i] ?? alloy,
          k * 0.138,
          Math.cos(t) * 0.13,
          Math.sin(t) * 0.13,
          0.03,
          0.182,
          0.033,
          0.01,
        ).rotation.x = t
      }
      disc(w, dark, k * 0.155, Math.cos(q) * 0.054, Math.sin(q) * 0.054, 0.011, 0.012, 'x', 8)
    }
  }
  const engine = group(root, 'Engine', 0, 0.862, 1.353)
  box(engine, engineMat, 0, 0, 0, 0.816, 0.34, 0.496, 0.053)
  box(engine, trim, 0.519, 0.026, 0, 0.19, 0.27, 0.399, 0.03)
  box(engine, alloy, -0.506, 0.042, 0, 0.141, 0.224, 0.339, 0.033)
  disc(engine, blue, -0.51, 0.17, 0.074, 0.053, 0.033, 'y')
  for (let i = 0; i < 4; i++) box(engine, trim, -0.255 + i * 0.17, 0.176, 0, 0.052, 0.033, 0.385, 0.016)
  const radiator = group(root, 'Radiator', 0, 0.77, 1.736)
  box(radiator, alloy, 0, 0, 0, 1.02, 0.48, 0.054)
  for (let i = 0; i < 15; i++) box(radiator, trim, -0.482 + i * 0.068, 0, 0.041, 0.023, 0.45, 0.02)
  const fan = group(root, 'RadiatorFan', 0, 0.77, 1.821)
  for (let i = 0; i < 6; i++) {
    const q = (i * Math.PI) / 3
    box(fan, alloy, 0.11 * Math.cos(q), 0.11 * Math.sin(q), 0, 0.214, 0.059, 0.025, 0.01).rotation.z = q
  }
  disc(group(root, 'Exhaust'), alloy, -0.588, 0.285, -1.624, 0.043, 0.784)
  // Batch static meshes by material within each articulated group.
  const batches = new Set<T.BufferGeometry>()
  root.traverse((g) => {
    if (!(g instanceof T.Group)) return
    const bins = new Map<T.Material, T.Mesh[]>()
    for (const m of g.children)
      if (m instanceof T.Mesh) {
        const list = bins.get(m.material) ?? []
        list.push(m)
        bins.set(m.material, list)
      }
    for (const [material, items] of bins)
      if (items.length > 1) {
        const parts = items.map((m) => {
          m.updateMatrix()
          const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
          geo.deleteAttribute('uv')
          geo.applyMatrix4(m.matrix)
          batches.add(m.geometry)
          return geo
        })
        const merged = mergeGeometries(parts)
        g.remove(...items)
        g.add(new T.Mesh(merged, material))
        parts.forEach((p) => p.dispose())
      }
  })
  batches.forEach((g) => g.dispose())
  const glow = (m: T.MeshStandardMaterial, enabled: boolean, color: string, strength = 1) => {
    m.emissive.set(color)
    m.emissiveIntensity = enabled ? strength : 0
  }
  function update(state: ReturnType<typeof motion>, view: View, time: number, dt: number) {
    const inspect = view === 'X-Ray' || view === 'Thermal' || (view === 'Diagnostics' && state.fault)
    const blend = 1 - Math.exp(-dt * 9)
    hinges.forEach((h, i) => {
      const a = state.doors[i] || (i === 5 && view === 'Engine')
      if (i === 5) h.rotation.x = T.MathUtils.lerp(h.rotation.x, a ? -1.13 : 0, blend)
      else
        h.rotation.y = T.MathUtils.lerp(h.rotation.y, a ? (i === 4 || i % 2 ? 1 : -1) * 1.04 : 0, blend)
    })
    for (let i = 0; i < 4; i++) {
      if (state.speed !== null)
        roll[i].rotation.x += ((state.reverse ? -1 : 1) * dt * state.speed) / 3.6 / 0.36
      if (i < 2)
        axles[i].rotation.y = T.MathUtils.lerp(
          axles[i].rotation.y,
          T.MathUtils.degToRad(state.steer ?? 0),
          blend,
        )
      glow(warn[i], state.tires[i] !== null && state.tires[i]! < 1.6, '#ff511b')
    }
    if (state.fan) fan.rotation.z += dt * 11
    glow(lamp, state.lights || state.high, '#c2edff', 1.3)
    glow(brights, state.high, '#ffffff', 3)
    glow(fog, state.fog, '#fff1b2')
    glow(stop, state.brake, '#ff1910', 2)
    glow(tail, state.parking, '#f20807')
    glow(reverse, state.reverse, '#ffffff')
    glow(amber[0], state.left && time % 1 < 0.5, '#ff9700', 2)
    glow(amber[1], state.right && time % 1 < 0.5, '#ff9700', 2)
    glow(
      engineMat,
      state.fault || state.temp !== null,
      state.fault ? '#ff2010' : (state.temp ?? 0) > 100 ? '#ff5210' : '#df8221',
      view === 'Thermal' || state.fault ? 1 : 0.25,
    )
    for (const m of [paint, glass, trim, dark, black]) {
      m.transparent = inspect
      m.opacity = inspect ? 0.16 : 1
      m.depthWrite = !inspect
    }
    engine.visible = inspect || view === 'Engine' || state.doors[5] || state.fault
    radiator.visible = fan.visible = inspect || view === 'Engine' || state.doors[5]
  }
  return { root, update, hinges, roll, fan, lamp, stop }
}
