import { useRef, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Points, PointMaterial } from '@react-three/drei';

const PARTICLE_COUNT = 300;

// Generated once at module load, outside render, so re-renders stay pure.
const positions = (() => {
  const pos = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
    pos[i] = (Math.random() - 0.5) * 30;
  }
  return pos;
})();

function ParticleNetwork() {
  const ref = useRef();

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.05;
    
    // Parallax effect
    const x = state.mouse.x * 0.8;
    const y = state.mouse.y * 0.8;
    
    ref.current.position.x += (x - ref.current.position.x) * 0.05;
    ref.current.position.y += (y - ref.current.position.y) * 0.05;
  });

  return (
    <group ref={ref}>
      <Points positions={positions} stride={3} frustumCulled={false}>
        <PointMaterial transparent color="#ccff00" size={0.06} sizeAttenuation={true} depthWrite={false} />
      </Points>
      {/* 3D Wireframe Grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]}>
        <planeGeometry args={[100, 100, 40, 40]} />
        <meshBasicMaterial color="#00e5ff" wireframe transparent opacity={0.15} />
      </mesh>
    </group>
  );
}

export default function NetworkBackground() {
  const handleCreated = useCallback((state) => {
    const canvas = state.gl.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      console.warn('WebGL context lost - preventing crash');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      console.log('WebGL context restored');
    });
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none opacity-80">
      <Canvas
        camera={{ position: [0, 0, 12], fov: 60 }}
        onCreated={handleCreated}
        gl={{ 
          antialias: false, 
          alpha: true,
          powerPreference: 'low-power',
          failIfMajorPerformanceCaveat: false 
        }}
        frameloop="always"
        style={{ background: 'transparent' }}
      >
        <fog attach="fog" args={['#0a0a0a', 8, 25]} />
        <Float speed={1.5} rotationIntensity={0.5} floatIntensity={0.5}>
          <ParticleNetwork />
        </Float>
      </Canvas>
    </div>
  );
}
