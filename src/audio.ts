// Short synthesized transients keep input latency and the download small.
export class Sound {
  context?: AudioContext
  enabled = true
  start() {
    if (!this.enabled || !window.AudioContext) return
    this.context ??= new AudioContext()
    if (this.context.state === 'suspended') void this.context.resume()
  }
  tone(
    start: number,
    end: number,
    length: number,
    volume: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ) {
    const c = this.context
    if (!this.enabled || !c) return
    const osc = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(g).connect(c.destination)
    osc.start(t)
    osc.stop(t + length)
  }
  play(name: string) {
    switch (name) {
      case 'shot':
        this.tone(210, 41, 0.124, 0.23, 'triangle')
        this.tone(1170, 84, 0.08, 0.059, 'sawtooth')
        break
      case 'kill':
        this.tone(106, 25, 0.39, 0.26, 'sawtooth')
        this.tone(990, 1720, 0.21, 0.095)
        break
      case 'attack':
      case 'fail':
        this.tone(164, 28, 0.56, 0.17, 'square')
        break
      case 'reload':
        this.tone(299, 662, 0.14, 0.07, 'triangle')
        break
      case 'clear':
      case 'upgrade':
        ;[493, 622, 740, 988].forEach((f, i) => this.tone(f, f, 0.41, 0.088, 'sine', i * 0.088))
        break
      default:
        this.tone(600, 900, 0.14, 0.075)
    }
  }
}
