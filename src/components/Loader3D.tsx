import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sphere, MeshDistortMaterial, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

function LoadingCore({ progression }: { progression: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    // We use elapsed time from the state instead of creating a new clock
    const t = state.clock.getElapsedTime();
    if (meshRef.current) {
        meshRef.current.rotation.y = t * 0.3;
        meshRef.current.rotation.x = t * 0.1;
    }
    if (coreRef.current) {
        coreRef.current.rotation.y = -t * 1.0;
        coreRef.current.rotation.z = t * 0.5;
    }
  });

  const speed = 0.5 + progression * 2;
  const distortion = 0.3 + progression * 0.5;

  return (
    <group>
      <Float speed={speed} rotationIntensity={2} floatIntensity={1.5}>
        <mesh ref={meshRef}>
          <sphereGeometry args={[1.5, 32, 32]} />
          <meshBasicMaterial 
            color="#06b6d4" 
            wireframe 
            transparent 
            opacity={0.3 + progression * 0.4} 
          />
        </mesh>
      </Float>

      <Float speed={speed * 1.5} rotationIntensity={5} floatIntensity={2}>
        <mesh ref={coreRef}>
          <Sphere args={[0.5, 16, 16]}>
            <MeshDistortMaterial 
              color="#06b6d4" 
              speed={speed} 
              distort={distortion} 
              radius={1}
            />
          </Sphere>
        </mesh>
      </Float>

      {/* Grid Floor */}
      <gridHelper 
        args={[20, 20, '#06b6d4', '#111']} 
        position={[0, -2, 0]} 
        rotation={[0, 0, 0]}
      />
    </group>
  );
}

export default function Loader3D({ progression }: { progression: number }) {
  return (
    <div className="w-full h-full">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#06b6d4" />
        <LoadingCore progression={progression} />
        <fog attach="fog" args={['#000', 5, 15]} />
      </Canvas>
    </div>
  );
}
