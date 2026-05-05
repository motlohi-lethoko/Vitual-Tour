import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Points, PointMaterial } from "@react-three/drei";
import { useRef, useState } from "react";
import * as THREE from "three";

function Particles() {
  const ref = useRef<THREE.Points>(null);
  const [sphere] = useState(() => {
    const pts = new Float32Array(3000); // 1000 points * 3 coords
    for (let i = 0; i < 3000; i++) {
      pts[i] = (Math.random() - 0.5) * 6;
    }
    return pts;
  });

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.x -= delta / 10;
      ref.current.rotation.y -= delta / 15;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={sphere} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color="#22d3ee"
          size={0.005}
          sizeAttenuation={true}
          depthWrite={false}
        />
      </Points>
    </group>
  );
}

function FloatingOrb() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (mesh.current) {
      // Use performance.now() to avoid THREE.Clock deprecation warnings
      const time = performance.now() * 0.001;
      mesh.current.position.y = Math.sin(time * 0.5) * 0.5;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={1}>
      <mesh ref={mesh} position={[2, 0, -2]}>
        <sphereGeometry args={[1.5, 12, 12]} />
        <MeshDistortMaterial 
          color="#0e7490" 
          speed={2} 
          distort={0.4} 
          radius={1} 
          transparent 
          opacity={0.3}
          metalness={1}
          roughness={0}
        />
      </mesh>
    </Float>
  );
}

export default function LandingVR() {
  return (
    <div className="absolute inset-0 z-0 opacity-60">
      <Canvas 
        camera={{ position: [0, 0, 1] }}
        gl={{ 
            antialias: false, 
            powerPreference: "low-power",
            alpha: true 
        }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#22d3ee" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#3b82f6" />
        
        <Particles />
        <FloatingOrb />
      </Canvas>
    </div>
  );
}
