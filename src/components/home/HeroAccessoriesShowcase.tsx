import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'

function InvalidateOnce() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    invalidate()
    const t = window.setTimeout(() => invalidate(), 120)
    return () => window.clearTimeout(t)
  }, [invalidate])
  return null
}

/** Static gold ring with a sage stone — no motion. */
function GoldRing() {
  const gold = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#C4A05E',
        metalness: 0.92,
        roughness: 0.22,
        envMapIntensity: 1.15,
      }),
    [],
  )
  const stone = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#7FA894',
        metalness: 0.15,
        roughness: 0.12,
        transmission: 0.35,
        thickness: 0.4,
        ior: 1.6,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      }),
    [],
  )

  return (
    <group position={[-0.55, 0.05, 0.1]} rotation={[Math.PI / 2.15, 0.35, 0.2]}>
      <mesh material={gold} castShadow receiveShadow>
        <torusGeometry args={[0.38, 0.07, 28, 64]} />
      </mesh>
      <mesh position={[0, 0.42, 0]} material={stone} castShadow>
        <octahedronGeometry args={[0.12, 0]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={gold} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.06, 16]} />
      </mesh>
    </group>
  )
}

/** Static watch with metallic case and sage strap — no motion. */
function GoldWatch() {
  const caseMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#D4B57A',
        metalness: 0.88,
        roughness: 0.18,
        envMapIntensity: 1.1,
      }),
    [],
  )
  const dialMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#EEF4F1',
        metalness: 0.1,
        roughness: 0.45,
      }),
    [],
  )
  const handMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#35584A',
        metalness: 0.4,
        roughness: 0.35,
      }),
    [],
  )
  const strapMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#678C7B',
        metalness: 0.25,
        roughness: 0.55,
      }),
    [],
  )

  return (
    <group position={[0.5, -0.05, 0]} rotation={[-0.25, -0.55, 0.15]}>
      <mesh position={[0, 0.42, 0]} material={strapMat} castShadow>
        <boxGeometry args={[0.22, 0.38, 0.05]} />
      </mesh>
      <mesh position={[0, -0.42, 0]} material={strapMat} castShadow>
        <boxGeometry args={[0.22, 0.42, 0.05]} />
      </mesh>
      <mesh material={caseMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.1, 48]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={dialMat}>
        <circleGeometry args={[0.26, 48]} />
      </mesh>
      {/* Hour / minute hands (static angle) */}
      <mesh position={[0.04, 0.07, 0]} rotation={[0, 0, -0.6]} material={handMat}>
        <boxGeometry args={[0.03, 0.14, 0.02]} />
      </mesh>
      <mesh position={[-0.02, 0.1, 0]} rotation={[0, 0, 0.35]} material={handMat}>
        <boxGeometry args={[0.022, 0.18, 0.018]} />
      </mesh>
      <mesh position={[0, 0.07, 0]} material={caseMat}>
        <sphereGeometry args={[0.03, 16, 16]} />
      </mesh>
      {/* Crown */}
      <mesh position={[0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={caseMat}>
        <cylinderGeometry args={[0.035, 0.035, 0.08, 12]} />
      </mesh>
    </group>
  )
}

function Scene() {
  return (
    <>
      <InvalidateOnce />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[3.2, 4.5, 2.4]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-2.5, 1.5, -1.5]} intensity={0.45} color="#7FA894" />
      <spotLight position={[0, 4, 2]} angle={0.45} penumbra={0.6} intensity={0.55} color="#F3E6CC" />
      <GoldRing />
      <GoldWatch />
      <ContactShadows
        position={[0, -0.85, 0]}
        opacity={0.38}
        scale={6}
        blur={2.4}
        far={3}
        color="#12241D"
      />
      <hemisphereLight args={['#F8F4EA', '#2A3E35', 0.55]} />
    </>
  )
}

/**
 * Compact static true-3D ring + watch for the arched hero frame.
 * No continuous animation — lighting and depth only.
 */
export function HeroAccessoriesShowcase() {
  return (
    <div className="acc-canvas-wrap" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0.35, 3.1], fov: 32, near: 0.1, far: 40 }}
        style={{ width: '100%', height: '100%', display: 'block' }}
        frameloop="demand"
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>

      <style>{`
        .acc-canvas-wrap {
          position: absolute;
          inset: 8% 6% 10%;
          border-radius: inherit;
          overflow: hidden;
          pointer-events: none;
        }
      `}</style>
    </div>
  )
}
