import * as T from 'three'
import { pictures } from './content'
import { gild, mesh, mount, shade } from './paper'
import { paper } from './prints'
import { smooth } from './motion'

function atlas(key: string, color = false) {
  const map = new T.Texture(pictures[key])
  if (color) map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Daylight, relief and drifting clouds use the same equirectangular projection.
// Keep illumination in view space so the map moves underneath a fixed highlight.
function earthMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      day: { value: atlas('earth-day', true) },
      detail: { value: atlas('earth-detail') },
      drift: { value: 0 },
    },
    vertexShader: `
      varying vec2 coords;
      varying vec3 surface, eye;
      void main() {
        coords = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        surface = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D day, detail;
      uniform float drift;
      varying vec2 coords;
      varying vec3 surface, eye;
      void main() {
        vec3 n = normalize(surface);
        vec3 v = normalize(eye);
        vec3 sun = normalize(vec3(-.60, .70, .56));
        vec3 globe = texture2D(day, coords).rgb;
        vec3 terrain = texture2D(detail, coords).rgb;
        float land = smoothstep(.18, .83, terrain.g);
        float clouds = smoothstep(.04, .81, texture2D(detail, coords + vec2(drift, 0.)).b);
        float relief = terrain.r - texture2D(detail, coords + vec2(-.0009, .0015)).r;
        float light = dot(n, sun);
        float daylight = smoothstep(-.48, .92, light);
        vec3 ocean = globe * vec3(.32, .79, .67) + vec3(.001, .035, .061);
        vec3 soil = globe * vec3(1.10, 1.08, .95) + vec3(.036, .052, .015);
        vec3 color = mix(ocean, soil * clamp(1. + 2.6 * relief, .56, 1.53), land);
        color = mix(color, vec3(.96, .974, 1.), .74 * clouds);
        color *= vec3(.10,.16,.25) + vec3(1.30,1.18,1.02) * daylight;
        color *= 1. - .28 * pow(1. - max(dot(n, v), 0.), 1.15);
        float reflection = max(dot(reflect(-sun, n), v), 0.);
        color += vec3(.55,.54,.43) * pow(reflection, 28.) * (1.-land) * (1.-clouds);
        float edge = 1. - max(dot(n, v), 0.);
        color += vec3(.018,.24,.44) * pow(edge, 3.) * (.42 + daylight);
        color += mix(vec3(.23,.52,.72), vec3(1.,.81,.44), daylight) * pow(edge, 8.);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  })
}

const brass = new T.MeshPhongMaterial({ color: '#c98b44', specular: '#ffe6af', shininess: 32 })
const bright = new T.MeshPhongMaterial({ color: '#ffda90', specular: '#fff8de', shininess: 24 })
const walnut = new T.MeshPhongMaterial({ color: '#503021', specular: '#ca8e51', shininess: 42 })

function pedestal(base: T.Group) {
  const turn = (profile: number[][], finish: T.Material) => {
    const path = profile.map(([radius, y]) => new T.Vector2(radius, y))
    mesh(base, new T.LatheGeometry(path, 72), finish).castShadow = true
  }
  turn(
    [
      [0, 0],
      [1.02, 0],
      [1.06, 0.035],
      [1.05, 0.096],
      [1, 0.122],
      [0.97, 0.156],
      [0.94, 0.203],
      [0.8, 0.23],
      [0.58, 0.25],
      [0.37, 0.29],
      [0.25, 0.327],
      [0, 0.327],
    ],
    walnut,
  )
  turn(
    [
      [0.25, 0.32],
      [0.27, 0.35],
      [0.23, 0.388],
      [0.165, 0.425],
      [0.137, 0.52],
      [0.2, 0.57],
      [0, 0.59],
    ],
    brass,
  )
  for (const [r, y, width] of [
    [1.05, 0.094, 0.021],
    [0.936, 0.198, 0.014],
    [0.256, 0.346, 0.017],
    [0.171, 0.446, 0.012],
  ]) {
    mesh(base, new T.TorusGeometry(r, width, 10, 80), bright, 0, y).rotation.x = Math.PI / 2
  }
  shade(base, 0, 0.005, 0.01, 3.45, 2.65, 0.82).rotation.x = -Math.PI / 2
}

function meridian(axis: T.Group) {
  const ring = mount(axis)
  ring.rotation.y = 0.3
  const scale = paper(512, 512, (c) => {
    c.translate(256, 256)
    const gold = c.createLinearGradient(-256, 0, 256, 0)
    ;['#aa6933', '#ffe4a2', '#b17239', '#fff0ae', '#cb8640'].forEach((color, i) =>
      gold.addColorStop(i / 4, color),
    )
    c.fillStyle = gold
    c.fillRect(-256, -256, 512, 512)
    c.fillStyle = '#412413'
    for (let step = 0; step < 180; step++) {
      c.fillRect(-0.84, 233, 1.68, step % 5 === 0 ? 18 : 10)
      c.rotate(Math.PI / 90)
    }
  })
  mesh(ring, new T.RingGeometry(1.918, 2.056, 160), scale, 0, 0, 0.006)
  for (const radius of [1.92, 2.055]) {
    mesh(ring, new T.TorusGeometry(radius, 0.019, 8, 160), brass)
  }
  for (const side of [1, -1]) {
    gild(axis, [0, 1.81 * side, 0], [0, 2.13 * side, 0], 0.054, brass)
    mesh(axis, new T.SphereGeometry(0.082, 24, 12), bright, 0, side * 2.1)
  }
}

export function createGlobe(parent: T.Group) {
  const body = mount(parent, 0, 0.015)
  pedestal(body)
  const axis = mount(body, 0, 2.57)
  axis.rotation.z = -0.31
  meridian(axis)
  const material = earthMaterial()
  const globe = mesh(axis, new T.SphereGeometry(1.824, 96, 64), material)
  globe.castShadow = true
  // The initial view looks across the Mediterranean and Africa.
  globe.rotation.y = -Math.PI / 2 - 0.29
  return {
    fold(rise: number) {
      // Collapse the volume into the leaf before the hinge lowers to the page.
      body.scale.z = 0.008 + 0.992 * smooth(0.53, 0.91, rise)
    },
    spin(elapsed: number) {
      globe.rotation.y -= elapsed * 0.000113
      material.uniforms.drift.value += elapsed * 0.0000027
    },
  }
}
