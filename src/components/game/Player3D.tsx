import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

interface Player3DProps {
  position: [number, number, number];
  isWalking: boolean;
  isSeated: boolean;
  isWinner: boolean;
  rotation: number;
  playerColor: string;
  playerId: number;
}

export const Player3D = ({ position, isWalking, isSeated, isWinner, rotation, playerColor, playerId }: Player3DProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Object3D>(null);
  const baseYRef = useRef<number>(0);
  const baseZRef = useRef<number>(0);
  const gltf = useGLTF('/model/scene.gltf');

  // Clone skinned mesh hierarchy for independent animations per player
  const sceneClone = useMemo(() => skeletonClone(gltf.scene), [gltf.scene]);
  const { actions, names } = useAnimations(gltf.animations, modelRef);

  // Compute bounding box to ground the model on plane and align with chair
  const dimensions = useMemo(() => {
    const cloneForBounds = sceneClone.clone(true);
    const box = new THREE.Box3().setFromObject(cloneForBounds);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    return { box, size, center, minY: box.min.y };
  }, [sceneClone]);

  // Scale and orientation tweaks for the imported model
  const { scale, rotationOffset } = useMemo(() => {
    return { scale: 0.6, rotationOffset: 0 };
  }, []);

  // Update grounded/seated offsets when state changes
  useEffect(() => {
    if (!modelRef.current) return;
    const baseGroundY = -dimensions.minY * scale; // places lowest point at y = 0
    if (isSeated) {
      // Raise to seat top and drop pelvis a bit for sit pose; pull slightly back
      const seatTopY = 0.49;
      const pelvisDrop = 0.32;
      baseYRef.current = seatTopY + baseGroundY - pelvisDrop;
      baseZRef.current = -0.12; // slight backward offset to sit into chair
    } else {
      baseYRef.current = baseGroundY - 0.02; // tiny sink to avoid floating
      baseZRef.current = 0;
    }
    modelRef.current.position.y = baseYRef.current;
    modelRef.current.position.z = baseZRef.current;
  }, [dimensions.minY, isSeated, scale]);

  // Choose best-matching clip names by heuristic
  const clips = useMemo(() => {
    const lower = names.map(n => n.toLowerCase());
    const find = (keys: string[]) => {
      const idx = lower.findIndex(n => keys.some(k => n.includes(k)));
      return idx >= 0 ? names[idx] : undefined;
    };
    return {
      walk: find(['walk', 'run', 'jog']),
      idle: find(['idle', 'stand', 'breath']),
      sit: find(['sit', 'seat', 'chair'])
    };
  }, [names]);

  // Play/transition animations based on state
  useEffect(() => {
    if (!actions) return;

    const stopAll = () => Object.values(actions).forEach(a => a?.stop());
    const fadeTo = (name?: string, loop?: THREE.AnimationActionLoopStyles, clampWhenFinished?: boolean) => {
      if (!name) return;
      const action = actions[name];
      if (!action) return;
      action.reset();
      action.setLoop(loop ?? THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = !!clampWhenFinished;
      action.fadeIn(0.2).play();
    };

    stopAll();
    if (isSeated) {
      // Prefer sit pose if available, otherwise idle
      if (clips.sit) fadeTo(clips.sit, THREE.LoopOnce, true);
      else if (clips.idle) fadeTo(clips.idle, THREE.LoopRepeat, false);
    } else if (isWalking) {
      if (clips.walk) fadeTo(clips.walk, THREE.LoopRepeat, false);
      else if (clips.idle) fadeTo(clips.idle, THREE.LoopRepeat, false);
    } else {
      if (clips.idle) fadeTo(clips.idle, THREE.LoopRepeat, false);
    }

    return () => {
      Object.values(actions).forEach(a => a?.fadeOut(0.2));
    };
  }, [actions, clips, isWalking, isSeated]);

  // Gentle bobbing for motion feedback (very subtle when animating)
  useFrame(({ clock }) => {
    if (!modelRef.current) return;
    const t = clock.getElapsedTime();
    const amplitude = isSeated ? 0.005 : isWalking ? 0.015 : 0.008;
    const speed = isSeated ? 1.2 : isWalking ? 3.0 : 1.0;
    modelRef.current.position.y = baseYRef.current + Math.sin(t * speed) * amplitude;
    modelRef.current.position.z = baseZRef.current;
  });

  return (    <group ref={groupRef} position={position} rotation={[0, rotation + rotationOffset, 0]}>
      <primitive ref={modelRef} object={sceneClone} scale={scale} castShadow receiveShadow />
      {isSeated && isWinner && (
        <pointLight position={[0, 1.5, 0]} intensity={0.6} distance={2} color="#fbbf24" />
      )}
    </group>
  );
};

useGLTF.preload('/model/scene.gltf');
