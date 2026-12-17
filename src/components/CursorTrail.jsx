/** Cursor smear. The pointer pushes a velocity field that drags the picture and tints only the thin edge of that drag. */

import { useEffect, useRef } from 'react'

const FINE_POINTER = '(hover: hover) and (pointer: fine)'
const PAGE = '#161b16'

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

// Velocity is stored around 0.5 so it fits in an unsigned texture.
const PAINT = `
precision mediump float;
uniform sampler2D u_prev;
uniform sampler2D u_low;
uniform vec2 u_texel;
uniform vec4 u_from;
uniform vec4 u_to;
uniform vec2 u_vel;
uniform vec3 u_dissipate;
uniform float u_push;
uniform float u_curlScale;
uniform float u_curlStrength;
varying vec2 v_uv;

vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}

vec2 hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

vec3 curlNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = hash(i);
  vec2 gb = hash(i + vec2(1.0, 0.0));
  vec2 gc = hash(i + vec2(0.0, 1.0));
  vec2 gd = hash(i + vec2(1.0, 1.0));
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  return vec3(
    va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * (va - vb - vc + vd),
    ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd)
      + du * (u.yx * (va - vb - vc + vd) + vec2(vb, vc) - va)
  );
}

void main() {
  vec2 along = segment(gl_FragCoord.xy, u_from.xy, u_to.xy);
  vec2 radiusWeight = mix(u_from.zw, u_to.zw, along.y);
  float mask = 1.0 - smoothstep(-0.01, max(radiusWeight.x, 0.0), along.x);
  vec4 low = texture2D(u_low, v_uv);
  vec2 push = (0.5 - low.xy) * u_push;
  vec3 noise = curlNoise(gl_FragCoord.xy * u_curlScale * (1.0 - low.xy));
  vec2 swirl = curlNoise(
    gl_FragCoord.xy * u_curlScale * (2.0 - low.xy * (0.5 + noise.x) + noise.yz * 0.1)
  ).yz;
  push += swirl * (low.z + low.w) * u_curlStrength;
  vec4 data = texture2D(u_prev, v_uv + push * u_texel);
  data.xy -= 0.5;
  vec4 delta = (u_dissipate.xxyz - 1.0) * data;
  delta += vec4(u_vel * mask, radiusWeight.yy * mask);
  delta.zw = sign(delta.zw) * max(vec2(0.004), abs(delta.zw));
  data += delta;
  data.xy += 0.5;
  gl_FragColor = clamp(data, 0.0, 1.0);
}
`

const BLUR = `
precision mediump float;
uniform sampler2D u_tex;
uniform vec2 u_texel;
varying vec2 v_uv;

void main() {
  vec4 color = texture2D(u_tex, v_uv) * 0.16;
  color += texture2D(u_tex, v_uv + vec2(u_texel.x, 0.0) * 4.0) * 0.12;
  color += texture2D(u_tex, v_uv - vec2(u_texel.x, 0.0) * 4.0) * 0.12;
  color += texture2D(u_tex, v_uv + vec2(0.0, u_texel.y) * 4.0) * 0.12;
  color += texture2D(u_tex, v_uv - vec2(0.0, u_texel.y) * 4.0) * 0.12;
  color += texture2D(u_tex, v_uv + vec2(u_texel.x, u_texel.y) * 8.0) * 0.09;
  color += texture2D(u_tex, v_uv - vec2(u_texel.x, u_texel.y) * 8.0) * 0.09;
  color += texture2D(u_tex, v_uv + vec2(u_texel.x, -u_texel.y) * 8.0) * 0.09;
  color += texture2D(u_tex, v_uv + vec2(-u_texel.x, u_texel.y) * 8.0) * 0.09;
  gl_FragColor = color;
}
`

// Nine samples along the velocity smear the picture. The sine tint is strongest where the trail is thinning out.
const DISPLAY = `
precision mediump float;
uniform sampler2D u_scene;
uniform sampler2D u_paint;
uniform vec2 u_texel;
varying vec2 v_uv;

float grain(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec4 data = texture2D(u_paint, v_uv);
  float weight = (data.z + data.w) * 0.5;
  vec2 vel = (0.5 - data.xy - 0.001) * 2.0 * weight;
  vec2 stepUv = vel * 3.75 * u_texel;
  vec2 jitter = vec2(grain(gl_FragCoord.xy), grain(gl_FragCoord.xy + 19.2)) - 0.5;
  vec2 uv = v_uv + jitter * stepUv;
  vec3 smeared = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    smeared += texture2D(u_scene, uv).rgb;
    uv += stepUv;
  }
  smeared /= 9.0;
  vec3 original = texture2D(u_scene, v_uv).rgb;
  float fringe = 1.0 - smoothstep(-0.9, 0.4, weight);
  float speed = max(abs(vel.x), abs(vel.y));
  vec3 tint = sin(vec3(vel.x + vel.y) * 40.0 + vec3(0.0, 2.0, 4.0) * 0.5) * fringe * 1.25 * speed * 10.0;
  vec3 color = clamp(smeared + tint, 0.0, 1.0);
  float moved = smoothstep(0.02, 0.08, length(smeared - original));
  float colored = smoothstep(0.04, 0.2, length(tint));
  float alpha = max(moved, colored);
  gl_FragColor = vec4(color * alpha, alpha);
}
`

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} type
 * @param {string} source
 */
function compile(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {string} fragment
 */
function program(gl, fragment) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERT)
  const frag = compile(gl, gl.FRAGMENT_SHADER, fragment)
  if (!vertex || !frag) return null
  const shader = gl.createProgram()
  if (!shader) return null
  gl.attachShader(shader, vertex)
  gl.attachShader(shader, frag)
  gl.bindAttribLocation(shader, 0, 'a_pos')
  gl.linkProgram(shader)
  gl.deleteShader(vertex)
  gl.deleteShader(frag)
  if (!gl.getProgramParameter(shader, gl.LINK_STATUS)) {
    gl.deleteProgram(shader)
    return null
  }
  return shader
}

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} width
 * @param {number} height
 */
function surface(gl, width, height) {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  const buffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  return { texture, buffer, width, height }
}

/**
 * Source rectangle that fills the element the way object-cover does.
 * @param {number} sourceWidth
 * @param {number} sourceHeight
 * @param {number} width
 * @param {number} height
 */
function coverCrop(sourceWidth, sourceHeight, width, height) {
  const sourceAspect = sourceWidth / sourceHeight
  const frameAspect = width / Math.max(height, 1)
  if (sourceAspect > frameAspect) {
    const cropWidth = sourceHeight * frameAspect
    return { sx: (sourceWidth - cropWidth) / 2, sy: 0, sw: cropWidth, sh: sourceHeight }
  }
  const cropHeight = sourceWidth / frameAspect
  return { sx: 0, sy: (sourceHeight - cropHeight) / 2, sw: sourceWidth, sh: cropHeight }
}

/**
 * @param {Element} node
 */
function layerOpacity(node) {
  let opacity = 1
  let current = node instanceof HTMLElement ? node : null
  while (current && current !== document.body) {
    const style = getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden') return 0
    opacity *= Number(style.opacity)
    current = current.parentElement
  }
  return opacity
}

/**
 * @param {Element} node
 */
function layerDepth(node) {
  let current = node.parentElement
  while (current && current !== document.body) {
    const depth = Number(getComputedStyle(current).zIndex)
    if (Number.isFinite(depth)) return depth
    current = current.parentElement
  }
  return 0
}

/**
 * Paints the current frames into a flat picture the smear can sample.
 * Videos are same-origin, so the canvas stays readable.
 * @param {CanvasRenderingContext2D} context
 * @param {number} width
 * @param {number} height
 */
function paintScene(context, width, height) {
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.fillStyle = PAGE
  context.fillRect(0, 0, width, height)

  /** @type {{ node: CanvasImageSource, rect: DOMRect, opacity: number, z: number, sourceWidth: number, sourceHeight: number }[]} */
  const layers = []
  document.querySelectorAll('video, img').forEach((node) => {
    if (!(node instanceof HTMLElement)) return
    const rect = node.getBoundingClientRect()
    if (rect.width < 120 || rect.height < 80) return
    if (rect.bottom < 0 || rect.right < 0 || rect.top > height || rect.left > width) return
    const opacity = layerOpacity(node)
    if (opacity < 0.03) return
    const sourceWidth = node instanceof HTMLVideoElement ? node.videoWidth : node instanceof HTMLImageElement ? node.naturalWidth : 0
    const sourceHeight = node instanceof HTMLVideoElement ? node.videoHeight : node instanceof HTMLImageElement ? node.naturalHeight : 0
    if (!sourceWidth || !sourceHeight) return
    layers.push({ node, rect, opacity, z: layerDepth(node), sourceWidth, sourceHeight })
  })

  layers.sort((a, b) => a.z - b.z)
  layers.forEach((layer) => {
    const crop = coverCrop(layer.sourceWidth, layer.sourceHeight, layer.rect.width, layer.rect.height)
    context.globalAlpha = layer.opacity
    context.drawImage(
      layer.node,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      layer.rect.left,
      layer.rect.top,
      layer.rect.width,
      layer.rect.height,
    )
  })
  context.globalAlpha = 1
}

/**
 * Fluid cursor. Drags the page along the pointer and leaves a chromatic edge where the drag thins out.
 */
export function CursorTrail() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const finePointer = window.matchMedia(FINE_POINTER)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!canvas || !finePointer.matches || reduceMotion.matches) return undefined

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    })
    if (!gl) return undefined

    const paintProgram = program(gl, PAINT)
    const blurProgram = program(gl, BLUR)
    const displayProgram = program(gl, DISPLAY)
    if (!paintProgram || !blurProgram || !displayProgram) return undefined

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)

    const sceneCanvas = document.createElement('canvas')
    const sceneContext = sceneCanvas.getContext('2d', { alpha: false })
    if (!sceneContext) return undefined

    /** @type {{ texture: WebGLTexture | null, buffer: WebGLFramebuffer | null, width: number, height: number }[]} */
    let paints = []
    /** @type {{ texture: WebGLTexture | null, buffer: WebGLFramebuffer | null, width: number, height: number } | null} */
    let low = null
    /** @type {WebGLTexture | null} */
    let sceneTexture = null
    let width = 0
    let height = 0
    let paintWidth = 2
    let paintHeight = 2
    let frame = 0
    let lastTime = performance.now()
    let velX = 0
    let velY = 0
    /** @type {{ x: number, y: number } | null} */
    let pointer = null
    /** @type {{ x: number, y: number } | null} */
    let previous = null

    const dropSurface = (item) => {
      if (!item) return
      gl.deleteFramebuffer(item.buffer)
      gl.deleteTexture(item.texture)
    }

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width
      canvas.height = height
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      sceneCanvas.width = width
      sceneCanvas.height = height
      paintWidth = Math.max(2, width >> 2)
      paintHeight = Math.max(2, height >> 2)
      const lowWidth = Math.max(2, width >> 3)
      const lowHeight = Math.max(2, height >> 3)
      paints.forEach(dropSurface)
      dropSurface(low)
      gl.deleteTexture(sceneTexture)
      paints = [surface(gl, paintWidth, paintHeight), surface(gl, paintWidth, paintHeight)]
      low = surface(gl, lowWidth, lowHeight)
      sceneTexture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      ;[...paints, low].forEach((item) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, item.buffer)
        gl.viewport(0, 0, item.width, item.height)
        gl.clearColor(0.5, 0.5, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      })
      velX = 0
      velY = 0
      previous = pointer
    }

    const onMove = (event) => {
      pointer = { x: event.clientX, y: event.clientY }
    }

    const draw = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now
      const from = previous
      const to = pointer
      if (from && to) {
        const dx = ((to.x - from.x) / width) * paintWidth
        const dy = (-(to.y - from.y) / height) * paintHeight
        velX = velX * 0.8 + dx * dt * 0.8
        velY = velY * 0.8 + dy * dt * 0.8
      }

      const distance = from && to ? Math.hypot(to.x - from.x, to.y - from.y) : 0
      const maxRadius = Math.max(40, width / 20)
      const radius = distance > 0.5 ? Math.min(1, distance / 100) * maxRadius : 0
      const radiusTex = (radius / height) * paintHeight
      const locate = (point) => [
        (point.x / width) * paintWidth,
        (1 - point.y / height) * paintHeight,
        radiusTex,
        1,
      ]
      const origin = to ? locate(from || to) : [0, 0, 0, 1]
      const dest = to ? locate(to) : [0, 0, 0, 1]
      if (to) previous = to

      const read = paints[0]
      const write = paints[1]
      gl.useProgram(paintProgram)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, read.texture)
      gl.uniform1i(gl.getUniformLocation(paintProgram, 'u_prev'), 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, low.texture)
      gl.uniform1i(gl.getUniformLocation(paintProgram, 'u_low'), 1)
      gl.uniform2f(gl.getUniformLocation(paintProgram, 'u_texel'), 1 / paintWidth, 1 / paintHeight)
      gl.uniform4f(gl.getUniformLocation(paintProgram, 'u_from'), origin[0], origin[1], origin[2], origin[3])
      gl.uniform4f(gl.getUniformLocation(paintProgram, 'u_to'), dest[0], dest[1], dest[2], dest[3])
      gl.uniform2f(gl.getUniformLocation(paintProgram, 'u_vel'), velX, velY)
      gl.uniform3f(gl.getUniformLocation(paintProgram, 'u_dissipate'), 0.975, 0.95, 0.8)
      gl.uniform1f(gl.getUniformLocation(paintProgram, 'u_push'), 25)
      gl.uniform1f(gl.getUniformLocation(paintProgram, 'u_curlScale'), 0.02)
      gl.uniform1f(gl.getUniformLocation(paintProgram, 'u_curlStrength'), 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, write.buffer)
      gl.viewport(0, 0, paintWidth, paintHeight)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      paints = [write, read]

      gl.useProgram(blurProgram)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, write.texture)
      gl.uniform1i(gl.getUniformLocation(blurProgram, 'u_tex'), 0)
      gl.uniform2f(gl.getUniformLocation(blurProgram, 'u_texel'), 1 / paintWidth, 1 / paintHeight)
      gl.bindFramebuffer(gl.FRAMEBUFFER, low.buffer)
      gl.viewport(0, 0, low.width, low.height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      paintScene(sceneContext, width, height)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas)

      gl.useProgram(displayProgram)
      gl.uniform1i(gl.getUniformLocation(displayProgram, 'u_scene'), 2)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, write.texture)
      gl.uniform1i(gl.getUniformLocation(displayProgram, 'u_paint'), 0)
      gl.uniform2f(gl.getUniformLocation(displayProgram, 'u_texel'), 1 / paintWidth, 1 / paintHeight)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      frame = window.requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('pointermove', onMove)
    window.addEventListener('resize', resize)
    frame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', resize)
      paints.forEach(dropSurface)
      dropSurface(low)
      gl.deleteTexture(sceneTexture)
      gl.deleteProgram(paintProgram)
      gl.deleteProgram(blurProgram)
      gl.deleteProgram(displayProgram)
      gl.deleteBuffer(buffer)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  )
}
