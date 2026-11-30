import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createTwoPerspectives } from './models/TwoPerspectives.js'
import { createGalaxyRibbon } from './models/GalaxyRibbon.js'
import { randomSource } from './models/atelier.js'
import { SCENE_TRANSITION_END, SCENE_TRANSITION_START } from './chapters'
const builders = [createTwoPerspectives, createGalaxyRibbon]

function smoothRange(value, start, end) {
  const t = THREE.MathUtils.clamp((value - start) / (end - start), 0, 1)
  return t * t * (3 - 2 * t)
}

function studioEnvironment(renderer) {
  const room = new RoomEnvironment()
  const generator = new THREE.PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.04)
  room.dispose()
  generator.dispose()
  return target
}

function releaseScene(scene) {
  const geometries = new Set(), materials = new Set()
  scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry)
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
    }
    if (object.isInstancedMesh) object.dispose()
  })
  geometries.forEach(item => item.dispose())
  materials.forEach(item => item.dispose())
}

export default function RealmScene({ progressRef, redrawRef, motion, dispersed, intro, hideOpeningModel, openingModelRestored }) {
  const canvasRef = useRef(null)
  const controls = useRef({ motion, dispersed, intro, hideOpeningModel, openingModelRestored })
  const introStartedAt = useRef(0)
  useEffect(() => {
    controls.current = { motion, dispersed, intro, hideOpeningModel, openingModelRestored }
    if (intro) introStartedAt.current = performance.now()
    redrawRef.current?.()
  }, [motion, dispersed, intro, hideOpeningModel, openingModelRestored, redrawRef])

  useEffect(() => {
    const canvas = canvasRef.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      canvas.hidden = true
      return
    }
    renderer.setClearColor(0x080908, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18
    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x100f0c, 0.044)
    let environment = studioEnvironment(renderer)
    scene.environment = environment.texture
    scene.environmentIntensity = 0.68
    scene.add(new THREE.HemisphereLight(0xf5ead3, 0x312c23, 1.15))
    const key = new THREE.DirectionalLight(0xffe3ba, 3.25)
    key.position.set(-3.8, 4.6, 4.3)
    const rim = new THREE.DirectionalLight(0xfacb83, 3.0)
    rim.position.set(2.9, 3.2, -2.5)
    const fill = new THREE.DirectionalLight(0xc0cdd0, 1.4)
    fill.position.set(4, 0.4, 3)
    scene.add(key, rim, fill)
    const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 60)
    const random = randomSource(48)
    const stars = new Float32Array(420 * 3)
    for (let i = 0; i < stars.length; i += 3) {
      stars[i] = (random() - 0.5) * 23
      stars[i + 1] = random() * 9 - 3.5
      stars[i + 2] = -2 - random() * 9
    }
    const sky = new THREE.BufferGeometry()
    sky.setAttribute('position', new THREE.BufferAttribute(stars, 3))
    scene.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: 0xae9a74, size: 0.014, transparent: true, opacity: 0.48, depthWrite: false })))
    const chapters = new Map()
    const pointer = new THREE.Vector2()
    const easedPointer = new THREE.Vector2()
    const eye = new THREE.Vector3(), target = new THREE.Vector3()
    const openingEye = new THREE.Vector3(), ribbonEye = new THREE.Vector3()
    const openingTarget = new THREE.Vector3(), ribbonTarget = new THREE.Vector3()
    let frame = 0, visible = true, lost = false, retired = false
    let lastTime = 0, elapsed = 0, burst = 0, held = false, dragRotation = 0, dragging = false, lastPointerX = 0
    const request = () => {
      if (!frame && visible && !lost && !retired && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function draw(now) {
      frame = 0
      if (!visible || lost || retired || document.hidden) return
      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0)
      lastTime = now
      const { motion: moving, dispersed: spread } = controls.current
      if (moving) elapsed += dt
      const introProgress = moving && controls.current.intro
        ? Math.min(1, Math.max(0, (now - introStartedAt.current) / 1800))
        : 1
      const introPullback = 0.22 * Math.pow(1 - introProgress, 3)
      const progress = progressRef.current
      const introActive = controls.current.intro
      const afterIntro = controls.current.hideOpeningModel && !introActive
      const transitionProgress = afterIntro ? smoothRange(progress, SCENE_TRANSITION_START, SCENE_TRANSITION_END) : 0
      const openingReturnProgress = afterIntro && controls.current.openingModelRestored
        ? 1 - smoothRange(progress, 0, SCENE_TRANSITION_START)
        : 0
      const wantedScenes = afterIntro && progress > SCENE_TRANSITION_START ? [0, 1] : [0]
      wantedScenes.forEach(index => {
        if (chapters.has(index)) return
        const chapter = builders[index]()
        scene.add(chapter.group)
        chapters.set(index, chapter)
        chapter.ready?.then(request)
      })
      const easing = moving ? 1 - Math.exp(-15 * dt) : 1
      burst = THREE.MathUtils.lerp(burst, held || spread ? 1 : 0, easing)
      easedPointer.lerp(pointer, easing)

      chapters.forEach((chapter, index) => {
        chapter.group.visible = index === 0
          ? introActive || openingReturnProgress > 0.001
          : afterIntro && progress > SCENE_TRANSITION_START
        if (!chapter.group.visible) return
        const local = index === 0
          ? THREE.MathUtils.clamp(progress * 4, 0, 1)
          : THREE.MathUtils.clamp((progress - SCENE_TRANSITION_START) / (1 - SCENE_TRANSITION_START), 0, 1)
        chapter.update(elapsed, local, burst, dragRotation)
      })

      const opening = chapters.get(0)
      const ribbon = chapters.get(1)
      const cameraBlend = transitionProgress
      const from = opening || ribbon
      const to = ribbon || from
      openingTarget.fromArray(from.camera.target)
      ribbonTarget.fromArray(to.camera.target)
      openingEye.fromArray(from.camera.position).sub(openingTarget)
      ribbonEye.fromArray(to.camera.position).sub(ribbonTarget)
      target.lerpVectors(openingTarget, ribbonTarget, cameraBlend)
      eye.lerpVectors(openingEye, ribbonEye, cameraBlend)
      const fit = THREE.MathUtils.lerp(1.18, 1.34, cameraBlend)
      const dolly = afterIntro ? 0.045 * Math.sin(Math.PI * cameraBlend) : 0
      eye.multiplyScalar(Math.max(1, fit / camera.aspect) * (1 + introPullback + dolly + (moving ? (0.5 - progress) * 0.032 : 0)))
      camera.position.copy(target).add(eye)
      if (moving) {
        camera.position.x += easedPointer.x * 0.10
        camera.position.y += easedPointer.y * 0.055
      }
      camera.lookAt(target)
      const canvasReveal = introActive
        ? 1
        : controls.current.openingModelRestored
          ? openingReturnProgress
          : transitionProgress
      canvas.style.opacity = String(canvasReveal)
      renderer.render(scene, camera)
      if (moving) request()
    }
    const resize = () => {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 700 ? 1 : 1.5))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      request()
    }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      lastTime = 0
      request()
    })
    const size = new ResizeObserver(resize)
    size.observe(canvas)
    visibility.observe(canvas)
    const move = event => {
      const bounds = canvas.getBoundingClientRect()
      pointer.set((event.clientX - bounds.left) / bounds.width - 0.5, 0.5 - (event.clientY - bounds.top) / bounds.height)
      if (dragging) {
        dragRotation += (event.clientX - lastPointerX) * 0.006
        lastPointerX = event.clientX
      }
    }
    const press = event => { held = event.button === 0; dragging = true; lastPointerX = event.clientX; canvas.setPointerCapture?.(event.pointerId); request() }
    const release = () => { held = false; dragging = false; request() }
    const leave = () => { pointer.set(0, 0); release() }
    const contextLost = event => { event.preventDefault(); lost = true }
    const contextRestored = () => {
      environment.dispose()
      environment = studioEnvironment(renderer)
      scene.environment = environment.texture
      lost = false
      request()
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerdown', press)
    canvas.addEventListener('pointerleave', leave)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    canvas.addEventListener('webglcontextlost', contextLost)
    canvas.addEventListener('webglcontextrestored', contextRestored)
    document.addEventListener('visibilitychange', request)
    redrawRef.current = request
    resize()
    return () => {
      retired = true
      redrawRef.current = null
      cancelAnimationFrame(frame)
      size.disconnect()
      visibility.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', press)
      canvas.removeEventListener('pointerleave', leave)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      document.removeEventListener('visibilitychange', request)
      chapters.forEach(chapter => chapter.dispose?.())
      releaseScene(scene)
      environment.dispose()
      renderer.dispose()
    }
  }, [progressRef, redrawRef])
  return <canvas className="realm-film__canvas" ref={canvasRef} aria-hidden="true" />
}
