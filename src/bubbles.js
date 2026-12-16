// Cached sphere sprites keep the small, out-of-focus particles inexpensive.
function sphere(hue, blur) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 120
  const c = sprite.getContext('2d')
  const base = c.createRadialGradient(49, 40, 1, 60, 60, 37)
  const colors = [
    `hsl(${hue} 86% 57%)`,
    `hsl(${hue} 94% 34%)`,
    `hsl(${hue} 92% 17%)`,
    `hsl(${hue} 95% 46%)`,
  ]
  ;[0, 0.4, 0.85, 1].forEach((stop, i) => base.addColorStop(stop, colors[i]))
  c.fillStyle = base
  c.beginPath()
  c.arc(60, 60, 36, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#e7ffffed'
  c.beginPath()
  c.ellipse(47, 40, 9, 4, -0.54, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#9fe7ffc2'
  c.lineWidth = 3
  c.beginPath()
  c.arc(60, 60, 30, 0.32, 1.5)
  c.stroke()
  if (blur) {
    c.filter = 'blur(' + blur + 'px)'
    c.globalCompositeOperation = 'copy'
    c.drawImage(sprite, 0, 0)
  }
  return sprite
}

export function createBubbles(canvas) {
  const context = canvas.getContext('2d')
  const atlas = [197, 203, 207].flatMap((hue) => [0, 6, 13].map((blur) => sphere(hue, blur)))
  let seed = 1938
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const dots = Array.from({ length: 440 }, (_, i) => {
    const far = random()
    const focus = far < 0.24 ? 2 : far < 0.54 ? 1 : 0
    return {
      t: i < 210 ? random() * 0.5 - 0.055 : i < 330 ? random() * 0.35 + 0.7 : random(),
      spread: random() + random() + random() - 1.5,
      offset: random() - 0.5,
      phase: random() * Math.PI * 2,
      rad: 2.2 + Math.pow(random(), 3.4) * 13,
      depth: 0.4 + random(),
      sprite: atlas[Math.floor(random() * 3) * 3 + focus],
      alpha: (0.55 + 0.45 * random()) * (focus === 2 ? 0.65 : 1),
    }
  })
  let w, h
  return {
    resize(width, height, ratio) {
      w = width
      h = height
      canvas.width = w * ratio
      canvas.height = h * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    },
    draw(time, scroll, mouseX, mouseY) {
      context.clearRect(0, 0, w, h)
      const scale = Math.min(w / 1240, h / 680)
      const mobile = w / h < 0.9
      const travel = Math.min(1, scroll)
      for (const p of dots) {
        const t = p.t
        const wave = p.phase + scroll * 1.2 + time * 0.33
        const arc = 0.924 - 0.73 * t + 0.124 * Math.sin(5.5 * t - 0.32)
        const dispersion = 0.103 + 0.145 * Math.pow(Math.abs(t * 2 - 1), 0.8)
        const curveX = arc + p.spread * dispersion
        const side = curveX > 0.5 ? 1 : -1
        const tunnel = travel * (0.22 + Math.sin(wave) * 0.05)
        const x = (curveX + side * tunnel) * w + (Math.cos(wave) * 8 + mouseX * 10) * p.depth
        const y = (t + p.offset * 0.14) * h + (Math.sin(wave) * 10 + mouseY * 10) * p.depth - scroll * 10
        if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue
        const size = p.rad * Math.max(scale, 0.65) * 1.66 * (1 + travel * p.depth * 0.5)
        context.globalAlpha = p.alpha * (mobile ? 0.75 : 1)
        // Leave clear space around the foreground controls and copy.
        const below = (y - h * 0.79) / (h * 0.075)
        const left = (Math.max(285, w * 0.24) - x) / 65
        const fade = Math.max(0, Math.min(1, below, left))
        context.globalAlpha *= 1 - fade
        if (mobile ? y > h * 0.44 : x < w * 0.51) context.globalAlpha *= 1 - travel * 0.91
        context.drawImage(p.sprite, x - size / 2, y - size / 2, size, size)
      }
    },
  }
}
