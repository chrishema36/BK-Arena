import { Component, ReactNode, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { useArenaStore } from '../stores/useArenaStore';
import { ArenaExterior } from './ArenaExterior';
import { ArenaStructure } from './ArenaStructure';
import { ArenaFloorConfig } from './ArenaFloorConfig';
import { ArenaSeating3D } from './ArenaSeating3D';
import { CameraRig } from './CameraRig';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function BKArenaCanvas() {
  const {
    cameraStage,
    arenaConfig,
    activeSpaceId,
    activeEvent,
    sponsors,
    lowPerformanceMode,
    playCourtAnimation,
    use2DMapFallback,
    setUse2DMapFallback,
  } = useArenaStore();

  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) {
        setWebglSupported(false);
        setUse2DMapFallback(true);
      }
    } catch {
      setWebglSupported(false);
      setUse2DMapFallback(true);
    }
  }, [setUse2DMapFallback]);

  const fallbackBackdrop = (
    <div className="fixed inset-0 z-0 bg-[#071426] overflow-hidden">
      <img
        src="/assets/venue/exterior-aerial.jpg"
        alt="BK Arena Kigali Exterior"
        className="w-full h-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/65 to-[#071426]/80" />
    </div>
  );

  if (!webglSupported || (use2DMapFallback && cameraStage === 'SEAT_MAP_OVERHEAD')) {
    return fallbackBackdrop;
  }

  return (
    <WebGLErrorBoundary fallback={fallbackBackdrop}>
      <div className="fixed inset-0 z-0">
        <Canvas
          shadows={!lowPerformanceMode}
          dpr={lowPerformanceMode ? [1, 1.25] : [1, 2]}
          camera={{ position: [48, 25, 64], fov: 46, near: 0.3, far: 450 }}
          gl={{ antialias: !lowPerformanceMode, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#050E1D']} />
          <fog attach="fog" args={['#050E1D', 95, 270]} />

          {/* Night Atmosphere & Arena Lighting */}
          <ambientLight intensity={0.48} color="#B8D4F8" />
          <hemisphereLight args={['#1E40AF', '#09111F', 0.65]} />
          <directionalLight
            position={[45, 70, 35]}
            intensity={1.15}
            color="#F8FAFC"
            castShadow={!lowPerformanceMode}
          />
          <directionalLight position={[-40, 35, -35]} intensity={0.55} color="#E9B94B" />
          {/* Warm interior bowl lighting */}
          <pointLight position={[0, 14, 0]} intensity={120} distance={75} color="#F5F7FA" />
          <pointLight position={[0, 8, 36]} intensity={35} distance={48} color="#E9B94B" />

          {!lowPerformanceMode && (
            <Stars radius={160} depth={45} count={1100} factor={3.2} saturation={0.2} fade speed={0.4} />
          )}

          <Suspense fallback={null}>
            <ArenaExterior
              cameraStage={cameraStage}
              activeSpaceId={activeSpaceId}
              lowPerf={lowPerformanceMode}
            />
            <ArenaStructure
              arenaConfig={arenaConfig}
              eventTitle={activeEvent?.title || 'BK ARENA KIGALI'}
              cameraStage={cameraStage}
              activeSpaceId={activeSpaceId}
              sponsors={sponsors}
              lowPerf={lowPerformanceMode}
            />
            <ArenaFloorConfig
              arenaConfig={arenaConfig}
              playCourtAnimation={playCourtAnimation}
              sponsors={sponsors}
              lowPerf={lowPerformanceMode}
            />
            <ArenaSeating3D />
            <CameraRig />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
