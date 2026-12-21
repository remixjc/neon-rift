import * as T from 'three'

// A distant painted skyline, projected by view direction. The deck has its own
// perspective projection, so the seams and reflections follow the camera.
function skyline() {
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 1152
  const c = canvas.getContext('2d')!
  c.translate(2048, 960)
  let seed = 719
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(x: number, y: number, w: number, h: number, col: string | CanvasGradient) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, u: number, v: number, col: string, w = 1) {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function light(x: number, y: number, r: number, col: string, a = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, col + '00')
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = a
    rect(x - r, y - r, r * 2, r * 2, g)
    c.restore()
  }
  const sky = c.createLinearGradient(0, -770, 0, 50)
  ;['#010618', '#091336', '#152760', '#3b4ec0', '#9864dd', '#ff8caa'].forEach((s, i) =>
    sky.addColorStop([0, 0.36, 0.6, 0.78, 0.9, 1][i], s),
  )
  rect(-2048, -970, 4096, 1200, sky)
  for (let i = 0; i < 2500; i++) {
    const x = rnd() * 4100 - 2050,
      y = -rnd() * 690
    rect(x, y, 1, rnd() * 1.8, '#bff6ff88')
    if (i % 14 === 0) light(x, y, 4, '#6adfff', 0.5)
  }
  c.save()
  c.scale(1, 0.2)
  for (let i = 0; i < 600; i++)
    light(rnd() * 3200 - 1600, -rnd() * 1750, rnd() * 200 + 25, '#9264ff', rnd() * 0.15)
  c.restore()
  light(0, -30, 290, '#f44568', 0.46)
  // Colored glass, window bands, roof machinery, beacons and illuminated signs.
  const colors = ['#23dcff', '#ff338c', '#606eff', '#ffa46f', '#5abaef']
  function tower(x: number, y: number, w: number, layer: number, sign = '') {
    const h = 120 - y,
      near = layer === 3,
      col = colors[Math.floor(rnd() * colors.length)],
      facade = w * 0.72
    const g = c.createLinearGradient(x, 0, x + w, 0)
    g.addColorStop(0, '#101739')
    g.addColorStop(0.71, '#15224d')
    g.addColorStop(0.72, '#070f2a')
    g.addColorStop(1, '#0d1b3d')
    rect(x, y, w, h, g)
    rect(x, y, 2, h, '#488bff77')
    rect(x + facade, y, 1, h, '#496ec088')
    rect(x, y, w, 2, '#659cff99')
    for (let k = 0; k < 6; k++) {
      const a = x + rnd() * w,
        b = rnd() * w * 0.24
      rect(a, y - b, w * 0.05, b, '#142048')
      if (k == 0 || k === 2) {
        line(a, y - b, a, y - b - w * 0.4, '#162249', 1.5)
        rect(a - 1, y - b - w * 0.4, 3, 3, '#ff4d64')
        light(a, y - b - w * 0.4, 10, '#ff183a')
      }
    }
    const u = near ? 7 : layer + 2,
      v = near ? 10 : layer + 4
    for (let i = 0; i < w - u; i += u) {
      const b = rnd(),
        base = rnd() > 0.85 ? '#ffbf98' : '#59ccff'
      if (near) rect(x + i, y + 4, 1, h, '#030b20aa')
      for (let j = 7; j < h; j += v) {
        if (rnd() < 0.42) continue
        c.globalAlpha = 0.08 + rnd() ** 4 * b * 0.9
        rect(
          x + i + 2,
          y + j,
          u * 0.58,
          rnd() > 0.7 ? v * 0.53 : v * 0.24,
          rnd() < 0.85 ? base : col,
        )
      }
    }
    c.globalAlpha = 1
    for (let i = 0; i < h; i += v * (4 + Math.floor(rnd() * 5))) {
      rect(x, y + i, w, near ? 4 : 2, '#070e24bb')
      if (rnd() < 0.32) {
        rect(x, y + i, facade, 1.6, col)
        light(x + facade / 2, y + i, w * 0.65, col, 0.16)
      }
    }
    if (layer > 0) {
      const sx = x + (x > 0 ? 0.055 : 0.92) * w
      rect(sx, y + 4, near ? 3 : 1.5, h * 0.7, col)
      for (let j = 0; j < h * 0.65; j += 20) light(sx, y + j, 32, col, 0.15)
    }
    if (sign) {
      c.save()
      const sx = x + w * 0.38,
        sy = y + w * 0.52
      c.translate(sx, sy)
      c.transform(1, x < 0 ? 0.09 : -0.09, 0, 1, 0, 0)
      const ink = x < 0 ? '#42ebff' : '#ff398e'
      rect(-w * 0.29, -w * 0.3, w * 0.58, w * 1.84, '#050f30')
      c.strokeStyle = ink
      c.lineWidth = 1.4
      c.strokeRect(-w * 0.29, -w * 0.3, w * 0.58, w * 1.84)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = ink
      c.shadowBlur = 12
      c.fillStyle = ink
      c.font = '900 ' + w * 0.38 + 'px sans-serif'
      Array.from(sign).forEach((s, i) => c.fillText(s, 0, i * w * 0.44))
      c.restore()
      light(sx, sy + w * 0.58, w * 1.4, ink, 0.26)
    }
  }
  for (let k = 0; k < 3; k++) {
    for (let x = -2050; x < 2050;) {
      const w = (18 + rnd() * 46) * (k * 0.55 + 1),
        dist = Math.abs(x + w / 2)
      const y =
        -(34 + rnd() ** 2 * (110 + k * 50) + Math.min(260, dist * 0.49) * rnd()) * (1 + k * 0.08) +
        k * 22
      if (dist > k * 54) tower(x, y, w, k)
      x += w + rnd() * 12
    }
    const fog = c.createLinearGradient(0, -470, 0, 60)
    fog.addColorStop(0, '#2661f400')
    fog.addColorStop(0.66, k == 0 ? '#886eff88' : '#3264df55')
    fog.addColorStop(1, k === 0 ? '#ff97caee' : '#5b6de3bf')
    rect(-2048, -470, 4096, 610, fog)
  }
  tower(-290, -219, 103, 3)
  tower(201, -295, 85, 3)
  tower(-682, -550, 190, 3, '星环科技')
  tower(493, -447, 157, 3, '未来都市')
  tower(-900, -308, 280, 3)
  tower(682, -665, 262, 3)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.moveTo(s * 1080, -550 + j * 28)
      c.quadraticCurveTo(s * 460, -80 + j * 31, s * 238, -152 + j * 10)
      c.strokeStyle = '#030d25bb'
      c.lineWidth = j === 0 ? 4 : 1.4
      c.stroke()
    }
    for (let i = 0; i < 36; i++) {
      const x = s * (42 + rnd() * 940),
        y = -40 - rnd() * 250
      line(x, y, x + s * (rnd() * 24 + 3), y - 0.8, i % 2 ? '#ff7c94' : '#abfaff', 1.5)
      light(x, y, 10, i % 2 ? '#ff2166' : '#45bfff', 0.4)
    }
  }
  const mist = c.createLinearGradient(0, -170, 0, 74)
  mist.addColorStop(0, '#2961fc00')
  mist.addColorStop(1, '#2363d6c9')
  rect(-2048, -170, 4096, 265, mist)
  light(0, -46, 280, '#ff2352', 0.62)
  return new T.CanvasTexture(canvas)
}

export function environment() {
  const data = new Uint8Array(256 * 256)
  crypto.getRandomValues(data)
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      city: { value: skyline() },
      noise: { value: noise },
      aspect: { value: 1 },
      rot: { value: new T.Matrix3() },
    },
    vertexShader: `varying vec2 nd;void main(){nd=position.xy;gl_Position=vec4(nd,1.,1.);}`,
    fragmentShader: `varying vec2 nd;uniform sampler2D city,noise;uniform float aspect;uniform mat3 rot;
  vec3 sky(vec2 p){return texture2D(city,vec2(.5+p.x*.25, (192.+1024.*p.y)/1152.)).rgb;}
  float n(vec2 p){return texture2D(noise,p).r;}
  void main(){
    vec3 d=rot*vec3(nd*vec2(aspect,1.)*.5,-.866025);
    vec2 p=d.xy*(-.866025/d.z); p.y-=.015;
    vec3 color=sky(p);
    float h=-p.y;
    if(h>.058){
      vec2 deck=vec2(p.x,.866)/h*2.;
      float x=abs(deck.x),z=deck.y;
      vec2 st=deck*vec2(.29,.22);
      float r=n(st*1.7)*.43+n(st*.32)*.27+n(st*5.)*.09+n(st*.06)*.37;
      float f=fract(r*7.)*.014;
      vec2 tile=abs(fract(st+.5)-.5);
      vec2 edge=fwidth(st);
      float seam=min(tile.x/edge.x,tile.y/edge.y);
      vec3 refl=sky(vec2(p.x+(r-.6)*.18,h*.79-.13+(r-.6)*.26));
      color=mix(vec3(.026,.061,.144),refl,.14+r*r*.55)+vec3(.04,.063,.11)*r+f;
      color+=vec3(.16,.15,.29)*pow(.058/h,2.);
      color*=.24+.76*smoothstep(.35,1.4,seam);
      color+=vec3(.11,.19,.25)*(1.-smoothstep(.2,1.,abs(seam-1.6)))*r;
      float lane=abs(x-3.6);
      if(lane<.36)color*=.38;
      if(lane<.12 && fract(z*.14)<.91)color=vec3(.48,1.,1.);
      if(abs(x-2.94)<.036 || (abs(x-2.6)<.035&&fract(z*.82)<.52))color+=vec3(.36,.61,.7);
      if(abs(x-4.6)<.42 && fract((x+z)*1.45)<.54)color+=vec3(.45,.32,.17);
      float glow=exp(-lane*2.8)*.7+exp(-abs(x-6.9+r)*1.1)*r*1.4;
      color+=vec3(.0,.56,.95)*glow;
      color+=vec3(.95,.045,.26)*exp(-abs(x-2.+(r-.64)*3.)*2.1)*r*r*.6;
    }
    gl_FragColor=vec4(color,1.);
  }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.frustumCulled = false
  mesh.renderOrder = -1000
  return mesh
}
