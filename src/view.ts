import * as T from 'three'
import { Game, yawFor, pitchFor, type Event, type Enemy } from './game'
import { environment } from './city'
import { drone, flare, platform, rifle, type Kind } from './models'

export class View {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(60, 1, 0.025, 120)
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector('canvas')!,
    antialias: true,
    alpha: false,
  })
  city = environment()
  models = {
    scout: drone('scout'),
    heavy: drone('heavy'),
    dart: drone('dart'),
    boss: drone('boss'),
  }
  enemies = new Map<number, T.Group>()
  gun = rifle(0)
  flash = flare(0x44edff, 0.61)
  particles: { mesh: T.Object3D; v: T.Vector3; ttl: number; life: number }[] = []
  burst = new T.BoxGeometry(0.056, 0.056, 0.29)
  sparks = [0xffb152, 0xff4024, 0xaaffff].map((color) => new T.MeshBasicMaterial({ color }))
  tracer = new T.CylinderGeometry(0.012, 0.026, 1, 6).rotateX(Math.PI / 2)
  constructor() {
    const sun = new T.DirectionalLight(0xc1dcff, 2.05),
      rim = new T.DirectionalLight(0x6dd7ff, 3.6),
      edge = new T.DirectionalLight(0xff387f, 2.25)
    sun.position.set(-3, 6, 2)
    rim.position.set(-4, 2, -6)
    edge.position.set(6, 3, -3)
    this.scene.add(
      this.camera,
      this.city,
      platform(),
      sun,
      rim,
      edge,
      new T.HemisphereLight(0x9cafff, 0xb14e98, 1.24),
    )
    this.camera.add(this.gun)
    this.gun.add(this.flash)
    this.flash.position.set(0, 0.025, -0.651)
    this.flash.visible = false
    this.resize()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2800000 / w / h)))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.city.material.uniforms.aspect.value = w / h
  }
  target(id: number, kind: Kind, x: number, y: number, z: number, size: number, roll = 0) {
    let mesh = this.enemies.get(id)
    if (mesh && mesh.name !== kind) {
      this.scene.remove(mesh)
      mesh = undefined
    }
    if (!mesh) {
      mesh = this.models[kind].clone()
      mesh.name = kind
      this.scene.add(mesh)
      this.enemies.set(id, mesh)
    }
    mesh.position.set((x * z) / 0.866, (y * z) / 0.866, -z)
    mesh.rotation.set(0.04, Math.atan(-x / 0.866), roll)
    mesh.scale.setScalar((size * z) / 0.866 / 4.4)
    return mesh
  }
  skin(index: number) {
    this.camera.remove(this.gun)
    this.gun.remove(this.flash)
    this.gun.traverse((n) => {
      if (n instanceof T.Mesh) n.geometry.dispose()
      if (n instanceof T.Sprite) n.material.dispose()
    })
    this.gun = rifle(index)
    this.camera.add(this.gun)
    this.gun.add(this.flash)
  }
  project(e: Enemy) {
    const p = new T.Vector3((e.x * e.z) / 0.866, (e.y * e.z) / 0.866, -e.z).project(this.camera)
    return { x: (innerWidth * (1 + p.x)) / 2, y: (innerHeight * (1 - p.y)) / 2 }
  }
  effect(ev: Event) {
    const e = ev.enemy
    const pos = e
      ? new T.Vector3((e.x * e.z) / 0.866, (e.y * e.z) / 0.866, -e.z)
      : new T.Vector3(0, 0, -24).applyQuaternion(this.camera.quaternion)
    const add = (mesh: T.Object3D, life: number, v = new T.Vector3()) => {
      this.scene.add(mesh)
      this.particles.push({ mesh, v, life, ttl: life })
    }
    if (ev.type === 'shot' || ev.type === 'attack') {
      const attack = ev.type === 'attack'
      const from = attack
        ? new T.Vector3(-0.08, -0.06, -0.3).applyQuaternion(this.camera.quaternion)
        : this.flash.getWorldPosition(new T.Vector3())
      const ray = new T.Mesh(this.tracer, this.sparks[attack ? 1 : 2])
      ray.position.lerpVectors(from, pos, 0.5)
      ray.lookAt(pos)
      ray.scale.z = from.distanceTo(pos)
      add(ray, attack ? 0.18 : 0.064)
    } else if (ev.type === 'kill' || ev.type === 'hit') {
      const kill = ev.type === 'kill'
      const flash = flare(kill ? 0xff6921 : 0x72faff, kill ? 5 : 2)
      flash.position.copy(pos)
      add(flash, kill ? 0.38 : 0.13)
      for (let i = 0; i < (kill ? 32 : 5); i++) {
        const v = new T.Vector3()
          .randomDirection()
          .multiplyScalar(1 + Math.random() * (kill ? 9 : 4))
        const shard = new T.Mesh(this.burst, this.sparks[i % 3])
        shard.position.copy(pos)
        shard.lookAt(pos.clone().add(v))
        add(shard, (kill ? 0.38 : 0.14) * (0.5 + Math.random()), v)
      }
    }
  }
  render(game: Game, dt: number, t: number, home: boolean) {
    const ids = new Set<number>(),
      a = Math.min(this.camera.aspect, 1.55)
    if (home) {
      const poses = [
        [-a * 0.204, 0.089, 10, Math.min(0.247, a * 0.34), 0.14],
        [a * 0.199, 0.145, 14, Math.min(0.174, a * 0.259), -0.16],
        [a * 0.151, 0.018, 19, Math.min(0.107, a * 0.154), -0.06],
      ]
      poses.forEach(([x, y, z, size, r], i) => {
        ids.add(-i)
        this.target(
          -i,
          'scout',
          x + 0.005 * Math.cos(t + i),
          y + 0.009 * Math.sin(1.6 * t + i * 4),
          z,
          size,
          r + 0.045 * Math.sin(t + i),
        )
      })
    } else
      for (const e of game.enemies) {
        ids.add(e.id)
        const enemy = this.target(
          e.id,
          e.kind,
          e.x,
          e.y,
          e.z,
          e.size * Math.min(1, 0.42 + e.age * 3.9),
          Math.sin(e.age * 2 + e.id) * 0.15 + e.flash,
        )
        enemy.children[enemy.children.length - 1].visible = e.flash < 0.065
      }
    for (const [id, mesh] of this.enemies)
      if (!ids.has(id)) {
        this.scene.remove(mesh)
        this.enemies.delete(id)
      }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.ttl -= dt
      if (home || p.ttl <= 0) {
        this.scene.remove(p.mesh)
        if (p.mesh instanceof T.Sprite) p.mesh.material.dispose()
        this.particles.splice(i, 1)
      } else {
        p.mesh.position.addScaledVector(p.v, dt)
        if (p.mesh instanceof T.Sprite) p.mesh.material.opacity = p.ttl / p.life
        else if (p.mesh instanceof T.Mesh && p.mesh.geometry === this.burst) {
          p.v.y -= dt * 11
          p.mesh.scale.setScalar(p.ttl / p.life)
        }
      }
    }
    const recoil = Math.max(0, game.cool / game.cadence)
    this.draw(
      home ? 0 : yawFor(game.x),
      home ? 0 : pitchFor(game.x, game.y) - 0.017 + recoil * 0.003,
      home ? 0 : recoil,
      home ? 0 : Math.sin((Math.PI * game.reload) / game.reloadDuration),
      t,
    )
  }
  draw(yaw = 0, pitch = 0, recoil = 0, reload = 0, t = 0) {
    const a = this.camera.aspect,
      m = T.MathUtils.clamp((1 - a) * 1.65, 0, 1)
    this.gun.position.set(
      0.291 - 0.134 * m,
      -0.393 - 0.034 * m - 0.14 * reload + Math.sin(t * 2) * 0.003,
      -0.644 - 0.123 * m + recoil * 0.042,
    )
    this.gun.rotation.set(
      0.045 + recoil * 0.055 + 0.18 * reload,
      0.315 - 0.148 * m + 0.3 * reload,
      -0.055 - 0.36 * reload,
    )
    this.flash.visible = recoil > 0.56
    this.camera.rotation.set(pitch + 0.017, yaw, 0, 'YXZ')
    this.camera.updateMatrixWorld()
    this.city.material.uniforms.rot.value.setFromMatrix4(this.camera.matrixWorld)
    this.renderer.render(this.scene, this.camera)
  }
}
