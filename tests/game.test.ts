import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
const dt = 1 / 60
test('按住射击，松手换弹，暂停冻结进度', () => {
  const g = new Game()
  g.start()
  g.press()
  assert.equal(g.ammo, 23)
  for (let i = 0; i < 30; i++) g.update(dt)
  assert.equal(g.kills, 1)
  g.release()
  const t = g.reload
  g.phase = 'pause'
  g.update(0.3)
  assert.equal(g.reload, t)
  g.phase = 'play'
  for (let i = 0; i < 65; i++) g.update(dt)
  assert.equal(g.ammo, g.capacity)
})
test('防守失败可以重新开始', () => {
  const g = new Game()
  g.start()
  for (let i = 0; i < 3600; i++) g.update(dt)
  assert.equal(g.phase, 'dead')
  g.start()
  assert.equal(g.hp, 100)
  assert.equal(g.enemies.length, 2)
  assert.equal(g.score, 0)
})
test('五波通关、连击超载和无尽模式', () => {
  const g = new Game()
  g.aspect = 0.46
  g.start()
  let boosted = false
  for (let w = 1; w <= 5; w++) {
    assert.equal(g.wave, w)
    if (w === 5) assert.equal(g.enemies[0].kind, 'boss')
    g.press()
    for (let frame = 0; frame < 3600 && g.phase === 'play'; frame++) {
      const e = g.enemies[0]
      if (e) {
        g.x = e.x
        g.y = e.y
      }
      g.update(dt)
      if (g.boost > 0) boosted = true
    }
    assert.equal(g.phase, w === 5 ? 'win' : 'upgrade')
    assert.equal(new Set(g.choices).size, 3)
    if (g.phase === 'win') g.phase = 'upgrade'
    g.choose(g.choices[0])
  }
  assert.equal(g.wave, 6)
  assert.equal(g.phase, 'play')
  assert.ok(boosted)
})
