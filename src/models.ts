import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const ink = 0x101528,
  steel = 0x455476,
  shell = 0xc0d6f0,
  black = 0x060917,
  dark = 0x232e48,
  red = 0xff253c
const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x495775, shininess: 24 })
const neon = new T.MeshBasicMaterial({ vertexColors: true })
const tex = document.createElement('canvas')
tex.width = tex.height = 128
const ctx = tex.getContext('2d')!,
  gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
;[1, 0.56, 0.21, 0.065, 0].forEach((v, i) =>
  gradient.addColorStop([0, 0.12, 0.32, 0.62, 1][i], 'rgba(255,255,255,' + v + ')'),
)
ctx.fillStyle = gradient
ctx.fillRect(0, 0, 128, 128)
const halo = new T.CanvasTexture(tex)
export function flare(color: number, r: number, opacity = 1) {
  const obj = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color,
      opacity,
    }),
  )
  obj.scale.setScalar(r)
  return obj
}

// Bake each rigid assembly to two draw calls, preserving a separate unlit pass.
function assembly() {
  const group = new T.Group(),
    parts: T.BufferGeometry[][] = [[], []]
  function add(
    geom: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    angle = 0,
    lit = false,
    tilt = 0,
    yaw = 0,
  ) {
    const g = geom.index ? geom.toNonIndexed() : geom
    g.rotateX(tilt)
    g.rotateY(yaw)
    g.rotateZ(angle)
    g.translate(x, y, z)
    g.deleteAttribute('uv')
    const tint = new T.Color(color),
      arr = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < arr.length; i += 3) tint.toArray(arr, i)
    g.setAttribute('color', new T.BufferAttribute(arr, 3))
    parts[+lit].push(g)
  }
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    a = 0,
    b = 0,
    lit = false,
    tilt = 0,
    yaw = 0,
  ) {
    add(
      b ? new RoundedBoxGeometry(w, h, l, 1, b) : new T.BoxGeometry(w, h, l),
      color,
      x,
      y,
      z,
      a,
      lit,
      tilt,
      yaw,
    )
  }
  function barrel(
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    lit = false,
    sides = 12,
  ) {
    add(new T.CylinderGeometry(r, r, l, sides), color, x, y, z, 0, lit, Math.PI / 2)
  }
  function glow(color: number, x: number, y: number, z: number, r: number, opacity = 1) {
    const o = flare(color, r, opacity)
    o.position.set(x, y, z)
    group.add(o)
    return o
  }
  function finish() {
    parts.forEach((p, i) => {
      if (p.length) group.add(new T.Mesh(mergeGeometries(p), i ? neon : metal))
    })
    return group
  }
  return { box, barrel, glow, finish, add }
}
export type Kind = 'scout' | 'heavy' | 'dart' | 'boss'
export function drone(kind: Kind) {
  const { box, barrel, glow, finish } = assembly()
  const heavy = kind === 'heavy' || kind === 'boss',
    dart = kind === 'dart',
    boss = kind === 'boss'
  const armor = heavy ? 0xff6a29 : dart ? 0xff2255 : 0xa5b7df
  box(black, 0, 0, 0, 1.6, 1.04, 1.22, 0, 0.32)
  box(steel, 0, 0.38, 0.02, 1.3, 0.43, 1.12, 0, 0.18)
  box(armor, 0, 0.53, 0.06, 0.76, 0.2, 0.92, 0, 0.08)
  for (const s of [-1, 1]) {
    const slope = (dart ? 0.8 : 0.36) * s
    box(dark, s * 1.13, 0.14, -0.18, 1.43, 0.46, 0.64, slope, 0.12)
    box(armor, s * 1.25, 0.46, -0.02, 1.16, 0.21, 0.83, slope, 0.06)
    box(ink, s * 1.75, 0.32, -0.1, 0.62, 0.78, 1.46, slope, 0.16)
    box(armor, s * 1.94, 0.36, 0.01, 0.36, 0.85, 1.31, slope, 0.09)
    box(black, s * 1.74, 0.36, 0.625, 0.5, 0.63, 0.08, slope, 0.03)
    for (let i = -1; i <= 1; i++)
      box(red, s * (1.74 - i * 0.062), 0.36 + i * 0.16, 0.683, 0.33, 0.059, 0.04, slope, 0, true)
    glow(0xff1426, s * 1.74, 0.36, 0.73, 1.05)
    box(black, s * 1.58, -0.09, -0.12, 0.56, 0.22, 0.6, slope, 0.06)
    box(red, s * 1.55, -0.18, -0.12, 0.43, 0.08, 0.54, slope, 0, true)
    glow(0xff2d24, s * 1.52, -0.27, 0.13, 0.9)
    box(dark, s * 0.66, -0.17, 0.25, 0.44, 0.86, 1, -s * 0.48, 0.11)
    box(armor, s * 0.72, -0.17, 0.44, 0.24, 0.66, 0.72, -s * 0.48, 0.08)
    box(ink, s * 0.93, -0.52, 0.33, 0.36, 0.31, 0.84, -s * 0.3, 0.08)
    barrel(steel, s * 0.93, -0.52, 0.84, 0.135, 0.4)
    barrel(black, s * 0.93, -0.52, 1.06, 0.1, 0.07)
    barrel(red, s * 0.93, -0.52, 1.11, 0.048, 0.03, true)
    box(steel, s * 1.96, 0.93, -0.33, 0.085, 0.71, 0.17, -s * 0.28)
    if (heavy) {
      box(dark, s * 1.26, -0.65, 0, 0.65, 0.54, 1.36, s * 0.04, 0.13)
      for (let j = 0; j < 3; j++)
        barrel(red, s * (1.09 + j * 0.17), -0.61, 0.69, 0.055, 0.045, true)
      box(armor, s * 0.67, 0.66, 0, 0.38, 0.94, 0.89, s * 0.44, 0.1)
    }
    if (boss) {
      box(ink, s * 1.72, 1.15, -0.1, 1.5, 0.39, 0.78, s * 0.64, 0.12)
      box(red, s * 1.79, 1.15, 0.31, 1.37, 0.08, 0.06, s * 0.64, 0, true)
      box(armor, s * 1.84, -0.81, -0.06, 0.44, 1.25, 1.02, s * 0.5, 0.12)
    }
  }
  barrel(ink, 0, 0, 0.53, 0.565, 0.32)
  barrel(steel, 0, 0, 0.69, 0.462, 0.12)
  barrel(black, 0, 0, 0.78, 0.411, 0.1)
  barrel(red, 0, 0, 0.84, 0.316, 0.05, true, 24)
  barrel(0xffce8a, 0, 0, 0.88, 0.19, 0.035, true, 24)
  barrel(0xfffffa, 0, 0, 0.9, 0.116, 0.03, true, 24)
  glow(0xff1809, 0, 0, 1, 2.2)
  const lens = glow(0xff3217, 0, 0, 1.12, 3.6, 1)
  lens.scale.y = 0.18
  return finish()
}

export const finishes = [0x21faff, 0xffaf24, 0xf150ff, 0x99ff34]
export function rifle(skin: number) {
  const { box, barrel, glow, finish } = assembly(),
    cyan = finishes[skin]
  // Receiver, rail, recessed conduits, cooling fins and muzzle.
  box(ink, 0, 0, 0, 0.167, 0.205, 0.69, 0, 0.033)
  box(dark, 0, 0.008, 0.068, 0.18, 0.18, 0.31, 0, 0.025)
  box(steel, 0, 0.024, -0.24, 0.157, 0.16, 0.27, 0, 0.023)
  barrel(black, 0, 0.022, -0.433, 0.064, 0.29)
  barrel(steel, 0, 0.022, -0.526, 0.072, 0.14, false, 8)
  barrel(cyan, 0, 0.022, -0.485, 0.074, 0.016, true, 8)
  barrel(ink, 0, 0.022, -0.611, 0.052, 0.047)
  for (let i = 0; i < 8; i++)
    box(black, 0, 0.103, -0.355 + i * 0.031, 0.124, 0.031, 0.017, 0, 0.005)
  box(black, 0, 0.099, 0.073, 0.124, 0.046, 0.35, 0, 0.009)
  box(steel, 0, 0.117, 0.13, 0.094, 0.023, 0.201, 0, 0.005)
  for (let i = 0; i < 6; i++) box(ink, 0, 0.134, 0.064 + i * 0.032, 0.103, 0.013, 0.019, 0, 0.002)
  for (const s of [-1, 1]) {
    box(shell, s * 0.079, 0.025, -0.286, 0.042, 0.138, 0.277, s * 0.06, 0.012)
    box(ink, s * 0.099, 0.029, -0.296, 0.009, 0.064, 0.203, 0, 0.003)
    for (let j = 0; j < 5; j++) {
      box(steel, s * 0.104, 0.021, -0.368 + j * 0.036, 0.01, 0.077, 0.015, 0, 0.002, false, -0.33)
      box(cyan, s * 0.104, 0.042, -0.38 + j * 0.036, 0.007, 0.026, 0.007, 0, 0, true, -0.33)
    }
    box(black, s * 0.09, -0.064, -0.174, 0.016, 0.049, 0.25, 0, 0.008)
    box(shell, s * 0.084, 0.063, 0.079, 0.034, 0.085, 0.393, s * 0.38, 0.014)
    box(dark, s * 0.096, -0.022, 0.117, 0.03, 0.103, 0.343, 0, 0.014)
    box(black, s * 0.111, 0.012, 0.085, 0.007, 0.029, 0.36)
    box(cyan, s * 0.116, 0.014, 0.085, 0.003, 0.009, 0.34, 0, 0, true)
    box(cyan, s * 0.095, 0.072, 0.065, 0.006, 0.009, 0.293, s * 0.36, 0, true)
    for (let i = 0; i < 3; i++)
      box(ink, s * 0.104, 0.06, 0.162 + i * 0.03, 0.018, 0.092, 0.014, s * 0.36, 0, false, 0.39)
    box(shell, s * 0.094, -0.042, 0.001, 0.042, 0.077, 0.159, 0, 0.01, false, 0.12)
    box(ink, s * 0.1, -0.033, 0.018, 0.041, 0.07, 0.02, 0, 0.004, false, 0.54)
    box(steel, s * 0.077, 0.115, -0.043, 0.034, 0.075, 0.166, 0, 0.01)
    box(black, s * 0.084, 0.115, -0.043, 0.033, 0.039, 0.136, 0, 0.008)
    for (let j = 0; j < 4; j++)
      box(cyan, s * 0.103, 0.119, -0.085 + j * 0.026, 0.004, 0.021, 0.014, 0, 0, true)
  }
  box(black, 0, 0.148, -0.046, 0.179, 0.049, 0.136, 0, 0.009)
  // Open reflex sight with chamfered frame
  for (const s of [-1, 1]) {
    box(ink, s * 0.074, 0.211, -0.055, 0.026, 0.113, 0.087, s * 0.1, 0.006)
    box(dark, s * 0.058, 0.27, -0.055, 0.025, 0.058, 0.088, s * 0.78, 0.006)
    box(cyan, s * 0.073, 0.215, -0.01, 0.005, 0.061, 0.003, s * 0.1, 0, true)
    box(steel, s * 0.08, 0.174, -0.054, 0.027, 0.062, 0.1, 0, 0.006)
    barrel(cyan, s * 0.079, 0.177, 0.002, 0.006, 0.004, true)
  }
  box(ink, 0, 0.286, -0.054, 0.096, 0.024, 0.088, 0, 0.005)
  box(cyan, 0, 0.286, -0.009, 0.05, 0.004, 0.003, 0, 0, true)
  barrel(cyan, 0, 0.223, -0.04, 0.003, 0.004, true)
  glow(cyan, 0, 0.223, -0.038, 0.037)
  box(ink, 0, 0.14, 0.268, 0.143, 0.072, 0.102, 0, 0.013)
  box(cyan, 0, 0.17, 0.272, 0.09, 0.014, 0.056, 0, 0.002, true)
  for (let j = 0; j < 3; j++) box(black, 0, 0.18, 0.256 + j * 0.015, 0.097, 0.011, 0.005)
  // Armoured glove and sleeve supporting the fore-end
  box(ink, -0.185, -0.211, -0.152, 0.173, 0.2, 0.449, -0.42, 0.065, false, -0.66, -0.61)
  box(steel, -0.185, -0.203, -0.14, 0.183, 0.219, 0.12, -0.44, 0.032, false, -0.66, -0.61)
  box(black, -0.103, -0.109, -0.259, 0.164, 0.169, 0.186, -0.36, 0.06)
  for (let j = 0; j < 4; j++) {
    box(dark, -0.126, -0.067, -0.352 + j * 0.044, 0.054, 0.087, 0.039, -0.45, 0.015)
    box(ink, -0.11, -0.027, -0.352 + j * 0.044, 0.058, 0.037, 0.04, -0.28, 0.012)
  }
  box(dark, -0.131, -0.042, -0.178, 0.067, 0.128, 0.08, 0.15, 0.024, false, -0.44)
  return finish()
}

export function platform() {
  const { box, glow, finish } = assembly()
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = -6 - j * 4
      box(ink, s * 7, -1.42, z, 0.43, 1.17, 3.92, 0, 0.08)
      box(steel, s * 7, -0.82, z, 0.49, 0.14, 4)
      box(0x3cfbff, s * 6.74, -1, z, 0.026, 0.08, 3.36, 0, 0, true)
      glow(0x009bff, s * 6.65, -0.92, z, 3, 0.55)
      box(ink, s * 7, -0.57, z, 0.18, 0.72, 0.18)
      box(ink, s * 7, -0.2, z, 0.12, 0.105, 4)
      if (j % 3 === 0) {
        box(dark, s * 6.91, -0.67, z, 0.74, 1.47, 0.79, 0, 0.05)
        box(red, s * 6.91, 0.1, z, 0.53, 0.08, 0.35, 0, 0, true)
        glow(red, s * 6.91, 0.19, z + 0.21, 1.8)
      }
    }
    for (const [x, z] of [
      [5.6, -10],
      [4.6, -16],
      [5.9, -17],
      [5.7, -24],
    ]) {
      box(dark, s * x, -1.09, z, 1.82, 1.79, 1.82, 0, 0.12)
      box(ink, s * x, -1.1, z + 0.89, 1.52, 1.4, 0.075)
      box(steel, s * x, -1.07, z + 0.94, 1.81, 0.14, 0.1, 0.69 * s)
      for (const i of [-1, 1]) box(ink, s * x + i * 0.76, -1.02, z, 0.17, 1.74, 1.98)
      for (const i of [-1, 1]) {
        box(steel, s * x + i * 0.64, -0.29, z, 0.18, 0.19, 1.95)
        box(steel, s * x + i * 0.64, -1.83, z, 0.18, 0.19, 1.95)
        box(steel, s * x + i * 0.72, -1.04, z + 0.995, 0.039, 1.34, 0.04)
        for (let j = 0; j < 4; j++)
          box(
            0xf78732,
            s * x + i * 0.66,
            -0.64 - j * 0.102,
            z + 1.02,
            0.118,
            0.044,
            0.01,
            -i * 0.51,
          )
      }
      box(0xff763b, s * x, -0.37, z + 0.99, 0.46, 0.053, 0.07, 0, 0, true)
    }
  }
  box(ink, 0, -1.62, -29, 14, 0.78, 0.49)
  for (let k = -6; k <= 6; k++) box(0x49edff, k, -1.3, -28.72, 0.56, 0.06, 0.1, 0, 0, true)
  return finish()
}
