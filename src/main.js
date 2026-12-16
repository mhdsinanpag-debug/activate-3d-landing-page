import './style.css'
import { products } from './products'
import { createRenderer } from './model'
import { createBubbles } from './bubbles'
import { setupMenu } from './menu'

const $ = (selector) => document.querySelector(selector)
const stage = $('.stage')
const heading = $('h1')
const details = $('#details')
const copy = $('#copy')
const choices = $('#choices')
const explore = $('#explore')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const bubbles = createBubbles($('#bubbles'))
const clamp = (n) => Math.min(1, Math.max(0, n))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const count = products.length
const mod = (n) => (n + count) % count
let width,
  height,
  mobile,
  step,
  offset = 0,
  current = -1,
  hover = -1
let targetX = 0,
  targetY = 0,
  mouseX = 0,
  mouseY = 0,
  progress = 0,
  last = 0,
  time = 0
let renderer,
  raf,
  resetOffset = false
const focus = Array(count).fill(0)

function go(position) {
  window.scrollTo({ top: step * position, behavior: reduced.matches ? 'instant' : 'smooth' })
}
function select(index) {
  if (progress < 0.5) {
    offset = index
    go(1)
  } else {
    go(mod(index - offset) + 1)
  }
}

const buttons = products.map(({ name, color }, i) => {
  const hit = document.createElement('button')
  hit.setAttribute('aria-label', 'Explore ' + name)
  hit.onclick = () => select(i)
  hit.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') hover = i
  }
  hit.onpointerleave = () => {
    if (hover === i) hover = -1
  }
  choices.append(hit)
  const swatch = document.createElement('button')
  swatch.setAttribute('aria-label', name)
  swatch.title = name
  swatch.style.setProperty('--color', color)
  swatch.onclick = () => select(i)
  $('#swatches').append(swatch)
  return { hit, swatch }
})
setupMenu(() => go(0))
$('.prev').onclick = () => select(mod(current - 1))
$('.next').onclick = () => select(mod(current + 1))
explore.onclick = () => go(progress < 0.5 ? 1 : 0)

function resize() {
  width = stage.clientWidth
  height = stage.clientHeight
  mobile = width / innerHeight < 0.9
  const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3800000 / (width * height)))
  step = Math.round(innerHeight * 0.78)
  $('main').style.height = innerHeight + step * count + 'px'
  bubbles.resize(width, height, ratio)
  renderer?.resize(width, height, ratio)
  current = -1
  requestFrame()
}

function pose(i, scroll, dt) {
  const [cx, cy, h, angle] = products[i][mobile ? 'mobile' : 'desktop']
  const enter = smooth((scroll - 0.02) / 0.91)
  const distance = mod(i - offset) + 1 - Math.max(1, scroll)
  const away = smooth((Math.abs(distance) - 0.12) / 0.86)
  const dir = Math.sign(distance)
  const motion = reduced.matches ? 0 : 1
  const wave = time * 1.2 + i * 1.54
  const size = h * Math.min(height, width * (mobile ? 1.94 : 0.75))
  const activeHeight = mobile
    ? Math.min(height * 0.447, width * 0.92)
    : Math.min(height * 0.75, width * 0.69)
  focus[i] = mix(focus[i], i === hover && enter < 0.1 ? 1 : 0, dt * 0.6)
  const float = Math.sin(wave) * 0.011 * motion
  let x, y, s, tilt, turn
  if (i === offset || scroll >= 1) {
    const dest = mobile ? 0.5 : 0.68
    const start = mobile ? 0.245 : 0.49
    x = mix(cx, dest + dir * away * (mobile ? 0.76 : dir < 0 ? 0.92 : 0.57), enter)
    y = mix(cy, start + 0.14 * Math.sin(Math.PI * away) * dir, enter)
    s = mix(size, activeHeight * (1 - away * 0.63), enter)
    tilt = mix(angle, (mobile ? 7 : 11) + dir * away * 48, enter) - 23 * Math.sin(enter * Math.PI)
    turn = Math.sin(enter * Math.PI) * 0.94 - dir * away * 1.6
  } else {
    const direction = cx < 0.46 ? -1 : 1
    x = cx + direction * enter * (0.53 + Math.abs(0.5 - cx))
    y = cy + enter * (cy < 0.47 ? -0.67 : 0.72)
    s = size * (1 - enter * 0.76)
    tilt = angle + direction * enter * 62
    turn = direction * enter * 1.25
  }
  if (scroll >= 1 && away === 1) s = 0
  s *= 1 + focus[i] * 0.09
  const depth = s / height
  return {
    x: x * width + (mouseX * 18 + Math.cos(wave * 0.6) * 5) * depth * motion,
    y: y * height + float * height * (0.5 + depth) + mouseY * 22 * depth * motion,
    size: s,
    roll: ((tilt + (Math.cos(wave) * 1.5 + mouseX * 3) * motion) * Math.PI) / 180,
    yaw: (turn + mouseX * 0.19 + Math.sin(wave * 0.8) * 0.06 + focus[i] * 0.22) * motion,
    pitch: (0.085 + mouseY * 0.095 + Math.sin(wave) * 0.028 + Math.sin(enter * Math.PI) * 0.38) * motion,
    haze: Math.max(0, 0.53 - depth) * (1 - focus[i]) * 1.8,
  }
}

function updateDetails(scroll) {
  const showing = scroll >= 0.5
  if (showing !== choices.inert) {
    const needsFocus =
      choices.contains(document.activeElement) || details.contains(document.activeElement)
    choices.inert = showing
    details.inert = !showing
    explore.classList.toggle('up', showing)
    explore.lastElementChild.textContent = showing ? 'All products' : 'Scroll to explore'
    if (needsFocus) explore.focus({ preventScroll: true })
    hover = -1
  }
  const nearest = Math.max(1, Math.round(scroll))
  const index = mod(nearest - 1 + offset)
  if (current !== index) {
    current = index
    const product = products[index]
    $('#index').textContent = 'Flavor 0' + (index + 1) + ' / 0' + count
    details.style.setProperty('--flavor', product.color)
    $('h2').innerText = mobile ? product.name : product.name.replace(' ', '\n')
    $('#copy p').textContent = product.description
    buttons.forEach(({ swatch }, i) => swatch.setAttribute('aria-pressed', i === index))
  }
  const entry = smooth((scroll - 0.42) / 0.42)
  const delta = scroll - nearest
  details.style.opacity = entry
  copy.style.opacity = 1 - smooth((Math.abs(delta) - 0.22) / 0.28)
  copy.style.transform = 'translateY(' + -delta * 50 + 'px)'
}

function requestFrame() {
  if (!raf) raf = requestAnimationFrame(render)
}
function render(now) {
  raf = null
  const elapsed = Math.min(0.085, (now - last) / 1000)
  last = now
  if (!reduced.matches) time += elapsed
  const dt = reduced.matches ? 1 : 1 - Math.exp(-elapsed * 12)
  mouseX = mix(mouseX, targetX, dt)
  mouseY = mix(mouseY, targetY, dt)
  const scroll = clamp(scrollY / (count * step)) * count
  progress = mix(progress, scroll, dt)
  if (Math.abs(progress - scroll) < 0.001) progress = scroll
  if (progress > 0.5) resetOffset = true
  if (progress === 0 && resetOffset) {
    offset = 0
    resetOffset = false
  }
  const start = smooth(progress * 1.72)
  heading.style.transform = 'translateY(' + -80 * start + '%) scale(' + (1 + start * 0.24) + ')'
  heading.style.opacity = 1 - start
  const poses = products.map((_, i) => pose(i, progress, dt))
  renderer?.draw(poses)
  bubbles.draw(time, progress, mouseX, mouseY)
  updateDetails(progress)
  if (progress < 0.5)
    poses.forEach(({ x, y, size, roll }, i) => {
      const style = buttons[i].hit.style
      style.width = size * 0.235 + 'px'
      style.height = size + 'px'
      style.transform =
        'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) rotate(' + roll + 'rad)'
    })
  if (!reduced.matches && !document.hidden && !$('dialog').open) requestFrame()
}

for (let i = 0; i <= count; i++) {
  const marker = document.createElement('div')
  marker.className = 'snap'
  marker.style.top = 'calc((100% - 100dvh) * ' + i / count + ')'
  $('main').append(marker)
}
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return
  targetX = event.clientX / width - 0.5
  targetY = event.clientY / innerHeight - 0.5
})
document.documentElement.addEventListener('pointerleave', () => {
  targetX = targetY = 0
})
window.addEventListener('resize', resize)
// A small mouse-wheel notch can otherwise snap straight back on tall screens.
let wheelTotal = 0,
  wheelEnd,
  wheelLocked = false
window.addEventListener(
  'wheel',
  (event) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      $('dialog').open ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
    )
      return
    event.preventDefault()
    clearTimeout(wheelEnd)
    wheelEnd = setTimeout(() => {
      wheelTotal = 0
      wheelLocked = false
    }, 150)
    if (wheelLocked) return
    wheelTotal += event.deltaY * (event.deltaMode === 0 ? 1 : 32)
    if (Math.abs(wheelTotal) < 28) return
    const dest = Math.round(scrollY / step) + Math.sign(wheelTotal)
    if (dest >= 0 && dest <= count) go(dest)
    wheelLocked = true
  },
  { passive: false },
)
window.addEventListener('scroll', requestFrame, { passive: true })
document.addEventListener('visibilitychange', requestFrame)
$('dialog').addEventListener('close', requestFrame)
reduced.addEventListener('change', requestFrame)
resize()
createRenderer($('#bottles')).then((result) => {
  renderer = result
  resize()
})
