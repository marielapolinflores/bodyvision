import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'

export type AnatomyLayerId = 'skin' | 'muscles' | 'organs' | 'arteries' | 'veins' | 'nerves' | 'skeleton'
export type RenderMode = 'realista' | 'holograma' | 'rayos-x' | 'termico'
export type WireframeMode = 'apagada' | 'superpuesta' | 'solo-malla'
export type CameraPreset = 'frontal' | 'posterior' | 'lateral-izq' | 'lateral-der' | 'perspectiva'

export interface Anatomy3DProps {
  visibleLayers?: AnatomyLayerId[]
  renderMode?: RenderMode
  wireframeMode?: WireframeMode
  showLandmarks?: boolean
  showScanner?: boolean
  autoRotate?: boolean
  livePulse?: boolean
  cameraPreset?: CameraPreset
  cameraZoomTrigger?: number
  cameraResetTrigger?: number
  sex?: 'M' | 'F'
  heightCm?: number
  weightKg?: number
  // Dual comparison mode (for Simulador)
  dualMode?: boolean
  simWeightKg?: number
  simFatDeltaPct?: number
  simMuscleDeltaPct?: number
  // Callbacks & UI
  onHoverPart?: (partName: string | null) => void
  onLoadProgress?: (pct: number, currentLayer: string) => void
  className?: string
  style?: React.CSSProperties
  compact?: boolean
}

const LAYER_FILES: Record<AnatomyLayerId, string> = {
  skeleton: '/models/skeleton.glb',
  organs: '/models/organs.glb',
  arteries: '/models/arteries.glb',
  veins: '/models/veins.glb',
  nerves: '/models/nerves.glb',
  muscles: '/models/muscles.glb',
  skin: '/models/skin.glb',
}

const LAYER_COLORS: Record<AnatomyLayerId, string> = {
  skin: '#d9a484',
  muscles: '#a83c3c',
  organs: '#c45b63',
  arteries: '#ef4444',
  veins: '#38bdf8',
  nerves: '#facc15',
  skeleton: '#e2e8f0',
}

const HOLO_COLORS: Record<AnatomyLayerId, string> = {
  skin: '#22d3ee',
  muscles: '#38bdf8',
  organs: '#f472b6',
  arteries: '#fb7185',
  veins: '#60a5fa',
  nerves: '#fde047',
  skeleton: '#a5f3fc',
}

const LAYER_LABELS: Record<AnatomyLayerId, string> = {
  skin: 'Piel',
  muscles: 'Músculos',
  organs: 'Órganos',
  arteries: 'Arterias',
  veins: 'Venas',
  nerves: 'Nervios',
  skeleton: 'Huesos',
}

// Module-level cache of parsed GLTF scenes so switching views is instant
const glbCache = new Map<AnatomyLayerId, THREE.Group>()
const glbPromises = new Map<AnatomyLayerId, Promise<THREE.Group>>()

function getLoader(): GLTFLoader {
  const loader = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath('/draco/')
  loader.setDRACOLoader(draco)
  return loader
}

function loadLayerModel(layer: AnatomyLayerId): Promise<THREE.Group> {
  const cached = glbCache.get(layer)
  if (cached) return Promise.resolve(cached.clone(true))

  const existing = glbPromises.get(layer)
  if (existing) return existing.then(g => g.clone(true))

  const loader = getLoader()
  const p = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      LAYER_FILES[layer],
      (gltf) => {
        const root = gltf.scene
        root.userData.layer = layer
        glbCache.set(layer, root)
        resolve(root.clone(true))
      },
      undefined,
      (err) => reject(err)
    )
  })
  glbPromises.set(layer, p)
  return p
}

function createHologramShaderMaterial(hexColor: string, opacity = 0.72, wireframe = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = viewMatrix * wp;
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.0);
        float scanline = 0.78 + 0.22 * sin(vWorldPos.y * 120.0 - uTime * 3.0);
        vec3 col = mix(uColor * 0.28, uColor * 1.65 + vec3(0.15), fresnel) * scanline;
        float alpha = clamp((0.18 + fresnel * 0.85) * uOpacity, 0.06, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    wireframe,
  })
}

function createThermalMaterial(meshYNormalized: number, wireframe = false): THREE.MeshStandardMaterial {
  // Thermal gradient: cool blue/cyan at extremities, warm yellow/red at core
  const hue = THREE.MathUtils.lerp(0.58, 0.03, Math.sin(meshYNormalized * Math.PI))
  const col = new THREE.Color().setHSL(hue, 0.92, 0.52)
  return new THREE.MeshStandardMaterial({
    color: col,
    emissive: col.clone().multiplyScalar(0.35),
    roughness: 0.4,
    metalness: 0.1,
    wireframe,
    side: THREE.DoubleSide,
  })
}

function createRealisticMaterial(layer: AnatomyLayerId, meshName: string, matName: string, wireframe = false): THREE.MeshPhysicalMaterial {
  let color = LAYER_COLORS[layer]
  const n = (meshName + ' ' + matName).toLowerCase()

  if (layer === 'skin') {
    if (n.includes('garment') || n.includes('short') || n.includes('brief') || n.includes('underwear')) {
      color = '#243b61'
    } else if (n.includes('hair') || n.includes('black') || n.includes('eyebrow') || n.includes('eyelash')) {
      color = '#2a1d17'
    } else if (n.includes('eye') || n.includes('cornea')) {
      color = '#e6e8ec'
    } else if (n.includes('iris')) {
      color = '#4a3525'
    } else if (n.includes('nail')) {
      color = '#e8bfb2'
    }
  } else if (layer === 'muscles') {
    if (n.includes('tendon') || n.includes('aponeuro')) color = '#e6dcc8'
  } else if (layer === 'skeleton') {
    if (n.includes('cartilage')) color = '#bcdde3'
    else if (n.includes('teeth') || n.includes('tooth')) color = '#f6f1e3'
  } else if (layer === 'organs') {
    if (n.includes('lung')) color = '#e39a9a'
    else if (n.includes('heart') || n.includes('ventric') || n.includes('atrium')) color = '#a8303a'
    else if (n.includes('liver')) color = '#7b2d24'
    else if (n.includes('brain') || n.includes('lobe') || n.includes('cerebell')) color = '#e2b6ae'
    else if (n.includes('intestin') || n.includes('colon') || n.includes('stomach')) color = '#e09a86'
  }

  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: layer === 'arteries' || layer === 'veins' || layer === 'organs' ? 0.32 : 0.52,
    metalness: 0.04,
    clearcoat: layer === 'organs' || layer === 'arteries' || layer === 'veins' ? 0.65 : 0.08,
    side: THREE.DoubleSide,
    wireframe,
  })
}

function buildHolographicPlatform(dual = false): THREE.Group {
  const group = new THREE.Group()
  const grid = new THREE.GridHelper(dual ? 3.2 : 2.4, 24, 0x0ea5e9, 0x0c243d)
  grid.position.y = 0.001
  const mats = Array.isArray(grid.material) ? grid.material : [grid.material]
  mats.forEach(m => {
    m.transparent = true
    m.opacity = 0.42
  })
  group.add(grid)

  const ringPositions = dual ? [-0.42, 0.42] : [0]
  ringPositions.forEach((rx) => {
    const radii = [0.32, 0.42, 0.54]
    radii.forEach((r, idx) => {
      const geo = new THREE.RingGeometry(r - 0.006, r, 64)
      geo.rotateX(-Math.PI / 2)
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 1 ? 0x38bdf8 : 0x22d3ee,
        transparent: true,
        opacity: idx === 0 ? 0.75 : idx === 1 ? 0.55 : 0.3,
        side: THREE.DoubleSide,
      })
      const ring = new THREE.Mesh(geo, mat)
      ring.position.set(rx, 0.004 + idx * 0.001, 0)
      group.add(ring)
    })

    // Subtle radial glow disc
    const discGeo = new THREE.CircleGeometry(0.42, 48)
    discGeo.rotateX(-Math.PI / 2)
    const discMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
    })
    const disc = new THREE.Mesh(discGeo, discMat)
    disc.position.set(rx, 0.002, 0)
    group.add(disc)
  })

  return group
}

function buildLandmarksOverlay(): THREE.Group {
  const group = new THREE.Group()
  // Key anatomical 3D landmark points in ~1.72m body space
  const pts: Array<[number, number, number]> = [
    [0, 1.62, 0.06],   // nose
    [-0.17, 1.40, 0],  // L shoulder
    [0.17, 1.40, 0],   // R shoulder
    [-0.23, 1.15, 0.02], // L elbow
    [0.23, 1.15, 0.02],  // R elbow
    [-0.27, 0.90, 0.04], // L wrist
    [0.27, 0.90, 0.04],  // R wrist
    [-0.10, 0.92, 0],  // L hip
    [0.10, 0.92, 0],   // R hip
    [-0.10, 0.50, 0.02], // L knee
    [0.10, 0.50, 0.02],  // R knee
    [-0.10, 0.08, 0],  // L ankle
    [0.10, 0.08, 0],   // R ankle
  ]

  const sphereGeo = new THREE.SphereGeometry(0.014, 12, 12)
  const sphereMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa })

  pts.forEach((p, idx) => {
    const m = new THREE.Mesh(sphereGeo, idx % 2 === 0 ? sphereMat : glowMat)
    m.position.set(p[0], p[1], p[2])
    group.add(m)
  })

  const pairs: Array<[number, number]> = [
    [1, 2], [1, 3], [3, 5], [2, 4], [4, 6],
    [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]
  ]
  const linePositions: number[] = []
  pairs.forEach(([a, b]) => {
    linePositions.push(...pts[a], ...pts[b])
  })
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
  const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75 })
  group.add(new THREE.LineSegments(lineGeo, lineMat))

  return group
}

function computeMorphScale(sex: 'M' | 'F', heightCm: number, weightKg: number, fatDeltaPct = 0, muscleDeltaPct = 0): THREE.Vector3 {
  const hScale = THREE.MathUtils.clamp(heightCm / 175, 0.85, 1.18)
  const bmi = weightKg / Math.pow(heightCm / 100, 2)
  const bmiFactor = THREE.MathUtils.clamp(1 + (bmi - 23.5) * 0.016, 0.82, 1.32)
  const fatFactor = 1 + fatDeltaPct * 0.008
  const muscleFactor = 1 + muscleDeltaPct * 0.006
  // For female: slightly narrower overall (shoulders) but uniform – no per-axis distortion
  // The slight 0.95 on X keeps the torso proportional without enlarging extremities
  const sexFactorX = sex === 'F' ? 0.96 : 1.0
  const sexFactorZ = sex === 'F' ? 0.97 : 1.0
  const widthX = bmiFactor * fatFactor * muscleFactor * sexFactorX
  const widthZ = bmiFactor * fatFactor * muscleFactor * sexFactorZ
  return new THREE.Vector3(widthX, hScale, widthZ)
}

/**
 * Resets any previously applied vertex morphing back to original positions.
 * We no longer do per-vertex sex morphing (it caused hand/finger distortion).
 * Sex proportions are handled purely at THREE.Group scale level in computeMorphScale.
 */
function resetVertexMorphology(group: THREE.Group) {
  if (!group.userData.morphedSex) return
  group.userData.morphedSex = undefined
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return
    const orig = obj.userData.origPositions as Float32Array | undefined
    if (!orig) return
    const pos = obj.geometry.attributes?.position
    if (!pos) return
    ;(pos.array as Float32Array).set(orig)
    pos.needsUpdate = true
    obj.geometry.computeVertexNormals()
  })
}

export const Anatomy3DCanvas: React.FC<Anatomy3DProps> = ({
  visibleLayers = ['skin', 'skeleton'],
  renderMode = 'realista',
  wireframeMode = 'apagada',
  showLandmarks = false,
  showScanner = false,
  autoRotate = false,
  livePulse = true,
  cameraPreset = 'frontal',
  cameraZoomTrigger = 0,
  cameraResetTrigger = 0,
  sex = 'M',
  heightCm = 175,
  weightKg = 80,
  dualMode = false,
  simWeightKg = 75,
  simFatDeltaPct = 0,
  simMuscleDeltaPct = 0,
  onHoverPart,
  onLoadProgress,
  className = '',
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [loadedCount, setLoadedCount] = useState(0)

  // Mutable refs for animation loop without recreating scene
  const stateRef = useRef({
    renderMode,
    wireframeMode,
    showLandmarks,
    showScanner,
    autoRotate,
    livePulse,
    visibleLayers,
    sex,
    heightCm,
    weightKg,
    dualMode,
    simWeightKg,
    simFatDeltaPct,
    simMuscleDeltaPct,
  })
  stateRef.current = {
    renderMode,
    wireframeMode,
    showLandmarks,
    showScanner,
    autoRotate,
    livePulse,
    visibleLayers,
    sex,
    heightCm,
    weightKg,
    dualMode,
    simWeightKg,
    simFatDeltaPct,
    simMuscleDeltaPct,
  }

  const sceneRefs = useRef<{
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    controls: OrbitControls
    bodyLeft: THREE.Group
    bodyRight: THREE.Group | null
    layerGroupsLeft: Map<AnatomyLayerId, THREE.Group>
    layerGroupsRight: Map<AnatomyLayerId, THREE.Group>
    landmarksGroup: THREE.Group
    scanRing: THREE.Mesh
    holoMaterials: THREE.ShaderMaterial[]
  } | null>(null)

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 600
    const height = container.clientHeight || 500

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 50)
    camera.position.set(0, 1.05, dualMode ? 2.85 : 2.35)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0.9, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.minDistance = 0.7
    controls.maxDistance = 5.5
    controls.maxPolarAngle = Math.PI * 0.53
    controls.update()

    // Studio & clinical lighting
    const amb = new THREE.AmbientLight(0xdbeafe, 0.85)
    scene.add(amb)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6)
    keyLight.position.set(1.8, 2.8, 2.4)
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.9)
    fillLight.position.set(-2.2, 1.4, 1.2)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.1)
    rimLight.position.set(0, 2.0, -2.5)
    scene.add(rimLight)

    // Platform
    const platform = buildHolographicPlatform(dualMode)
    scene.add(platform)

    // Scan ring
    const scanGeo = new THREE.RingGeometry(0.28, 0.31, 64)
    scanGeo.rotateX(-Math.PI / 2)
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x38f5e6,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    })
    const scanRing = new THREE.Mesh(scanGeo, scanMat)
    scanRing.visible = stateRef.current.showScanner
    scene.add(scanRing)

    // Body containers
    const bodyLeft = new THREE.Group()
    bodyLeft.position.set(dualMode ? -0.42 : 0, 0, 0)
    scene.add(bodyLeft)

    let bodyRight: THREE.Group | null = null
    if (dualMode) {
      bodyRight = new THREE.Group()
      bodyRight.position.set(0.42, 0, 0)
      scene.add(bodyRight)
    }

    const landmarksGroup = buildLandmarksOverlay()
    landmarksGroup.visible = stateRef.current.showLandmarks
    bodyLeft.add(landmarksGroup)

    const layerGroupsLeft = new Map<AnatomyLayerId, THREE.Group>()
    const layerGroupsRight = new Map<AnatomyLayerId, THREE.Group>()
    const holoMaterials: THREE.ShaderMaterial[] = []

    sceneRefs.current = {
      scene,
      camera,
      controls,
      bodyLeft,
      bodyRight,
      layerGroupsLeft,
      layerGroupsRight,
      landmarksGroup,
      scanRing,
      holoMaterials,
    }

    // Raycaster for hover
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let lastHover = ''
    const handlePointerMove = (e: PointerEvent) => {
      if (!onHoverPart) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(bodyLeft.children, true)
      const hit = hits.find(h => h.object instanceof THREE.Mesh && h.object.visible)
      const name = hit ? (hit.object.name || hit.object.userData?.layer || 'Estructura anatómica') : null
      const cleanName = name ? name.replace(/_/g, ' ').replace(/\.\d+$/, '') : null
      if (cleanName !== lastHover) {
        lastHover = cleanName || ''
        onHoverPart(cleanName)
      }
    }
    renderer.domElement.addEventListener('pointermove', handlePointerMove)

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (w > 0 && h > 0) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    ro.observe(container)

    // Animation loop
    let animId = 0
    const clock = new THREE.Clock()
    const animate = () => {
      animId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      controls.autoRotate = stateRef.current.autoRotate
      controls.autoRotateSpeed = 1.6
      controls.update()

      if (stateRef.current.showScanner) {
        scanRing.visible = true
        scanRing.position.y = 0.08 + ((Math.sin(t * 1.1) + 1) * 0.5) * 1.62
      } else {
        scanRing.visible = false
      }

      if (stateRef.current.livePulse) {
        const breath = 1 + Math.sin(t * 1.8) * 0.008
        bodyLeft.scale.z = computeMorphScale(
          stateRef.current.sex,
          stateRef.current.heightCm,
          stateRef.current.weightKg
        ).z * breath
      }

      holoMaterials.forEach(m => {
        if (m.uniforms?.uTime) m.uniforms.uTime.value = t
      })

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      controls.dispose()
      renderer.dispose()
    }
  }, [dualMode])

  // Load requested GLB layers incrementally
  useEffect(() => {
    const refs = sceneRefs.current
    if (!refs) return
    let cancelled = false

    const layersToEnsure = Array.from(new Set<AnatomyLayerId>(visibleLayers))
    let done = 0

    layersToEnsure.forEach((layer) => {
      if (refs.layerGroupsLeft.has(layer)) {
        done++
        onLoadProgress?.(Math.round((done / layersToEnsure.length) * 100), LAYER_LABELS[layer])
        return
      }
      loadLayerModel(layer)
        .then((group) => {
          if (cancelled) return
          // All Z-Anatomy GLB layers share the same world coordinate frame (feet at y ≈ 0)
          group.userData.layer = layer
          refs.bodyLeft.add(group)
          refs.layerGroupsLeft.set(layer, group)

          if (refs.bodyRight) {
            const clone = group.clone(true)
            refs.bodyRight.add(clone)
            refs.layerGroupsRight.set(layer, clone)
          }

          done++
          setLoadedCount(c => c + 1)
          onLoadProgress?.(Math.round((done / layersToEnsure.length) * 100), LAYER_LABELS[layer])
        })
        .catch(() => {
          // Ignore individual layer load failure
        })
    })

    return () => {
      cancelled = true
    }
  }, [visibleLayers.join(',')])

  // Apply visibility, materials, wireframe, landmarks, and morphology scaling
  useEffect(() => {
    const refs = sceneRefs.current
    if (!refs) return

    refs.holoMaterials.length = 0
    refs.landmarksGroup.visible = showLandmarks

    const applyToMap = (map: Map<AnatomyLayerId, THREE.Group>) => {
      map.forEach((group, layer) => {
        const isVisible = visibleLayers.includes(layer)
        group.visible = isVisible
        if (!isVisible) return

        // Reset any old vertex morphing (clean slate – proportions are group-scale only)
        resetVertexMorphology(group)

        const isWire = wireframeMode === 'solo-malla' || wireframeMode === 'superpuesta'

        group.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return
          const matName = (obj.material as THREE.Material)?.name || ''

          if (renderMode === 'holograma') {
            const holo = createHologramShaderMaterial(
              HOLO_COLORS[layer],
              layer === 'skin' ? 0.55 : 0.85,
              isWire
            )
            refs.holoMaterials.push(holo)
            obj.material = holo
          } else if (renderMode === 'rayos-x') {
            if (layer === 'skeleton') {
              const holo = createHologramShaderMaterial('#e0f2fe', 0.95, isWire)
              refs.holoMaterials.push(holo)
              obj.material = holo
            } else {
              const holo = createHologramShaderMaterial('#38bdf8', 0.2, isWire)
              refs.holoMaterials.push(holo)
              obj.material = holo
            }
          } else if (renderMode === 'termico') {
            const yNorm = THREE.MathUtils.clamp((obj.position.y || 0.85) / 1.72, 0, 1)
            obj.material = createThermalMaterial(yNorm, isWire)
          } else {
            obj.material = createRealisticMaterial(layer, obj.name || '', matName, isWire)
          }
        })
      })
    }

    applyToMap(refs.layerGroupsLeft)
    if (refs.bodyRight) {
      applyToMap(refs.layerGroupsRight)
    }

    // Apply morphology scaling
    const baseScale = computeMorphScale(sex, heightCm, weightKg)
    refs.bodyLeft.scale.copy(baseScale)

    if (refs.bodyRight) {
      const simScale = computeMorphScale(sex, heightCm, simWeightKg, simFatDeltaPct, simMuscleDeltaPct)
      refs.bodyRight.scale.copy(simScale)
    }
  }, [
    loadedCount,
    visibleLayers.join(','),
    renderMode,
    wireframeMode,
    showLandmarks,
    sex,
    heightCm,
    weightKg,
    simWeightKg,
    simFatDeltaPct,
    simMuscleDeltaPct,
  ])

  // Camera presets & controls
  useEffect(() => {
    const refs = sceneRefs.current
    if (!refs) return
    const dist = dualMode ? 2.85 : 2.35
    const targetY = 0.9
    switch (cameraPreset) {
      case 'frontal':
        refs.camera.position.set(0, 1.05, dist)
        break
      case 'posterior':
        refs.camera.position.set(0, 1.05, -dist)
        break
      case 'lateral-izq':
        refs.camera.position.set(-dist, 1.05, 0)
        break
      case 'lateral-der':
        refs.camera.position.set(dist, 1.05, 0)
        break
      case 'perspectiva':
        refs.camera.position.set(dist * 0.68, 1.25, dist * 0.78)
        break
    }
    refs.controls.target.set(0, targetY, 0)
    refs.controls.update()
  }, [cameraPreset, cameraResetTrigger, dualMode])

  useEffect(() => {
    const refs = sceneRefs.current
    if (!refs || cameraZoomTrigger === 0) return
    const dir = new THREE.Vector3().subVectors(refs.camera.position, refs.controls.target)
    const factor = cameraZoomTrigger > 0 ? 0.85 : 1.18
    dir.multiplyScalar(factor)
    if (dir.length() >= 0.75 && dir.length() <= 5.2) {
      refs.camera.position.copy(refs.controls.target).add(dir)
      refs.controls.update()
    }
  }, [cameraZoomTrigger])

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    />
  )
}
