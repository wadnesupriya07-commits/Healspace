import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Maximize2,
  Minimize2,
  RotateCw,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { NatureEnvironment } from '../types';
import { soundEngine } from '../utils/soundEngine';

interface Panorama360ViewerProps {
  environment: NatureEnvironment;
  environments?: NatureEnvironment[];
  onSelectEnvironment?: (env: NatureEnvironment) => void;
  isFullscreenOverlay?: boolean;
  onExit?: () => void;
  showBreathingGuide?: boolean;
  headlineQuote?: string;
}

export const Panorama360Viewer: React.FC<Panorama360ViewerProps> = ({
  environment,
  environments,
  onSelectEnvironment,
  isFullscreenOverlay = false,
  onExit,
  showBreathingGuide = true,
  headlineQuote,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [audioOn, setAudioOn] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [vrMode, setVrMode] = useState(false);
  const [sunMood, setSunMood] = useState<'sunrise' | 'sunset'>('sunrise');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [breathOpen, setBreathOpen] = useState(showBreathingGuide);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [breathSec, setBreathSec] = useState(4);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    autoRotate: true,
    vrMode: false,
    sunMood: 'sunrise' as 'sunrise' | 'sunset',
    gyroEnabled: false,
    lon: 180,
    lat: 2,
    targetLon: 180,
    targetLat: 2,
    isDragging: false,
    startX: 0,
    startY: 0,
    startLon: 180,
    startLat: 2,
  });

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.vrMode = vrMode;
  }, [vrMode]);

  useEffect(() => {
    stateRef.current.sunMood = sunMood;
  }, [sunMood]);

  useEffect(() => {
    stateRef.current.gyroEnabled = gyroEnabled;
  }, [gyroEnabled]);

  // Breathing timer
  useEffect(() => {
    if (!breathOpen) return;
    const cycle: Array<{ label: 'Inhale' | 'Hold' | 'Exhale' | 'Rest'; sec: number }> = [
      { label: 'Inhale', sec: 4 },
      { label: 'Hold', sec: 4 },
      { label: 'Exhale', sec: 6 },
      { label: 'Rest', sec: 2 },
    ];
    let idx = 0;
    let rem = cycle[0].sec;
    setBreathPhase(cycle[0].label);
    setBreathSec(rem);
    const id = window.setInterval(() => {
      rem -= 1;
      if (rem <= 0) {
        idx = (idx + 1) % cycle.length;
        rem = cycle[idx].sec;
        setBreathPhase(cycle[idx].label);
      }
      setBreathSec(rem);
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathOpen]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      if (audioOn) soundEngine.stop();
    };
  }, [audioOn]);

  // Switch audio preset smoothly when environment changes while audio is active
  useEffect(() => {
    if (audioOn) {
      soundEngine.startPreset(environment.soundPreset);
    }
  }, [environment.id]);

  // Three.js WebGL 360° Panorama Engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(environment.fogColor, 0.0045);

    const camera = new THREE.PerspectiveCamera(
      70,
      (mount.clientWidth || 800) / (mount.clientHeight || 500),
      0.1,
      200
    );
    camera.position.set(0, 0, 0);

    // Build seamless mirrored equirectangular panorama texture onto inverted sphere
    const domeGeo = new THREE.SphereGeometry(60, 64, 40);
    domeGeo.scale(-1, 1, 1);

    const panoCanvas = document.createElement('canvas');
    panoCanvas.width = 2048;
    panoCanvas.height = 1024;
    const pCtx = panoCanvas.getContext('2d')!;
    const skyGrad = pCtx.createLinearGradient(0, 0, 0, 1024);
    skyGrad.addColorStop(0, environment.skyTint);
    skyGrad.addColorStop(0.5, environment.fogColor);
    skyGrad.addColorStop(1, '#263842');
    pCtx.fillStyle = skyGrad;
    pCtx.fillRect(0, 0, 2048, 1024);

    const domeTex = new THREE.CanvasTexture(panoCanvas);
    domeTex.colorSpace = THREE.SRGBColorSpace;
    domeTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const domeMat = new THREE.MeshBasicMaterial({ map: domeTex });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    scene.add(domeMesh);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = environment.image;
    img.onload = () => {
      // Paint zenith sky blend, mirrored 360 horizontal wrap, and soft nadir blend
      const bandTop = 180;
      const bandH = 660;
      pCtx.drawImage(img, 0, bandTop, 1024, bandH);
      pCtx.save();
      pCtx.translate(2048, 0);
      pCtx.scale(-1, 1);
      pCtx.drawImage(img, 0, bandTop, 1024, bandH);
      pCtx.restore();

      const topFade = pCtx.createLinearGradient(0, 0, 0, bandTop + 90);
      topFade.addColorStop(0, environment.skyTint);
      topFade.addColorStop(0.6, environment.skyTint);
      topFade.addColorStop(1, 'rgba(255,255,255,0)');
      pCtx.fillStyle = topFade;
      pCtx.fillRect(0, 0, 2048, bandTop + 90);

      const bottomFade = pCtx.createLinearGradient(0, bandTop + bandH - 90, 0, 1024);
      bottomFade.addColorStop(0, 'rgba(30,45,54,0)');
      bottomFade.addColorStop(0.45, 'rgba(30,45,54,0.85)');
      bottomFade.addColorStop(1, '#1D2D36');
      pCtx.fillStyle = bottomFade;
      pCtx.fillRect(0, bandTop + bandH - 90, 2048, 1024 - (bandTop + bandH - 90));

      domeTex.needsUpdate = true;
    };

    // Floating nature particles (fireflies / leaves / rain / mist)
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 10 + Math.random() * 26;
      pPositions[i * 3] = Math.cos(angle) * radius;
      pPositions[i * 3 + 1] = (Math.random() - 0.3) * 16;
      pPositions[i * 3 + 2] = Math.sin(angle) * radius;
      pSpeeds[i] = 0.25 + Math.random() * 0.65;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      size: environment.particleType === 'rain' ? 0.16 : 0.28,
      color:
        environment.particleType === 'fireflies'
          ? 0xf7e5a3
          : environment.particleType === 'leaves'
            ? 0xa4d4bd
            : 0xe6f2f8,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Subtle gliding birds in distant sky
    const birdsGroup = new THREE.Group();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x26323a, side: THREE.DoubleSide });
    const birdGeo = new THREE.BufferGeometry();
    birdGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          -0.6, 0.1, 0,
          0, 0, 0.15,
          0, 0, -0.15,
          0.6, 0.1, 0,
          0, 0, -0.15,
          0, 0, 0.15,
        ]),
        3
      )
    );
    const birds: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const bird = new THREE.Mesh(birdGeo, birdMat);
      const a = (i / 6) * Math.PI * 2;
      bird.position.set(Math.cos(a) * 32, 7 + (i % 3) * 2.2, Math.sin(a) * 32);
      bird.userData = { angle: a, radius: 28 + i * 1.5, speed: 0.05 + i * 0.008 };
      birds.push(bird);
      birdsGroup.add(bird);
    }
    scene.add(birdsGroup);

    // Pre-allocated look target vector
    const _lookTarget = new THREE.Vector3();
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const canvasEl = renderer.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    canvasEl.addEventListener('webglcontextlost', onLost);

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.isDragging = true;
      stateRef.current.startX = e.clientX;
      stateRef.current.startY = e.clientY;
      stateRef.current.startLon = stateRef.current.targetLon;
      stateRef.current.startLat = stateRef.current.targetLat;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.isDragging) return;
      stateRef.current.targetLon =
        stateRef.current.startLon + (stateRef.current.startX - e.clientX) * 0.16;
      stateRef.current.targetLat = THREE.MathUtils.clamp(
        stateRef.current.startLat + (e.clientY - stateRef.current.startY) * 0.14,
        -45,
        45
      );
    };
    const onPointerUp = () => {
      stateRef.current.isDragging = false;
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      if (!stateRef.current.gyroEnabled || ev.alpha == null || ev.beta == null) return;
      stateRef.current.targetLon = 360 - ev.alpha;
      stateRef.current.targetLat = THREE.MathUtils.clamp(ev.beta - 65, -45, 45);
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (stateRef.current.autoRotate && !stateRef.current.isDragging && !stateRef.current.gyroEnabled) {
        stateRef.current.targetLon += delta * 3.2;
      }

      stateRef.current.lon = THREE.MathUtils.damp(
        stateRef.current.lon,
        stateRef.current.targetLon,
        6,
        delta
      );
      stateRef.current.lat = THREE.MathUtils.damp(
        stateRef.current.lat,
        stateRef.current.targetLat,
        6,
        delta
      );

      const phi = THREE.MathUtils.degToRad(90 - stateRef.current.lat);
      const theta = THREE.MathUtils.degToRad(stateRef.current.lon);
      _lookTarget.set(
        50 * Math.sin(phi) * Math.cos(theta),
        50 * Math.cos(phi),
        50 * Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(_lookTarget);

      // Animate lighting mood (sunrise vs golden sunset)
      const targetExposure = stateRef.current.sunMood === 'sunset' ? 0.92 : 1.08;
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        targetExposure,
        4,
        delta
      );
      domeMat.color.setHex(stateRef.current.sunMood === 'sunset' ? 0xf2d3c4 : 0xffffff);

      // Animate gentle particles
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i);
        if (environment.particleType === 'rain') {
          y -= delta * 5.2 * pSpeeds[i];
          if (y < -6) y = 10;
        } else if (environment.particleType === 'leaves') {
          y -= delta * 0.45 * pSpeeds[i];
          if (y < -5) y = 9;
        } else {
          y += Math.sin(elapsed * pSpeeds[i] + i) * delta * 0.35;
        }
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      // Animate birds
      for (const b of birds) {
        b.userData.angle += delta * b.userData.speed;
        const a = b.userData.angle as number;
        const r = b.userData.radius as number;
        b.position.x = Math.cos(a) * r;
        b.position.z = Math.sin(a) * r;
        b.rotation.y = -a;
        b.scale.y = 0.8 + Math.sin(elapsed * 5 + a) * 0.35;
      }

      const w = mount?.clientWidth || 800;
      const h = mount?.clientHeight || 500;
      if (stateRef.current.vrMode) {
        renderer.setScissorTest(true);
        camera.aspect = w / 2 / h;
        camera.updateProjectionMatrix();

        renderer.setViewport(0, 0, w / 2, h);
        renderer.setScissor(0, 0, w / 2, h);
        renderer.render(scene, camera);

        renderer.setViewport(w / 2, 0, w / 2, h);
        renderer.setScissor(w / 2, 0, w / 2, h);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      } else {
        if (Math.abs(camera.aspect - w / h) > 0.01) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setViewport(0, 0, w, h);
        }
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvasEl.removeEventListener('webglcontextlost', onLost);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', onResize);
      domeGeo.dispose();
      domeMat.dispose();
      domeTex.dispose();
      pGeo.dispose();
      pMat.dispose();
      birdGeo.dispose();
      birdMat.dispose();
      renderer.dispose();
    };
  }, [environment.id]);

  const toggleGyro = async () => {
    const devOrientation = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (!gyroEnabled && typeof devOrientation.requestPermission === 'function') {
      try {
        const res = await devOrientation.requestPermission();
        if (res !== 'granted') return;
      } catch {
        return;
      }
    }
    setGyroEnabled((v) => !v);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const toggleAudio = () => {
    if (audioOn) {
      soundEngine.stop();
      setAudioOn(false);
    } else {
      soundEngine.startPreset(environment.soundPreset);
      setAudioOn(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#19252D] text-white select-none ${
        isFullscreenOverlay ? 'fixed inset-0 z-50' : 'w-full h-[76vh] min-h-[520px] rounded-3xl'
      }`}
    >
      {/* Isolated WebGL Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <img
          src={environment.image}
          alt={environment.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Top minimal header overlay (solid translucent, no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex items-start justify-between gap-4">
        <div className="pointer-events-auto px-4 py-2.5 rounded-2xl bg-[#162028]/85 border border-white/15 max-w-md">
          <p className="text-[11px] text-[#A8D5C7]">{environment.category} · 360° Interactive Sanctuary</p>
          <h2 className="font-display text-lg sm:text-xl font-medium text-white leading-tight mt-0.5">
            {environment.title}
          </h2>
          {headlineQuote && <p className="text-xs text-white/80 mt-1">{headlineQuote}</p>}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setBreathOpen((b) => !b)}
            className="px-3.5 py-2 rounded-xl bg-[#162028]/85 hover:bg-[#1E2C36] border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wind className="w-3.5 h-3.5 text-[#9CCFC0]" />
            <span>{breathOpen ? 'Hide Breath' : 'Breathing Circle'}</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                if (audioOn) soundEngine.stop();
                onExit();
              }}
              aria-label="Exit immersive sanctuary"
              className="px-3.5 py-2 rounded-xl bg-[#162028]/90 hover:bg-[#243440] border border-white/20 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              <span>Exit</span>
            </button>
          )}
        </div>
      </div>

      {/* Gentle Breathing Circle Overlay */}
      {breathOpen && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div
            className={`w-40 h-40 rounded-full border border-white/45 bg-[#162028]/45 flex flex-col items-center justify-center text-center transition-transform duration-[4000ms] ease-in-out ${
              breathPhase === 'Inhale' || breathPhase === 'Hold' ? 'scale-115' : 'scale-90'
            }`}
          >
            <span className="text-xs tracking-wide text-white/85">{breathPhase}</span>
            <span className="font-mono text-2xl tabular-nums text-white mt-0.5">{breathSec}</span>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94vw)] flex flex-col items-center">
        <button
          onClick={() => setControlsCollapsed((c) => !c)}
          className="mb-1.5 px-3 py-1 rounded-t-xl bg-[#162028]/88 border border-white/15 text-[11px] text-white/85 inline-flex items-center gap-1"
        >
          {controlsCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{controlsCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
        </button>

        {!controlsCollapsed && (
          <div className="w-full rounded-2xl bg-[#162028]/90 border border-white/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleAudio}
                className={`px-3 py-2 rounded-xl border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  audioOn
                    ? 'bg-[#2D7A67] border-[#429B85] text-white'
                    : 'bg-white/10 border-white/15 text-white/90 hover:bg-white/15'
                }`}
              >
                {audioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{audioOn ? 'Nature Audio On' : 'Nature Audio'}</span>
              </button>

              <button
                onClick={() => setSunMood((m) => (m === 'sunrise' ? 'sunset' : 'sunrise'))}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {sunMood === 'sunrise' ? <Sun className="w-3.5 h-3.5 text-[#F6D38A]" /> : <Sunset className="w-3.5 h-3.5 text-[#F0A882]" />}
                <span>{sunMood === 'sunrise' ? 'Golden Sunrise' : 'Soft Sunset'}</span>
              </button>

              <button
                onClick={() => setAutoRotate((r) => !r)}
                className={`px-3 py-2 rounded-xl border inline-flex items-center gap-1.5 whitespace-nowrap ${
                  autoRotate ? 'bg-[#6D5BA3] border-[#8B7BC7] text-white' : 'bg-white/10 border-white/15 text-white/90'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{autoRotate ? 'Slow Drift On' : 'Manual Look'}</span>
              </button>

              <button
                onClick={toggleGyro}
                className={`px-3 py-2 rounded-xl border inline-flex items-center gap-1.5 whitespace-nowrap ${
                  gyroEnabled ? 'bg-[#3B82A6] border-[#61A5C7] text-white' : 'bg-white/10 border-white/15 text-white/90'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Gyroscope</span>
              </button>

              <button
                onClick={() => setVrMode((v) => !v)}
                className={`px-3 py-2 rounded-xl border inline-flex items-center gap-1.5 whitespace-nowrap ${
                  vrMode ? 'bg-[#6D5BA3] border-[#8B7BC7] text-white' : 'bg-white/10 border-white/15 text-white/90'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>VR Split</span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>Fullscreen</span>
              </button>
            </div>

            {environments && onSelectEnvironment && (
              <select
                aria-label="Switch 360 nature environment"
                value={environment.id}
                onChange={(e) => {
                  const next = environments.find((env) => env.id === e.target.value);
                  if (next) onSelectEnvironment(next);
                }}
                className="px-3 py-2 rounded-xl bg-[#22313B] border border-white/20 text-xs text-white focus:outline-none"
              >
                {environments.map((env) => (
                  <option key={env.id} value={env.id}>
                    {env.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
