import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { LabelSprite } from './LabelSprite';

interface BlochSphere3DProps {
  x: number;
  y: number;
  z: number;
  purity?: number;
  label?: string;
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Map quantum Bloch coords (x, y, z) to Three.js right-handed (X, Z, -Y) so +Z = |0> points UP */
function qToThree(qx: number, qy: number, qz: number): [number, number, number] {
  return [qx, qz, -qy];
}

function BlochScene({ x, y, z, purity = 1 }: BlochSphere3DProps) {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [x, y, z, purity, invalidate]);

  const equatorPts = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push([Math.cos(a), 0, Math.sin(a)]);
    }
    return pts;
  }, []);

  const meridianXZ = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push([Math.cos(a), Math.sin(a), 0]);
    }
    return pts;
  }, []);

  const meridianYZ = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push([0, Math.sin(a), Math.cos(a)]);
    }
    return pts;
  }, []);

  const vec = useMemo(() => new THREE.Vector3(...qToThree(x, y, z)), [x, y, z]);
  const r = vec.length();
  const isMixed = r < 0.99;

  const quat = useMemo(() => {
    if (r < 1e-4) return new THREE.Quaternion();
    return new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      vec.clone().normalize(),
    );
  }, [vec, r]);

  const tipArr: [number, number, number] = [vec.x, vec.y, vec.z];
  const projArr: [number, number, number] = [vec.x, 0, vec.z];

  return (
    <>
      <hemisphereLight args={['#E7F2F4', '#0A151B', 0.9]} />
      <directionalLight position={[4, 5, 4]} intensity={1.8} />

      {/* Glass Bloch Sphere Shell */}
      <mesh>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial
          color="#10232A"
          transparent
          opacity={0.22}
          roughness={0.2}
          metalness={0.4}
          depthWrite={false}
        />
      </mesh>

      {/* Equator & Meridians */}
      <Line points={equatorPts} color="#42D6B0" lineWidth={1.2} transparent opacity={0.55} />
      <Line points={meridianXZ} color="#213A40" lineWidth={1} transparent opacity={0.75} />
      <Line points={meridianYZ} color="#213A40" lineWidth={1} transparent opacity={0.75} />

      {/* Principal Axes */}
      <Line points={[[0, -1.24, 0], [0, 1.24, 0]]} color="#52C9E8" lineWidth={1} transparent opacity={0.5} />
      <Line points={[[-1.24, 0, 0], [1.24, 0, 0]]} color="#91A6AE" lineWidth={1} transparent opacity={0.4} />
      <Line points={[[0, 0, -1.24], [0, 0, 1.24]]} color="#91A6AE" lineWidth={1} transparent opacity={0.4} />

      {/* Phase projection drop lines */}
      {r > 0.04 && (
        <>
          <Line points={[tipArr, projArr]} color="#52C9E8" lineWidth={1} dashed dashSize={0.05} gapSize={0.04} />
          <Line points={[[0, 0, 0], projArr]} color="#42D6B0" lineWidth={1} transparent opacity={0.55} />
        </>
      )}

      {/* Origin / Entangled Mixed-State Core */}
      <mesh>
        <sphereGeometry args={[isMixed && r < 0.15 ? 0.11 : 0.045, 20, 20]} />
        <meshStandardMaterial
          color={isMixed ? '#52C9E8' : '#E7F2F4'}
          emissive={isMixed ? '#52C9E8' : '#42D6B0'}
          emissiveIntensity={isMixed ? 0.9 : 0.4}
        />
      </mesh>

      {/* State Vector Arrow */}
      {r > 0.04 && (
        <group quaternion={quat}>
          <mesh position={[0, Math.max(0.02, r - 0.12) / 2, 0]}>
            <cylinderGeometry args={[0.022, 0.022, Math.max(0.04, r - 0.12), 16]} />
            <meshStandardMaterial color="#42D6B0" emissive="#42D6B0" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, Math.max(0.06, r - 0.06), 0]}>
            <coneGeometry args={[0.062, 0.14, 18]} />
            <meshStandardMaterial color="#67e8f9" emissive="#52C9E8" emissiveIntensity={0.85} />
          </mesh>
        </group>
      )}

      {/* Pure WebGL Ket Axis Labels — zero DOM portal errors, single-line crisp rendering */}
      <LabelSprite text="|0⟩" position={[0, 1.28, 0]} color="#42D6B0" scale={0.22} />
      <LabelSprite text="|1⟩" position={[0, -1.28, 0]} color="#52C9E8" scale={0.22} />
      <LabelSprite text="|+⟩" position={[1.38, 0, 0]} color="#E7F2F4" scale={0.2} />
      <LabelSprite text="|−⟩" position={[-1.38, 0, 0]} color="#91A6AE" scale={0.2} />
      <LabelSprite text="|+i⟩" position={[0, 0, -1.38]} color="#91A6AE" scale={0.2} />
      <LabelSprite text="|−i⟩" position={[0, 0, 1.38]} color="#91A6AE" scale={0.2} />

      <OrbitControls enableDamping dampingFactor={0.08} minDistance={2.5} maxDistance={7.0} />
    </>
  );
}

export function BlochSphere3D(props: BlochSphere3DProps) {
  const [webglOk] = useState(() => hasWebGL());

  if (!webglOk) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center">
        <div className="q-glass-card rounded-xl p-4 font-mono-sci text-[10px] text-[#91A6AE]">
          Bloch coords: ({props.x.toFixed(3)}, {props.y.toFixed(3)}, {props.z.toFixed(3)})
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Canvas
        frameloop="demand"
        camera={{ position: [2.8, 1.55, 3.05], fov: 38 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true }}
      >
        <BlochScene {...props} />
      </Canvas>
      {props.label && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-[#213A40] bg-[#04090C]/85 px-2.5 py-0.5 font-mono-sci text-[9.5px] text-[#42D6B0]">
          {props.label}
        </div>
      )}
    </div>
  );
}
