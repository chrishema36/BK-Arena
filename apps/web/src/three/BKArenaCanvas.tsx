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
    seatMap,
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

  const isInteractive3D = cameraStage !== 'HERO_AERIAL';

  return (
    <WebGLErrorBoundary fallback={fallbackBackdrop}>
      <div
        className="fixed inset-0 z-0"
        style={{ touchAction: isInteractive3D ? 'none' : 'pan-y' }}
      >
        <Canvas
          shadows={!lowPerformanceMode}
          dpr={lowPerformanceMode ? [1, 1.25] : [1, 2]}
          camera={{ position: [48, 25, 64], fov: 46, near: 0.2, far: 450 }}
          gl={{ antialias: !lowPerformanceMode, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#050A14']} />
          <fog attach="fog" args={['#050A14', 105, 290]} />

          {/* Night Atmosphere & Luxury Arena Studio Lighting */}
          <ambientLight intensity={0.44} color="#C4D7F2" />
          <hemisphereLight args={['#3B82F6', '#0A101C', 0.65]} />
          <directionalLight
            position={[40, 72, 30]}
            intensity={1.25}
            color="#FFFDF8"
            castShadow={!lowPerformanceMode}
          />
          <directionalLight position={[-42, 42, -32]} intensity={0.62} color="#E9B94B" />

          {/* Focused Court Key Lighting */}
          <pointLight position={[0, 16, 0]} intensity={145} distance={85} color="#FFF8EB" />
          {/* Warm Copper-Gold VIP Gallery Perimeter Glow */}
          <pointLight position={[0, 9.5, -24]} intensity={28} distance={36} color="#F5B36A" />
          <pointLight position={[0, 9.5, 24]} intensity={28} distance={36} color="#F5B36A" />

          {!lowPerformanceMode && (
            <Stars radius={165} depth={45} count={1100} factor={3.2} saturation={0.2} fade speed={0.4} />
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
              seatMap={seatMap}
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
