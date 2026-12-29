import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { Component, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import type { ProcessorComponentSpec } from '../../data/processorData';
import { LabelSprite } from './LabelSprite';

export type ProcessorPartId = ProcessorComponentSpec['id'];

interface QuantumProcessor3DProps {
  selectedPart: ProcessorPartId | null;
  onSelectPart: (id: ProcessorPartId) => void;
  visibleLayers: Record<ProcessorPartId, boolean>;
  showAnnotations?: boolean;
  compact?: boolean;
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

class SceneErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <div className="q-glass-card max-w-sm rounded-2xl p-5">
            <div className="font-mono-sci text-[10px] tracking-[0.16em] text-[#42D6B0] uppercase">
              3D WebGL Fallback
            </div>
            <p className="mt-2 text-xs text-[#91A6AE]">
              Interactive 3D view is unavailable on this graphics context. All quantum simulations,
              circuits, and component specs remain fully usable.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CoaxCurves({
  highlighted,
  onSelect,
}: {
  highlighted: boolean;
  onSelect: () => void;
}) {
  const geometries = useMemo(() => {
    const tubes: THREE.TubeGeometry[] = [];
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.2;
      const rTop = 1.05;
      const rMid = 0.72;
      const rBot = 0.34;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * rTop, 1.55, Math.sin(a) * rTop),
        new THREE.Vector3(Math.cos(a) * (rTop - 0.14), 0.78, Math.sin(a) * (rTop - 0.14)),
        new THREE.Vector3(Math.cos(a) * rMid, -0.05, Math.sin(a) * rMid),
        new THREE.Vector3(Math.cos(a) * rBot, -0.78, Math.sin(a) * rBot),
        new THREE.Vector3(Math.cos(a) * 0.26, -1.06, Math.sin(a) * 0.26),
      ]);
      tubes.push(new THREE.TubeGeometry(curve, 28, 0.018, 8, false));
    }
    return tubes;
  }, []);

  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);

  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial
            color={highlighted ? '#67e8f9' : i % 2 === 0 ? '#52C9E8' : '#7dd3fc'}
            metalness={0.85}
            roughness={0.22}
            emissive={highlighted ? '#52C9E8' : '#083344'}
            emissiveIntensity={highlighted ? 0.6 : 0.18}
          />
        </mesh>
      ))}
    </group>
  );
}

function ProcessorAssembly({
  selectedPart,
  onSelectPart,
  visibleLayers,
  showAnnotations,
}: Omit<QuantumProcessor3DProps, 'compact'>) {
  const { invalidate } = useThree();

  useEffect(() => {
    invalidate();
  }, [selectedPart, visibleLayers, showAnnotations, invalidate]);

  const stages = [
    { y: 1.55, r: 1.38, thick: 0.08, label: '50 K Stage' },
    { y: 0.85, r: 1.24, thick: 0.075, label: '4 K Stage' },
    { y: 0.18, r: 1.04, thick: 0.07, label: 'Still (~800 mK)' },
    { y: -0.42, r: 0.86, thick: 0.065, label: 'Cold Plate (~100 mK)' },
    { y: -0.96, r: 0.72, thick: 0.075, label: 'MXC (~15 mK)' },
  ];

  const latticeNodes = useMemo(() => {
    const arr: Array<{ x: number; z: number; idx: number }> = [];
    let idx = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        arr.push({ x: (c - 1.5) * 0.155, z: (r - 1.5) * 0.155, idx: idx++ });
      }
    }
    return arr;
  }, []);

  const pick = (id: ProcessorPartId) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectPart(id);
  };

  return (
    <group position={[0, -0.1, 0]}>
      {/* Outer Cryogenic Magnetic Shielding Can */}
      {visibleLayers.shield && (
        <mesh position={[0, 0.25, 0]} onClick={pick('shield')}>
          <cylinderGeometry args={[1.64, 1.64, 3.05, 48, 1, true]} />
          <meshStandardMaterial
            color={selectedPart === 'shield' ? '#42D6B0' : '#4a6269'}
            transparent
            opacity={selectedPart === 'shield' ? 0.24 : 0.11}
            metalness={0.8}
            roughness={0.28}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Gold-Plated Dilution Refrigerator Stages + Support Pillars */}
      {visibleLayers.flanges && (
        <group onClick={pick('flanges')}>
          {stages.map((st, idx) => (
            <group key={idx} position={[0, st.y, 0]}>
              <mesh>
                <cylinderGeometry args={[st.r, st.r, st.thick, 48]} />
                <meshStandardMaterial
                  color={selectedPart === 'flanges' ? '#fde047' : '#d4a644'}
                  metalness={0.92}
                  roughness={0.22}
                  emissive={selectedPart === 'flanges' ? '#a16207' : '#000000'}
                  emissiveIntensity={selectedPart === 'flanges' ? 0.35 : 0}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -st.thick / 2 - 0.002, 0]}>
                <torusGeometry args={[st.r - 0.02, 0.012, 8, 48]} />
                <meshStandardMaterial color="#42D6B0" emissive="#42D6B0" emissiveIntensity={0.28} />
              </mesh>
            </group>
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.62, 0.3, Math.sin(a) * 0.62]}>
                <cylinderGeometry args={[0.028, 0.028, 2.55, 12]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Coaxial Microwave Control Lines */}
      {visibleLayers.coax && (
        <CoaxCurves highlighted={selectedPart === 'coax'} onSelect={() => onSelectPart('coax')} />
      )}

      {/* Cryogenic Attenuators & Circulators */}
      {visibleLayers.attenuators && (
        <group onClick={pick('attenuators')}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2 + 0.2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.86, 0.45, Math.sin(a) * 0.86]}>
                <cylinderGeometry args={[0.048, 0.048, 0.22, 16]} />
                <meshStandardMaterial
                  color={selectedPart === 'attenuators' ? '#fbbf24' : '#b45309'}
                  metalness={0.85}
                  roughness={0.28}
                  emissive={selectedPart === 'attenuators' ? '#d97706' : '#000000'}
                  emissiveIntensity={0.4}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Superconducting QPU Die Package */}
      {visibleLayers['qpu-die'] && (
        <group position={[0, -1.16, 0]} onClick={pick('qpu-die')}>
          <mesh>
            <boxGeometry args={[0.88, 0.14, 0.88]} />
            <meshStandardMaterial
              color={selectedPart === 'qpu-die' ? '#1c4047' : '#0d2229'}
              metalness={0.82}
              roughness={0.24}
              emissive={selectedPart === 'qpu-die' ? '#42D6B0' : '#062024'}
              emissiveIntensity={selectedPart === 'qpu-die' ? 0.3 : 0.15}
            />
          </mesh>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.72, 0.025, 0.72]} />
            <meshStandardMaterial color="#071317" metalness={0.65} roughness={0.18} />
          </mesh>
          {/* Die mounting border frame */}
          <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.45, 4]} />
            <meshBasicMaterial color="#42D6B0" transparent opacity={0.55} />
          </mesh>
        </group>
      )}

      {/* Josephson Junction Transmon Qubit Lattice (4×4 conceptual array) */}
      {visibleLayers.resonators && (
        <group position={[0, -1.06, 0]} onClick={pick('resonators')}>
          {latticeNodes.map((n) => (
            <mesh key={n.idx} position={[n.x, 0, n.z]}>
              <boxGeometry args={[0.078, 0.028, 0.078]} />
              <meshStandardMaterial
                color="#42D6B0"
                emissive="#42D6B0"
                emissiveIntensity={selectedPart === 'resonators' ? 1.1 : 0.55}
                metalness={0.6}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Dispersive Readout Feedline Buses */}
      {visibleLayers.readout && (
        <group position={[0, -1.072, 0]} onClick={pick('readout')}>
          {[-0.2325, -0.0775, 0.0775, 0.2325].map((zOff, i) => (
            <mesh key={i} position={[0, 0, zOff]}>
              <boxGeometry args={[0.66, 0.012, 0.016]} />
              <meshStandardMaterial
                color="#52C9E8"
                emissive="#52C9E8"
                emissiveIntensity={selectedPart === 'readout' ? 1.1 : 0.45}
                metalness={0.8}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Floor calibration rings */}
      <group position={[0, -1.58, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.1, 1.13, 72]} />
          <meshBasicMaterial color="#42D6B0" transparent opacity={0.25} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 1.665, 72]} />
          <meshBasicMaterial color="#52C9E8" transparent opacity={0.14} />
        </mesh>
        <gridHelper args={[5.2, 26, '#213A40', '#0d1e24']} position={[0, -0.01, 0]} />
      </group>

      {/* Pure WebGL pill annotations (no DOM portals, zero removeChild errors) */}
      {showAnnotations && (
        <>
          <LabelSprite
            text="4 K Stage"
            position={[0.72, 0.85, 1.05]}
            color="#E7F2F4"
            bg="rgba(4, 9, 12, 0.9)"
            borderColor="#213A40"
            scale={0.18}
          />
          <LabelSprite
            text="QPU · ~15 mK"
            position={[0.68, -1.1, 0.88]}
            color="#42D6B0"
            bg="rgba(4, 9, 12, 0.92)"
            borderColor="rgba(66, 214, 176, 0.55)"
            scale={0.18}
          />
        </>
      )}
    </group>
  );
}

export function QuantumProcessor3D({
  selectedPart,
  onSelectPart,
  visibleLayers,
  showAnnotations = true,
  compact = false,
}: QuantumProcessor3DProps) {
  const [webglOk] = useState(() => hasWebGL());

  if (!webglOk) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <div className="q-glass-card max-w-sm rounded-2xl p-5">
          <div className="font-mono-sci text-[10px] text-[#42D6B0] uppercase">WebGL Unavailable</div>
          <p className="mt-2 text-xs text-[#91A6AE]">
            Your device does not expose WebGL acceleration. Use the layer cards to inspect every
            conceptual processor subsystem.
          </p>
        </div>
      </div>
    );
  }

  return (
    <SceneErrorBoundary>
      <div className="relative h-full w-full">
        <Canvas
          frameloop="demand"
          camera={{ position: compact ? [4.45, 1.55, 5.05] : [4.75, 1.55, 5.5], fov: 38, near: 0.1, far: 40 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <hemisphereLight args={['#E7F2F4', '#061418', 0.8]} />
          <directionalLight position={[5, 6, 4]} intensity={2.2} color="#f8fafc" />
          <directionalLight position={[-4, 2, -3]} intensity={1.3} color="#52C9E8" />
          <pointLight position={[0, -1.05, 0.4]} intensity={1.1} distance={3.5} color="#42D6B0" />
          <ProcessorAssembly
            selectedPart={selectedPart}
            onSelectPart={onSelectPart}
            visibleLayers={visibleLayers}
            showAnnotations={showAnnotations}
          />
          <OrbitControls
            enableDamping
            dampingFactor={0.08}
            minDistance={2.2}
            maxDistance={9.5}
            target={[0, 0.05, 0]}
          />
        </Canvas>
        <div className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-[#213A40] bg-[#04090C]/85 px-2.5 py-1 font-mono-sci text-[8.5px] tracking-[0.1em] text-[#91A6AE] uppercase backdrop-blur-md">
          Conceptual Visualization · Not Real Telemetry
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
