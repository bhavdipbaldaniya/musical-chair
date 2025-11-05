import * as THREE from 'three';

interface Chair3DProps {
  position: [number, number, number];
  rotation: number;
  isOccupied: boolean;
}

export const Chair3D = ({ position, rotation, isOccupied }: Chair3DProps) => {
  const chairColor = isOccupied ? '#fbbf24' : '#dc2626';
  const woodColor = '#654321';
  
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Seat - refined */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.08, 0.55]} />
        <meshStandardMaterial 
          color={chairColor}
          metalness={0.2}
          roughness={0.7}
        />
      </mesh>
      
      {/* Seat cushion padding */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.48, 0.04, 0.48]} />
        <meshStandardMaterial 
          color={chairColor}
          metalness={0.1}
          roughness={0.9}
        />
      </mesh>
      
      {/* Back rest - curved top */}
      <mesh position={[0, 0.75, -0.24]} castShadow>
        <boxGeometry args={[0.55, 0.7, 0.08]} />
        <meshStandardMaterial 
          color={chairColor}
          metalness={0.2}
          roughness={0.7}
        />
      </mesh>
      
      
      
      {/* Legs - refined wood texture */}
      <mesh position={[0.22, 0.2, 0.22]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
        <meshStandardMaterial 
          color={woodColor}
          metalness={0.1}
          roughness={0.8}
        />
      </mesh>
      
      <mesh position={[-0.22, 0.2, 0.22]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
        <meshStandardMaterial 
          color={woodColor}
          metalness={0.1}
          roughness={0.8}
        />
      </mesh>
      
      <mesh position={[0.22, 0.2, -0.22]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
        <meshStandardMaterial 
          color={woodColor}
          metalness={0.1}
          roughness={0.8}
        />
      </mesh>
      
      <mesh position={[-0.22, 0.2, -0.22]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
        <meshStandardMaterial 
          color={woodColor}
          metalness={0.1}
          roughness={0.8}
        />
      </mesh>
      
      {/* Support bars between legs */}
      <mesh position={[0, 0.08, 0.22]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
        <meshStandardMaterial color={woodColor} />
      </mesh>
      <mesh position={[0, 0.08, -0.22]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
        <meshStandardMaterial color={woodColor} />
      </mesh>
      
      {/* Subtle lighting when occupied */}
      {isOccupied && (
        <pointLight position={[0, 0.6, 0]} intensity={0.5} distance={1.5} color="#fbbf24" />
      )}
    </group>
  );
};
