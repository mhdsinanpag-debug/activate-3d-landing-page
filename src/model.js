import {
  CanvasTexture,
  LatheGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three'
import { products } from './products'

// Radius of each horizontal ring, measured in the original packshot.
const profile = [
  [15, 0],
  [18, 126],
  [28, 175],
  [40, 204],
  [50, 216],
  [63, 217],
  [88, 211],
  [108, 209],
  [230, 208],
  [241, 204],
  [250, 205],
  [300, 204],
  [311, 199],
  [317, 170],
  [327, 170],
  [332, 196],
  [351, 197],
  [357, 175],
  [388, 175],
  [399, 183],
  [420, 207],
  [449, 238],
  [478, 260],
  [510, 276],
  [550, 287],
  [584, 291],
  [619, 292],
  [2027, 292],
  [2048, 293],
  [2080, 290],
  [2113, 280],
  [2133, 264],
  [2146, 232],
  [2152, 160],
  [2154, 0],
].reverse()
const height = 2139
const center = 1084.5
const widthScale = 0.895

function bottleGeometry() {
  const points = profile.map(([y, r]) => new Vector2((r * widthScale) / height, (center - y) / height))
  const geometry = new LatheGeometry(points, 48)
  const uv = geometry.attributes.uv
  // Project the label over the front half and continue the unprinted edges around the back.
  for (let i = 0; i < uv.count; i++) {
    const [y, r] = profile[i % profile.length]
    const angle = uv.getX(i) * 2 * Math.PI
    const x = Math.sin(angle) * (Math.cos(angle) < 0 ? 0.06 : 1)
    const side = Math.cos(angle) < 0 ? Math.sign(x) * 0.94 : 0
    uv.setXY(i, (359 + (x + side) * r * 0.99) / 724, 1 - y / 2172)
  }
  return geometry
}

async function labels() {
  const photo = new Image()
  photo.src = '/activate.webp'
  await photo.decode()
  await document.fonts.load('600 34px Inter')
  return products.map(({ tint, name }, index) => {
    const surface = document.createElement('canvas')
    surface.width = 543
    surface.height = 1629
    const c = surface.getContext('2d', { willReadFrequently: true })
    c.scale(0.75, 0.75)
    c.drawImage(photo, 0, 0)
    if (index) {
      // Extend the unprinted strip of the wrap behind the new flavor name.
      c.drawImage(photo, 169, 1932, 383, 26, 169, 1884, 383, 53)
      c.font = '500 32px Inter, sans-serif'
      c.fillStyle = '#fff'
      c.textAlign = 'center'
      c.letterSpacing = '2px'
      c.fillText(name.toUpperCase(), 360, 1917, 435)
    }
    const pixels = c.getImageData(0, 0, surface.width, surface.height)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const amount = Math.max(0, data[i] - (data[i + 1] + data[i + 2]) * 0.5)
      data[i] += amount * (tint[0] - 1)
      data[i + 1] += amount * tint[1]
      data[i + 2] += amount * tint[2]
    }
    c.putImageData(pixels, 0, 0)
    return surface
  })
}

function material(label) {
  const map = new CanvasTexture(label)
  map.anisotropy = 2
  return new ShaderMaterial({
    uniforms: { map: { value: map }, haze: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      varying vec3 norm;
      varying vec3 eye;
      void main(){
        st=uv;
        norm=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(position,1.);
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float haze;
      varying vec2 st;
      varying vec3 norm;
      varying vec3 eye;
      void main(){
        vec3 n=normalize(norm);
        vec3 view=normalize(eye);
        vec3 reflection=reflect(-view,n);
        float edge=pow(1.-max(0.,dot(n,view)),3.);
        float light=pow(max(0.,dot(reflection, normalize(vec3(-.91,.23,.35)))),10.);
        vec3 rgb=texture2D(map,st,haze*2.).rgb;
        rgb+=vec3(.8,.94,1.)*(edge*.28+light*.17);
        rgb=mix(rgb,vec3(.82,.91,.97),haze*.35);
        gl_FragColor=vec4(rgb,1.);
      }`,
  })
}

export async function createRenderer(canvas) {
  const surfaces = await labels()
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return flatRenderer(canvas, surfaces)
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.1, 200)
  const geometry = bottleGeometry()
  const objects = surfaces.map((surface) => {
    const bottle = new Mesh(geometry, material(surface))
    scene.add(bottle)
    return bottle
  })
  let width, height, focal
  return {
    resize(w, h, ratio) {
      width = w
      height = h
      focal = h / (2 * Math.tan((camera.fov * Math.PI) / 360))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
    },
    draw(poses) {
      objects.forEach((bottle, i) => {
        const { x, y, size, roll, pitch, yaw, haze } = poses[i]
        bottle.visible = size > 2 && x > -size && x < width + size && y > -size && y < height + size
        if (!bottle.visible) return
        bottle.position.set((x - width / 2) / size, (height / 2 - y) / size, -focal / size)
        bottle.lookAt(camera.position)
        bottle.rotateZ(-roll)
        bottle.rotateX(pitch)
        bottle.rotateY(yaw)
        bottle.material.uniforms.haze.value = haze
      })
      renderer.render(scene, camera)
    },
  }
}

// Browsers that disable WebGL can still navigate the entire collection.
function flatRenderer(canvas, surfaces) {
  const c = canvas.getContext('2d')
  return {
    resize(w, h, ratio) {
      canvas.width = w * ratio
      canvas.height = h * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
    },
    draw(poses) {
      c.clearRect(0, 0, canvas.width, canvas.height)
      poses
        .map((pose, i) => ({ ...pose, i }))
        .sort((a, b) => a.size - b.size)
        .forEach(({ x, y, size, roll, pitch, haze, i }) => {
          c.save()
          c.globalAlpha = 1 - haze * 0.35
          c.translate(x, y)
          c.rotate(roll)
          c.scale(widthScale, Math.cos(pitch))
          c.drawImage(surfaces[i], -size / 6, -size / 2, size / 3, size)
          c.restore()
        })
    },
  }
}
