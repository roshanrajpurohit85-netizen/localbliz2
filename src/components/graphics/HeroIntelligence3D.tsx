import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { HeroDataFallbackVisual } from './LocalBizVisuals';

interface HeroIntelligence3DProps {
  className?: string;
  mode?: 'baseline' | 'projected';
}

// Pre-allocated scratch objects to avoid GC inside animation and setup loops
const _pulsePoint = new THREE.Vector3();
const _pulsePoint2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const NODE_PALETTE = [0x13b8a6, 0x5eead4, 0xb9a0f5, 0xe7a85c, 0x94a3b8];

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

/**
 * Chamfered architectural rounded slab centred on its local origin.
 * Dimensions correspond to world width (X), height (Y), depth (Z).
 */
function createBevelledSlab(
  w: number,
  h: number,
  d: number,
  isSoftwareGl: boolean,
  radiusRatio = 0.14
): THREE.BufferGeometry {
  const minDim = Math.min(w, h, d);
  const bevel = Math.min(0.055, minDim * 0.11);
  const innerW = Math.max(0.02, w - bevel * 2);
  const innerD = Math.max(0.02, d - bevel * 2);
  const innerH = Math.max(0.015, h - bevel * 2);
  const r = Math.min(innerW * 0.42, innerD * 0.42, Math.max(0.01, Math.min(w, d) * radiusRatio));

  const hw = innerW / 2;
  const hd = innerD / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: isSoftwareGl ? 1 : 2,
    curveSegments: isSoftwareGl ? 2 : 5,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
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

    const initialW = Math.max(container.clientWidth || 480, 280);
    const initialH = Math.max(container.clientHeight || 360, 240);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x10131b, 0.04);

    // Studio IBL reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, initialW / initialH, 0.1, 100);
    camera.position.set(5.45, 4.15, 6.25);
    camera.lookAt(0, 0.3, 0);

    // Balanced warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b0f17, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.95);
    keyLight.position.set(5.5, 8.5, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x13b8a6, 1.25);
    fillLight.position.set(-6, 3.2, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xb9a0f5, 2.0, 16);
    rimLight.position.set(3.2, 3.8, -3.4);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const warmStrip = new THREE.RectAreaLight(0xfff3e0, 1.35, 3.6, 0.9);
      warmStrip.position.set(3.8, 5.2, 3.0);
      warmStrip.lookAt(0, 0.4, 0);
      scene.add(warmStrip);

      const coolStrip = new THREE.RectAreaLight(0x13b8a6, 1.1, 3.4, 0.8);
      coolStrip.position.set(-4.2, 2.6, 2.8);
      coolStrip.lookAt(0, 0.4, 0);
      scene.add(coolStrip);
    }

    // Master architectural sculpture
    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // Varied PBR materials for crisp studio specular separation
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x121824,
      metalness: 0.82,
      roughness: 0.24,
    });
    const deepNavyMat = new THREE.MeshStandardMaterial({
      color: 0x1a263d,
      metalness: 0.58,
      roughness: 0.36,
    });
    const satinSlateMat = new THREE.MeshStandardMaterial({
      color: 0x22304a,
      metalness: 0.48,
      roughness: 0.44,
    });
    const tealGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x13b8a6,
      emissive: 0x0b524b,
      emissiveIntensity: 0.34,
      metalness: 0.1,
      roughness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.46,
      transparent: true,
      opacity: isSoftwareGl ? 0.7 : 0.88,
      thickness: 0.55,
      ior: 1.48,
      clearcoat: 1.0,
    });
    const lavenderGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xb9a0f5,
      emissive: 0x3b2c68,
      emissiveIntensity: 0.26,
      metalness: 0.14,
      roughness: 0.18,
      transparent: true,
      opacity: 0.76,
    });
    const amberAccentMat = new THREE.MeshStandardMaterial({
      color: 0xe7a85c,
      emissive: 0x7c4e18,
      emissiveIntensity: 0.3,
      metalness: 0.68,
      roughness: 0.22,
    });
    const tealEdgeMat = new THREE.LineBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.34,
    });
    const subtleEdgeMat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.22,
    });

    const addSlabWithRim = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      rim: 'none' | 'teal' | 'subtle' = 'none'
    ) => {
      const geo = createBevelledSlab(w, h, d, isSoftwareGl);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (rim !== 'none') {
        const edges = new THREE.EdgesGeometry(geo, 24);
        const line = new THREE.LineSegments(edges, rim === 'teal' ? tealEdgeMat : subtleEdgeMat);
        // Attach rim as child of mesh so scaling/rotation stays permanently locked
        mesh.add(line);
      }
      sculpture.add(mesh);
      return mesh;
    };

    // Stepped obsidian base plinth
    addSlabWithRim(4.5, 0.22, 3.7, 0, -1.26, 0, obsidianMat, 'subtle');
    addSlabWithRim(3.2, 0.2, 2.55, -0.06, -1.01, 0.04, deepNavyMat, 'subtle');

    // Subtle concentric calibration rings beneath plinth
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x13b8a6,
      transparent: true,
      opacity: 0.16,
    });
    [2.55, 3.35].forEach((rad) => {
      const ringGeo = new THREE.RingGeometry(rad - 0.008, rad, 64);
      const ringEdges = new THREE.EdgesGeometry(ringGeo);
      ringGeo.dispose();
      const ring = new THREE.LineSegments(ringEdges, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -1.39;
      sculpture.add(ring);
    });

    // Grounded subtle radial shadow disc
    const contactGeo = new THREE.CircleGeometry(2.95, 36);
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x05070c,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -1.42;
    sculpture.add(contactPlane);

    // Three analytical columns: Business Finances, Local Market Grid, Projected Outcome
    addSlabWithRim(0.92, 1.48, 0.92, -1.24, -0.14, 0.36, obsidianMat, 'subtle');
    addSlabWithRim(1.06, 2.42, 1.06, 0.02, 0.34, -0.18, deepNavyMat, 'teal');

    // Right pillar anchored visually near its base by adjusting y with scale in tick
    const rightBaseH = 1.72;
    const rightBottomY = -0.9;
    const rightPillar = addSlabWithRim(
      0.88,
      rightBaseH,
      0.88,
      1.32,
      rightBottomY + rightBaseH / 2,
      0.26,
      satinSlateMat,
      'teal'
    );

    // Central synthesis glass crown
    const coreCrown = addSlabWithRim(0.76, 0.5, 0.76, 0.02, 1.88, -0.18, tealGlassMat, 'teal');

    // Thin bevelled data planes
    const leftPlane = addSlabWithRim(1.16, 0.66, 0.06, -1.8, 0.56, 0.88, tealGlassMat, 'teal');
    leftPlane.rotation.y = 0.32;

    const rightPlane = addSlabWithRim(1.18, 0.7, 0.06, 1.66, 1.16, -0.78, lavenderGlassMat, 'none');
    rightPlane.rotation.y = -0.38;

    const amberNode = addSlabWithRim(0.36, 0.36, 0.36, 1.32, 1.28, 0.28, amberAccentMat, 'none');

    // Sweeping Catmull-Rom intelligence conduits
    const curve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.76, 0.24, 0.82),
      new THREE.Vector3(-0.96, 0.54, 0.44),
      new THREE.Vector3(0.02, 1.14, -0.16),
      new THREE.Vector3(1.18, 0.98, -0.46),
      new THREE.Vector3(1.88, 1.34, -0.76),
    ]);
    const tubeGeo1 = new THREE.TubeGeometry(curve1, 44, 0.028, 10, false);
    sculpture.add(new THREE.Mesh(tubeGeo1, tealGlassMat));

    const curve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.24, -0.58, 0.92),
      new THREE.Vector3(-0.36, -0.2, 1.1),
      new THREE.Vector3(0.62, 0.3, 0.7),
      new THREE.Vector3(1.32, 0.92, 0.26),
    ]);
    const tubeGeo2 = new THREE.TubeGeometry(curve2, 32, 0.022, 8, false);
    sculpture.add(new THREE.Mesh(tubeGeo2, amberAccentMat));

    const pulseSphereGeo = new THREE.SphereGeometry(0.075, 16, 16);
    const pulseSphere = new THREE.Mesh(pulseSphereGeo, tealGlassMat);
    sculpture.add(pulseSphere);

    const pulseSphere2 = new THREE.Mesh(pulseSphereGeo, amberAccentMat);
    sculpture.add(pulseSphere2);

    // 48 delicate floating instanced data nodes (deterministic golden-angle spiral)
    const nodeCount = 48;
    const nodeGeo = new THREE.OctahedronGeometry(0.036, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.45,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const goldenAngle = 2.399963229728653;
    for (let i = 0; i < nodeCount; i++) {
      const ratio = i / nodeCount;
      const angle = i * goldenAngle;
      const radius = 1.9 + (i % 7) * 0.24 + ratio * 0.35;
      const y = -0.75 + ratio * 3.15 + Math.sin(i * 1.7) * 0.22;
      _dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const scale = 0.65 + (i % 5) * 0.2;
      _dummy.scale.setScalar(scale);
      _dummy.rotation.set(i * 0.5, i * 0.8, 0);
      _dummy.updateMatrix();
      instancedNodes.setMatrixAt(i, _dummy.matrix);
      _color.setHex(NODE_PALETTE[i % NODE_PALETTE.length]);
      instancedNodes.setColorAt(i, _color);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;
    instancedNodes.computeBoundingSphere();
    sculpture.add(instancedNodes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetRotX = 0;
    let targetRotY = -0.2;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = -0.2 + nx * 0.22;
      targetRotX = -ny * 0.09;
    };
    const handlePointerLeave = () => {
      targetRotY = -0.2;
      targetRotX = 0;
    };
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    let isVisible = true;
    let isTabActive = !document.hidden;
    const handleVisibility = () => {
      isTabActive = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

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

      if (isVisible && isTabActive) {
        const isProjected = modeRef.current === 'projected';
        const crownBaseY = isProjected ? 2.02 : 1.72;
        const pillarTargetScaleY = isProjected ? 1.18 : 0.84;

        sculpture.rotation.y = THREE.MathUtils.damp(
          sculpture.rotation.y,
          targetRotY + Math.sin(t * 0.24) * 0.08,
          3.8,
          delta
        );
        sculpture.rotation.x = THREE.MathUtils.damp(sculpture.rotation.x, targetRotX, 3.8, delta);

        coreCrown.position.y = THREE.MathUtils.damp(
          coreCrown.position.y,
          crownBaseY + Math.sin(t * 1.05) * 0.05,
          4.5,
          delta
        );

        rightPillar.scale.y = THREE.MathUtils.damp(rightPillar.scale.y, pillarTargetScaleY, 4.2, delta);
        rightPillar.position.y = rightBottomY + (rightBaseH * rightPillar.scale.y) / 2;

        const amberBaseY = rightBottomY + rightBaseH * rightPillar.scale.y + 0.34;
        amberNode.position.y = THREE.MathUtils.damp(
          amberNode.position.y,
          amberBaseY + Math.cos(t * 1.2) * 0.045,
          4.5,
          delta
        );
        amberNode.rotation.y += delta * 0.35;

        leftPlane.position.y = 0.56 + Math.sin(t * 0.85 + 1.0) * 0.038;
        rightPlane.position.y = 1.16 + Math.cos(t * 0.9) * 0.038;
        instancedNodes.rotation.y += delta * (isProjected ? 0.09 : 0.05);

        const speed = isProjected ? 0.18 : 0.11;
        curve1.getPointAt((t * speed) % 1, _pulsePoint);
        pulseSphere.position.copy(_pulsePoint);

        curve2.getPointAt(((t * speed * 0.82) + 0.45) % 1, _pulsePoint2);
        pulseSphere2.position.copy(_pulsePoint2);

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
      document.removeEventListener('visibilitychange', handleVisibility);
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
        <HeroDataFallbackVisual className="max-w-[460px]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[290px] sm:min-h-[360px] cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D business intelligence architecture visual"
    />
  );
};

export default HeroIntelligence3D;
