import '@fontsource/orbitron/latin-900.css'
import '@fontsource/rajdhani/latin-700.css'
import './style.css'
import {
  createElement,
  Trophy,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Pause,
  Play,
  ChevronsRight,
  Hand,
  ShieldPlus,
  Layers,
  HeartPulse,
  Waypoints,
  Gauge,
  Zap,
  Crosshair,
  X,
  Lock,
  Check,
  Paintbrush,
  Home,
  RotateCw,
  Heart,
  type IconNode,
} from 'lucide'
import { Game, mods, type Mod } from './game'
import { View } from './view'
import { Sound } from './audio'
import { finishes } from './models'

const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const canvas = $('canvas'),
  hud = $('#hud'),
  fx = $('#effects')
const icon = (i: IconNode) => createElement(i).outerHTML
const num = (n: number, l = 2) => String(n).padStart(l, '0')
const button = (key: string, title: string, i: IconNode, cls = 'tool') =>
  `<button class="${cls}" data-key="${key}" title="${title}" aria-label="${title}">${icon(i)}</button>`
let view: View
try {
  view = new View()
} catch (e) {
  hud.innerHTML =
    '<section class="sheet"><h2>无法启动 3D 画面</h2><p>请开启浏览器硬件加速，或更换支持 WebGL 2 的浏览器。</p><button onclick="location.reload()">重试</button></section>'
  throw e
}
const game = new Game(),
  sound = new Sound()
const store = { best: 0, kills: 0, skin: 0, sound: true }
try {
  const data = JSON.parse(localStorage.getItem('neon-rift-v1') || '{}')
  for (const k of ['best', 'kills', 'skin'] as const)
    if (Number.isSafeInteger(data[k]) && data[k] >= 0) store[k] = data[k]
  store.sound = data.sound !== false
} catch {}
const save = () => {
  try {
    localStorage.setItem('neon-rift-v1', JSON.stringify(store))
  } catch {}
}
const skins = ['极地脉冲', '熔金烈焰', '星云幻紫', '量子荧光'],
  unlock = [0, 30, 100, 250]
if (!(store.kills >= unlock[store.skin])) store.skin = 0
if (store.skin) view.skin(store.skin)
sound.enabled = store.sound
const home = () => game.phase === 'home' || game.phase === 'skins'
const modIcons = { Zap, Gauge, ShieldPlus, Layers, Waypoints, HeartPulse }
const cross = '<div id="cross"><i></i><i></i><i></i><i></i><b></b></div>'
const primary = (key: string, title: string, i: IconNode = ChevronsRight) =>
  `<button class="primary" data-key="${key}"><span>${title}</span>${icon(i)}</button>`
const audio = () =>
  button('sound', sound.enabled ? '关闭声音' : '开启声音', sound.enabled ? Volume2 : VolumeX)
const close = () => button('home', '返回首页', X, 'close')
let phase = '',
  lastBest = 0
function drawUI() {
  phase = game.phase
  hud.classList.remove('powered')
  fx.replaceChildren()
  const fullscreen = document.fullscreenEnabled
    ? button(
        'full',
        document.fullscreenElement ? '退出全屏' : '全屏',
        document.fullscreenElement ? Minimize : Maximize,
      )
    : ''
  const summary = `<div class="summary">第 ${num(game.wave)} 波 <i>/</i> 击破 ${game.kills} <i>/</i> 得分 ${game.score}</div>`
  const sheet = (tag: string, title: string, content: string) =>
    `<div class="scrim"><section class="sheet"><div class="tag">${tag}</div><h2>${title}</h2>${content}</section></div>`
  switch (game.phase) {
    case 'home':
      hud.innerHTML = `<div class="corner record">${icon(Trophy)}<div><small>最高分</small><strong>${num(store.best, 6)}</strong></div></div>
   <div class="tools">${button('skins', '武器涂装', Paintbrush)}${audio()}${fullscreen}</div>
   <header><h1 aria-label="NEON RIFT"><span>NEON</span> <em>RIFT</em></h1><h2>霓虹裂隙</h2></header>${cross}
   <footer>${primary('start', '开始行动')}<p>${icon(Hand)}单指滑动瞄准 <i>·</i> 锁定自动射击</p></footer>`
      break
    case 'skins':
      hud.innerHTML = sheet(
        'ARMORY',
        '武器涂装',
        `${close()}<p>累计击破 ${store.kills} 架</p><div class="options">${skins.map((s, i) => `<button class="choice ${store.skin === i ? 'chosen' : ''}" data-key="skin${i}" ${store.kills < unlock[i] ? 'disabled' : ''}><b style="--swatch:#${finishes[i].toString(16).padStart(6, '0')}"></b>${s}<small>${store.kills < unlock[i] ? unlock[i] + ' 击破解锁 ' + icon(Lock) : store.skin === i ? '已装备 ' + icon(Check) : '装备'}</small></button>`).join('')}</div>`,
      )
      break
    case 'play':
      hud.innerHTML = `<div id="damage"></div><div class="corner score"><small>得分</small><strong></strong><div id="combo"></div></div>
   <div class="wave"><b>${game.wave > 5 ? '无尽 ' : ''}第 ${num(game.wave)} 波</b><div class="track"><i></i></div></div>
   <div class="tools">${button('pause', '暂停', Pause)}</div>
   <div id="targets"></div>${cross}<div id="feedback"></div><div id="notice"></div>
   <div class="stats"><div class="life">${icon(Heart)}<strong></strong><div class="track"><i></i></div></div>
   <div class="ammo"><span class="bullets"></span><strong></strong><small> / ${game.capacity}</small><div class="track"><i></i></div></div></div>
   <div id="hint"></div>`
      updateUI()
      break
    case 'pause':
      hud.innerHTML = sheet(
        'PAUSED',
        '行动暂停',
        `${summary}<p>按住滑动瞄准，松手换弹<br>连续击破 5 架，触发 3 秒极速无限弹药<br>优先击落红色预警的敌机，瞄准核心打出暴击</p>${primary('resume', '继续行动', Play)}<div class="row">${audio()}${fullscreen}${button('home', '结束并返回首页', Home)}</div>`,
      )
      break
    case 'upgrade':
      hud.innerHTML = sheet(
        'WAVE ' + num(game.wave) + '  /  CLEAR',
        '选择强化',
        `<p>下一波 ${game.wave % 5 === 4 ? '· 旗舰来袭' : '· 生命恢复 12 点'}</p><div class="options">${game.choices.map((k) => `<button class="choice" data-key="${k}">${icon(modIcons[mods[k][2]])}<span>${mods[k][0]}<small>${mods[k][1]}</small></span>${icon(ChevronsRight)}</button>`).join('')}</div>`,
      )
      break
    default: {
      const win = game.phase === 'win',
        next = unlock.findIndex((n) => n > store.kills)
      hud.innerHTML = sheet(
        win ? 'MISSION COMPLETE' : 'SIGNAL LOST',
        win ? '防线守住了' : '防线失守',
        `${summary}<p>${game.score > lastBest ? '刷新纪录！' : '历史最高分 ' + store.best}<br>${next < 0 ? '全部涂装已解锁' : '再击破 ' + (unlock[next] - store.kills) + ' 架解锁「' + skins[next] + '」'}</p>
  ${win ? primary('endless', '无尽挑战') : primary('start', '再来一局', RotateCw)}
  <button class="return" data-key="home">返回首页</button>`,
      )
    }
  }
}
const set = (sel: string, text: string) => {
  const el = $(sel)
  if (el.textContent !== text) el.textContent = text
}
const bar = (sel: string, n: number) => {
  $(sel + ' i').style.transform = 'scaleX(' + n + ')'
}
function updateUI() {
  const g = game,
    lock = g.locked
  set('.score strong', num(g.score, 6))
  set('#combo', g.combo > 1 ? '×' + g.combo + ' 连击' : '')
  set('.life strong', String(g.hp))
  set('.ammo strong', num(g.ammo))
  $('.life').classList.toggle('danger', g.hp < 35)
  bar('.life', g.hp / g.maxHp)
  bar('.ammo', g.reload ? 1 - g.reload / g.reloadDuration : g.ammo / g.capacity)
  bar('.wave', (g.count - g.enemies.length) / g.total)
  $('#cross').classList.toggle('lock', !!lock)
  set('#notice', g.reload ? '换弹中' : g.wave % 5 === 0 && g.waveTime < 1.8 ? '旗舰来袭' : '')
  hud.classList.toggle('powered', g.boost > 0)
  set(
    '#hint',
    g.boost > 0
      ? '⚡ 超载 · 无限弹药 ' + g.boost.toFixed(1) + 's'
      : g.wave === 1 && g.kills < 2 && !g.down
        ? '按住滑动瞄准 · 松手换弹'
        : g.wave === 1 && g.combo >= 2
          ? '达成 5 连击 · 触发超载'
          : '',
  )
  const targets = $('#targets')
  while (targets.childElementCount > g.enemies.length) targets.lastElementChild!.remove()
  g.enemies.forEach((e, i) => {
    let tag = targets.children[i] as HTMLElement
    if (!tag) {
      tag = document.createElement('div')
      tag.innerHTML = '<span></span><i></i>'
      targets.appendChild(tag)
    }
    const p = view.project(e),
      w = Math.min(112, e.size * innerHeight * 0.61)
    p.x = Math.max(23, Math.min(innerWidth - 23, p.x))
    const off = p.x === 23 || p.x === innerWidth - 23,
      warning = e.deadline < 1.4
    tag.className = 'target' + (warning ? ' warn' : '') + (off ? ' off' : '')
    tag.style.cssText = `--radius:${e.size * innerHeight * 0.66}px;width:${off ? 26 : w}px;transform:translate(-50%,0) translate(${p.x}px,${Math.max(80, p.y - e.size * innerHeight * 0.35 - 9)}px)`
    tag.firstElementChild!.textContent = off
      ? p.x === 23
        ? '❮'
        : '❯'
      : warning
        ? '⚠ ' + e.deadline.toFixed(1)
        : e.kind === 'boss'
          ? '旗舰'
          : ''
    ;(tag.lastElementChild as HTMLElement).style.transform = 'scaleX(' + e.hp / e.max + ')'
  })
}
function ping(el: HTMLElement) {
  el.getAnimations().forEach((a) => a.cancel())
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360 })
}
game.emit = (ev) => {
  if (ev.type !== 'hit') sound.play(ev.type)
  view.effect(ev)
  if (ev.type === 'attack') ping($('#damage'))
  if (ev.type === 'hit' && ev.enemy && ev.enemy.hp > 0 && ev.enemy === game.locked) {
    set('#feedback', ev.crit ? '✦' : '×')
    ping($('#feedback'))
  }
  if (ev.type === 'kill' && ev.enemy) {
    store.best = Math.max(store.best, game.score)
    store.kills++
    save()
    const p = view.project(ev.enemy),
      el = document.createElement('div')
    el.className = 'points'
    el.style.cssText = `left:${p.x}px;top:${p.y}px`
    el.textContent = (ev.crit ? '暴击 ' : '') + '+' + ev.points
    fx.appendChild(el)
    el.onanimationend = () => el.remove()
  }
}
let pointer = -1,
  x = 0,
  y = 0,
  blocked = false
function pause() {
  if (game.phase !== 'play') return
  game.release()
  pointer = -1
  game.phase = 'pause'
  drawUI()
}
hud.addEventListener('click', async (ev) => {
  const key = (ev.target as Element).closest('button')?.dataset.key
  if (!key || blocked) return
  if (key === 'sound') {
    store.sound = sound.enabled = !sound.enabled
    save()
  }
  sound.start()
  sound.play('ui')
  switch (key) {
    case 'start':
      lastBest = store.best
      game.start()
      break
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {}
      break
    case 'home':
      game.phase = 'home'
      break
    case 'skins':
      game.phase = 'skins'
      break
    case 'pause':
      pause()
      return
    case 'resume':
      game.phase = 'play'
      break
    case 'endless':
      game.phase = 'upgrade'
      break
    default:
      if (key.startsWith('skin')) {
        const idx = Number(key.slice(4))
        if (store.kills >= unlock[idx]) {
          store.skin = idx
          save()
          view.skin(idx)
          game.phase = 'home'
        }
      } else if (key in mods) game.choose(key as Mod)
  }
  drawUI()
})
canvas.onpointerdown = (ev) => {
  if (game.phase !== 'play' || pointer >= 0 || ev.button !== 0) return
  pointer = ev.pointerId
  canvas.setPointerCapture(pointer)
  x = ev.clientX
  y = ev.clientY
  game.press()
}
canvas.onpointermove = (ev) => {
  if (pointer !== ev.pointerId || game.phase !== 'play') return
  game.move((ev.clientX - x) / innerHeight, (y - ev.clientY) / innerHeight)
  x = ev.clientX
  y = ev.clientY
}
canvas.onlostpointercapture = (ev) => {
  if (pointer !== ev.pointerId) return
  pointer = -1
  if (game.phase === 'play') game.release()
}
window.oncontextmenu = (ev) => ev.preventDefault()
window.onkeydown = (ev) => {
  if (ev.key === 'Escape') {
    if (game.phase === 'pause') {
      $('[data-key=resume]').click()
    } else if (game.phase === 'skins') {
      $('[data-key=home]').click()
    } else pause()
  }
}
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
}
document.onfullscreenchange = () => {
  if (home() || game.phase === 'pause') drawUI()
}
canvas.addEventListener('webglcontextlost', (ev) => {
  ev.preventDefault()
  pause()
  blocked = true
})
canvas.addEventListener('webglcontextrestored', () => {
  blocked = false
  view.resize()
})
function resize() {
  view.resize()
  const prev = game.range
  game.aspect = view.camera.aspect
  const factor = game.range / prev
  game.x *= factor
  for (const e of game.enemies) {
    e.ox *= factor
    e.x *= factor
  }
  game.move(0, 0)
}
window.addEventListener('resize', resize)
resize()
drawUI()
let last = performance.now(),
  time = 0
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
function frame(now: number) {
  requestAnimationFrame(frame)
  if (blocked || document.hidden) return
  if (game.phase !== 'play' && now - last < 30) return
  const dt = Math.min(0.075, (now - last) * 0.001)
  last = now
  if (!reduce.matches) time += dt
  game.update(dt)
  view.render(game, dt, time, home())
  if (phase !== game.phase) {
    pointer = -1
    drawUI()
  }
  if (game.phase === 'play') updateUI()
}
requestAnimationFrame(frame)
