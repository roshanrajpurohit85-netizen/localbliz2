import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HeroDataFallbackVisual } from './LocalBizVisuals';

interface HeroIntelligence3DProps {
  className?: string;
  mode?: 'baseline' | 'projected';
}

// Pre-allocated scratch point to avoid GC inside the animation loop
const _pulsePoint = new THREE.Vector3();

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      probeCanvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const param = dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const HeroIntelligence3D: React.FC<HeroIntelligence3DProps> = ({
  className = '',
  mode = 'projected',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<'baseline' | 'projected'>(mode);
  modeRef.current = mode;

  const [fallbackActive, setFallbackActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return true;
    const probe = detectSoftwareWebGL();
    return !probe.supported;
  });

  useEffect(() => {
    if (fallbackActive) return;
    const container = containerRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setFallbackActive(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const initialW = Math.max(container.clientWidth || 420, 280);
    const initialH = Math.max(container.clientHeight || 315, 220);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x10131b, 0.042);

    // Studio IBL reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, initialW / initialH, 0.1, 100);
    camera.position.set(5.35, 4.1, 6.15);
    camera.lookAt(0, 0.32, 0);

    // Balanced warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b0f17, 0.68);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.05);
    keyLight.position.set(5.5, 8.5, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x13b8a6, 1.35);
    fillLight.position.set(-6, 3.2, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xb9a0f5, 2.1, 16);
    rimLight.position.set(3.2, 3.8, -3.4);
    scene.add(rimLight);

    // Master architectural sculpture
    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // Materials with varied PBR roughness/metalness contrast
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x131926,
      metalness: 0.78,
      roughness: 0.28,
    });
    const deepNavyMat = new THREE.MeshStandardMaterial({
      color: 0x1a253b,
      metalness: 0.56,
      roughness: 0.42,
    });
    const tealGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x13b8a6,
      emissive: 0x0b524b,
      emissiveIntensity: 0.36,
      metalness: 0.1,
      roughness: 0.14,
      transmission: isSoftwareGl ? 0 : 0.48,
      transparent: true,
      opacity: isSoftwareGl ? 0.68 : 0.88,
      thickness: 0.6,
      ior: 1.48,
      clearcoat: 1.0,
    });
    const lavenderGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xb9a0f5,
      emissive: 0x3b2c68,
      emissiveIntensity: 0.28,
      metalness: 0.14,
      roughness: 0.2,
      transparent: true,
      opacity: 0.78,
    });
    const amberAccentMat = new THREE.MeshStandardMaterial({
      color: 0xe7a85c,
      emissive: 0x7c4e18,
      emissiveIntensity: 0.32,
      metalness: 0.62,
      roughness: 0.25,
    });
    const edgeLineMat = new THREE.LineBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.4,
    });

    const addBoxWithRim = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      withRim = false
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      sculpture.add(mesh);
      if (withRim) {
        const edges = new THREE.EdgesGeometry(geo);
        const line = new THREE.LineSegments(edges, edgeLineMat);
        line.position.copy(mesh.position);
        sculpture.add(line);
      }
      return mesh;
    };

    // Stepped obsidian base plinth (offset cleanly in Y to avoid Z-fighting)
    addBoxWithRim(4.45, 0.24, 3.65, 0, -1.26, 0, obsidianMat, true);
    addBoxWithRim(3.15, 0.22, 2.52, -0.08, -0.99, 0.04, deepNavyMat);

    // Grounded subtle radial shadow plane underneath plinth
    const contactGeo = new THREE.CircleGeometry(2.85, 32);
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x05070c,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -1.41;
    sculpture.add(contactPlane);

    // Three analytical columns: Business Finances, Local Market Grid, Action Synthesis
    addBoxWithRim(0.92, 1.45, 0.92, -1.22, -0.15, 0.38, obsidianMat, true);
    addBoxWithRim(1.06, 2.45, 1.06, 0.02, 0.35, -0.18, deepNavyMat, true);
    const rightPillar = addBoxWithRim(0.86, 1.75, 0.86, 1.32, 0.0, 0.26, obsidianMat, true);

    // Central synthesis glass crown (responds to Baseline vs What-If Scenario mode)
    const coreCrown = addBoxWithRim(0.76, 0.52, 0.76, 0.02, 1.88, -0.18, tealGlassMat, true);

    // Frosted data planes (Finance ledger -> Market layers)
    const leftPlane = addBoxWithRim(1.15, 0.68, 0.06, -1.78, 0.55, 0.88, tealGlassMat, true);
    leftPlane.rotation.y = 0.32;

    const rightPlane = addBoxWithRim(1.18, 0.72, 0.06, 1.65, 1.15, -0.78, lavenderGlassMat);
    rightPlane.rotation.y = -0.38;

    const amberNode = addBoxWithRim(0.36, 0.36, 0.36, 1.34, 1.24, 0.32, amberAccentMat);

    // Sweeping Catmull-Rom intelligence conduit
    const curve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.75, 0.22, 0.82),
      new THREE.Vector3(-0.95, 0.52, 0.45),
      new THREE.Vector3(0.02, 1.12, -0.15),
      new THREE.Vector3(1.18, 0.98, -0.45),
      new THREE.Vector3(1.88, 1.32, -0.75),
    ]);
    const tubeGeo1 = new THREE.TubeGeometry(curve1, 44, 0.032, 10, false);
    sculpture.add(new THREE.Mesh(tubeGeo1, tealGlassMat));

    const curve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.22, -0.6, 0.95),
      new THREE.Vector3(-0.35, -0.22, 1.12),
      new THREE.Vector3(0.62, 0.28, 0.72),
      new THREE.Vector3(1.32, 0.88, 0.28),
    ]);
    const tubeGeo2 = new THREE.TubeGeometry(curve2, 32, 0.024, 8, false);
    sculpture.add(new THREE.Mesh(tubeGeo2, amberAccentMat));

    const pulseSphereGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const pulseSphere = new THREE.Mesh(pulseSphereGeo, tealGlassMat);
    sculpture.add(pulseSphere);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetRotX = 0;
    let targetRotY = -0.18;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = -0.18 + nx * 0.22;
      targetRotX = -ny * 0.1;
    };
    const handlePointerLeave = () => {
      targetRotY = -0.18;
      targetRotX = 0;
    };
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !renderer) return;
      const w = Math.max(entry.contentRect.width, 240);
      const h = Math.max(entry.contentRect.height, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      if (disposed || !renderer) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed || !renderer) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const t = clock.getElapsedTime();

      if (isVisible) {
        const isProjected = modeRef.current === 'projected';
        const crownBaseY = isProjected ? 1.98 : 1.72;
        const pillarScaleY = isProjected ? 1.08 : 0.94;

        sculpture.rotation.y = THREE.MathUtils.damp(
          sculpture.rotation.y,
          targetRotY + Math.sin(t * 0.28) * 0.08,
          4,
          delta
        );
        sculpture.rotation.x = THREE.MathUtils.damp(sculpture.rotation.x, targetRotX, 4, delta);

        coreCrown.position.y = THREE.MathUtils.damp(
          coreCrown.position.y,
          crownBaseY + Math.sin(t * 1.1) * 0.055,
          5,
          delta
        );
        rightPillar.scale.y = THREE.MathUtils.damp(rightPillar.scale.y, pillarScaleY, 4, delta);
        amberNode.position.y = 1.24 + Math.cos(t * 1.25) * 0.05;
        leftPlane.position.y = 0.55 + Math.sin(t * 0.9 + 1.0) * 0.04;
        rightPlane.position.y = 1.15 + Math.cos(t * 0.95) * 0.04;

        const speed = isProjected ? 0.19 : 0.12;
        const u = (t * speed) % 1;
        curve1.getPointAt(u, _pulsePoint);
        pulseSphere.position.copy(_pulsePoint);

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io.disconnect();
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      envRT.dispose();
      renderer?.dispose();
    };
  }, [fallbackActive]);

  if (fallbackActive) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${className}`}>
        <HeroDataFallbackVisual className="max-w-[440px]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[280px] sm:min-h-[315px] cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D business intelligence architecture visual"
    />
  );
};

export default HeroIntelligence3D;
