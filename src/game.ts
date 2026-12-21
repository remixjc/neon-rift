import type { Kind } from './models'

export type Phase = 'home' | 'play' | 'pause' | 'upgrade' | 'dead' | 'win' | 'skins'
export const mods = {
  power: ['强力弹头', '单发伤害 +50%', 'Zap'],
  speed: ['极速扳机', '射速提升 35%', 'Gauge'],
  repair: ['装甲重构', '生命上限 +30，回满生命', 'ShieldPlus'],
  chain: ['电弧弹', '每发额外伤害另一架敌机', 'Waypoints'],
  drain: ['能量汲取', '每次击破恢复 4 点生命', 'HeartPulse'],
  rapid: ['速换弹匣', '弹量 +12，换弹耗时减少 30%', 'Layers'],
} as const
export type Mod = keyof typeof mods
export interface Enemy {
  id: number
  kind: Kind
  x: number
  y: number
  z: number
  size: number
  ox: number
  oy: number
  hp: number
  max: number
  age: number
  deadline: number
  flash: number
}
export type Event = {
  type: 'shot' | 'kill' | 'hit' | 'attack' | 'reload' | 'clear' | 'fail' | 'upgrade'
  enemy?: Enemy
  points?: number
  crit?: boolean
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const focal = Math.sqrt(0.75)
export const yawFor = (x: number) => -Math.atan(x / focal)
export const pitchFor = (x: number, y: number) => Math.atan(y / Math.hypot(x, focal))
export class Game {
  phase: Phase = 'home'
  wave = 1
  score = 0
  kills = 0
  combo = 0
  comboTime = 0
  boost = 0
  hp = 100
  maxHp = 100
  ammo = 24
  capacity = 24
  reload = 0
  reloadDuration = 1.06
  cool = 0
  down = false
  damage = 10
  interval = 0.107
  chain = 0
  drain = 0
  x = 0
  y = 0
  aspect = 1
  time = 0
  waveTime = 0
  enemies: Enemy[] = []
  count = 0
  total = 0
  spawnTime = 0
  id = 0
  choices: Mod[] = []
  emit: (ev: Event) => void = () => {}
  get cadence() {
    return this.interval * (this.boost > 0 ? 0.65 : 1)
  }
  get range() {
    return clamp(this.aspect * 0.321, 0.114, 0.466)
  }
  get locked() {
    let best = 1,
      target: Enemy | undefined
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.x, (e.y - this.y) * 1.24) / (e.size * 0.39 + 0.008)
      if (d < best) {
        best = d
        target = e
      }
    }
    return target
  }
  start() {
    const { emit, aspect } = this
    Object.assign(this, new Game(), { emit, aspect })
    this.nextWave()
  }
  nextWave() {
    this.phase = 'play'
    this.release()
    this.reload = this.cool = 0
    this.ammo = this.capacity
    this.x = this.waveTime = this.count = this.combo = this.comboTime = this.boost = 0
    this.y = 0.015
    this.total =
      this.wave % 5 === 0 ? 5 + Math.floor(this.wave / 5) : Math.min(4 + 2 * this.wave, 24)
    this.spawnTime = 1.75
    this.spawn(0, 0.015)
    if (this.wave % 5 !== 0) this.spawn(this.range * 0.74, 0.156)
  }
  spawn(x?: number, y?: number) {
    const id = ++this.id,
      w = this.wave,
      boss = w % 5 === 0 && !this.count
    const kind: Kind = boss
      ? 'boss'
      : w >= 3 && this.count % 4 === 2
        ? 'heavy'
        : w >= 2 && this.count % 3 === 1
          ? 'dart'
          : 'scout'
    const hp =
      { boss: 390, heavy: 100, dart: 30, scout: 40 }[kind] *
      (1 + 0.085 * (w - 1) + Math.max(w - 5, 0) * 0.13) *
      Math.pow(1.17, Math.max(w - 5, 0))
    let ox = x ?? 0,
      oy = y ?? 0
    if (x === undefined) {
      let best = -1
      for (let i = 0; i < 22; i++) {
        const a = (Math.random() * 2 - 1) * this.range * 0.9,
          b = Math.random() * 0.249 - 0.016
        const dist = Math.min(
          ...this.enemies.map((e) => Math.hypot(e.x - a, (e.y - b) * 1.5)),
          0.32,
        )
        if (dist > best) {
          ox = a
          oy = b
          best = dist
        }
      }
    }
    const size = Math.min(
      kind === 'boss' ? 0.34 : kind === 'heavy' ? 0.212 : kind === 'dart' ? 0.135 : 0.164,
      this.aspect * (boss ? 0.61 : 0.31),
    )
    this.enemies.push({
      id,
      kind,
      x: ox,
      y: oy,
      z: 15,
      size,
      ox,
      oy,
      hp,
      max: hp,
      age: 0,
      flash: 0,
      deadline: boss ? 3.6 : Math.max(2.55, 5.8 - w * 0.32) + Math.random() * 1.6,
    })
    this.count++
  }
  press() {
    this.down = true
    if (!this.reload && this.cool <= 0) this.shoot()
  }
  move(dx: number, dy: number) {
    const k = this.locked ? 0.92 : 1.24
    this.x = clamp(this.x + dx * k, -this.range - 0.038, this.range + 0.038)
    this.y = clamp(this.y + dy * k, -0.104, 0.343)
  }
  release() {
    this.down = false
    if (this.ammo < this.capacity && !this.reload) this.beginReload()
  }
  beginReload() {
    this.reload = this.reloadDuration
    this.emit({ type: 'reload' })
  }
  private hit(enemy: Enemy, amount: number, crit: boolean) {
    enemy.hp -= amount
    enemy.flash = 0.1
    this.emit({ type: 'hit', enemy, crit })
    if (enemy.hp > 0) return
    this.enemies.splice(this.enemies.indexOf(enemy), 1)
    this.comboTime = 2.5
    this.combo++
    this.kills++
    if (this.combo % 5 === 0) {
      this.boost = 3
      this.ammo = this.capacity
    }
    const points =
      ({ boss: 2000, heavy: 250, scout: 100, dart: 150 }[enemy.kind] + (crit ? 50 : 0)) *
      Math.min(this.combo, 8)
    this.score += points
    this.hp = Math.min(this.maxHp, this.hp + this.drain)
    this.emit({ type: 'kill', enemy, points, crit })
  }
  private shoot() {
    const enemy = this.locked
    if (!this.boost) this.ammo--
    this.cool = this.cadence
    this.emit({ type: 'shot', enemy })
    if (enemy) {
      const crit = Math.hypot(enemy.x - this.x, enemy.y - this.y) < enemy.size * 0.122
      this.hit(enemy, this.damage * (crit ? 1.8 : 1), crit)
      const next = this.enemies.find((e) => e !== enemy)
      if (next && this.chain) this.hit(next, this.damage * this.chain, false)
    }
    if (!this.ammo) this.beginReload()
  }
  update(dt: number) {
    if (this.phase !== 'play') return
    this.time += dt
    this.waveTime += dt
    this.cool -= dt
    this.boost = Math.max(0, this.boost - dt)
    this.comboTime -= dt
    if (this.comboTime <= 0) this.combo = 0
    if (this.reload > 0) {
      this.reload = Math.max(0, this.reload - dt)
      if (!this.reload) this.ammo = this.capacity
    }
    this.spawnTime -= dt
    if (
      this.count < this.total &&
      this.enemies.length < Math.min(5, 2 + this.wave) &&
      (this.spawnTime <= 0 || !this.enemies.length)
    ) {
      this.spawn()
      this.spawnTime = Math.max(0.66, 1.97 - this.wave * 0.17)
    }
    for (const e of this.enemies) {
      const boss = e.kind === 'boss',
        dart = e.kind === 'dart'
      e.age += dt
      e.deadline -= dt
      e.flash = Math.max(0, e.flash - dt)
      const t = e.age * (dart ? 2.18 : boss ? 0.9 : 1.33) + e.id * 4.2
      const drift = Math.min(e.age * 0.66, 1)
      e.x = clamp(
        e.ox + Math.sin(t) * this.range * drift * (dart ? 0.46 : boss ? 0.68 : 0.17),
        -this.range,
        this.range,
      )
      e.y = clamp(
        e.oy + Math.cos(t * 1.7) * 0.029 * drift + (boss ? 0.115 * drift : 0),
        -0.023,
        0.28,
      )
      e.z = Math.max(7, 16 - e.age * 0.81)
      if (e.deadline <= 0) {
        this.hp = Math.max(
          0,
          this.hp -
            ({ scout: 9, heavy: 16, boss: 21, dart: 7 }[e.kind] + Math.max(0, this.wave - 5)),
        )
        this.emit({ type: 'attack', enemy: e })
        e.deadline = boss ? (e.hp < e.max * 0.5 ? 1.65 : 2.85) : 3.85
        if (!this.hp) {
          this.phase = 'dead'
          this.down = false
          this.emit({ type: 'fail' })
          return
        }
      }
    }
    if (this.down && !this.reload && this.cool <= 0 && this.locked) this.shoot()

    if (!this.enemies.length && this.count === this.total) {
      this.down = false
      this.phase = this.wave === 5 ? 'win' : 'upgrade'
      this.offer()
      this.emit({ type: 'clear' })
    }
  }
  offer() {
    const pool = (Object.keys(mods) as Mod[]).filter((k) => k !== 'speed' || this.interval > 0.048)
    this.choices = []
    while (this.choices.length < 3)
      this.choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  }
  choose(k: Mod) {
    if (this.phase !== 'upgrade' || !this.choices.includes(k)) return
    switch (k) {
      case 'power':
        this.damage *= 1.5
        break
      case 'speed':
        this.interval /= 1.35
        break
      case 'repair':
        this.maxHp += 30
        this.hp = this.maxHp
        break
      case 'chain':
        this.chain += 0.5
        break
      case 'drain':
        this.drain += 4
        break
      case 'rapid':
        this.capacity += 12
        this.reloadDuration *= 0.7
        break
    }
    this.wave++
    this.hp = Math.min(this.maxHp, this.hp + 12)
    this.emit({ type: 'upgrade' })
    this.nextWave()
  }
}
