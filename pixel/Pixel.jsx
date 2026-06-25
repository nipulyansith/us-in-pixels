import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useCursor } from "@react-three/drei";
import * as THREE from "three";

const ANIMATIONS = new Set(["idle", "wave", "walk", "happy", "love"]);

function dampRotation(ref, targetX, targetY, targetZ, delta, speed = 7) {
  if (!ref.current) return;

  ref.current.rotation.x = THREE.MathUtils.damp(
    ref.current.rotation.x,
    targetX,
    speed,
    delta
  );
  ref.current.rotation.y = THREE.MathUtils.damp(
    ref.current.rotation.y,
    targetY,
    speed,
    delta
  );
  ref.current.rotation.z = THREE.MathUtils.damp(
    ref.current.rotation.z,
    targetZ,
    speed,
    delta
  );
}

/**
 * Capsule built from a cylinder + two sphere caps.
 * Avoids THREE.CapsuleGeometry so it works across three.js versions.
 */
function Capsule({
  radiusTop = 0.08,
  radiusBottom,
  length = 0.2,
  segments = 28,
  material,
  ...props
}) {
  const rb = radiusBottom ?? radiusTop;

  return (
    <group {...props}>
      <mesh material={material} castShadow receiveShadow>
        <cylinderGeometry args={[radiusTop, rb, length, segments]} />
      </mesh>
      <mesh material={material} position={[0, length / 2, 0]} castShadow>
        <sphereGeometry args={[radiusTop, segments, 16]} />
      </mesh>
      <mesh material={material} position={[0, -length / 2, 0]} castShadow>
        <sphereGeometry args={[rb, segments, 16]} />
      </mesh>
    </group>
  );
}

/**
 * Small procedural puffy heart:
 * - Two spheres for the lobes
 * - One rounded diamond for the lower body
 */
function PrimitiveHeart({ material, haloMaterial, withHalo = true }) {
  return (
    <group>
      {withHalo && haloMaterial && (
        <mesh material={haloMaterial} scale={[1.7, 1.45, 0.25]}>
          <sphereGeometry args={[0.16, 32, 16]} />
        </mesh>
      )}

      <RoundedBox
        args={[0.22, 0.22, 0.075]}
        radius={0.05}
        smoothness={8}
        position={[0, -0.045, 0]}
        rotation={[0, 0, Math.PI / 4]}
        material={material}
        castShadow
      />

      <mesh
        material={material}
        position={[-0.075, 0.055, 0.004]}
        scale={[1.05, 1, 0.62]}
        castShadow
      >
        <sphereGeometry args={[0.085, 32, 16]} />
      </mesh>

      <mesh
        material={material}
        position={[0.075, 0.055, 0.004]}
        scale={[1.05, 1, 0.62]}
        castShadow
      >
        <sphereGeometry args={[0.085, 32, 16]} />
      </mesh>
    </group>
  );
}

/**
 * Closed, smiling LED eye — an upside-down "U" arc (∩) with rounded ends.
 */
function Eye({ material, x }) {
  const r = 0.072;

  return (
    <group position={[x, 0.05, 0]}>
      <mesh material={material}>
        <torusGeometry args={[r, 0.019, 16, 28, Math.PI]} />
      </mesh>
      {/* rounded end caps */}
      <mesh material={material} position={[-r, 0, 0]}>
        <sphereGeometry args={[0.019, 16, 12]} />
      </mesh>
      <mesh material={material} position={[r, 0, 0]}>
        <sphereGeometry args={[0.019, 16, 12]} />
      </mesh>
    </group>
  );
}

/**
 * Chunky cartoon hand — large palm + thumb and three fingers.
 */
function Hand({ shell, open = false }) {
  const spread = open ? 1 : 0.35;

  return (
    <group>
      {/* palm */}
      <mesh material={shell} scale={[1, 0.92, 0.74]} castShadow receiveShadow>
        <sphereGeometry args={[0.115, 28, 18]} />
      </mesh>

      {/* three fingers */}
      {[-0.058, 0, 0.058].map((x, i) => (
        <group
          key={i}
          position={[x, -0.07, 0.015]}
          rotation={[open ? -0.15 : 0.55, 0, x * 3.2 * spread]}
        >
          <Capsule
            radiusTop={0.03}
            length={0.1}
            segments={16}
            material={shell}
            position={[0, -0.06, 0]}
          />
        </group>
      ))}

      {/* thumb */}
      <group
        position={[-0.1, -0.005, 0.03]}
        rotation={[0.1, 0, open ? 0.95 : 0.55]}
      >
        <Capsule
          radiusTop={0.034}
          length={0.085}
          segments={16}
          material={shell}
          position={[0, -0.05, 0]}
        />
      </group>
    </group>
  );
}

/**
 * Arm: short upper capsule, dark metallic elbow ring, fuller forearm, hand.
 * side: -1 left, +1 right.
 */
function Arm({ shell, darkMetal, side, armRef }) {
  return (
    <group
      ref={armRef}
      name={side < 0 ? "leftArm" : "rightArm"}
      position={[side * 0.34, 0.92, 0.02]}
      rotation={[0, 0, side < 0 ? -1.45 : 0.32]}
    >
      {/* shoulder joint */}
      <mesh material={darkMetal} castShadow>
        <sphereGeometry args={[0.072, 20, 14]} />
      </mesh>

      {/* upper arm */}
      <Capsule
        radiusTop={0.082}
        length={0.12}
        material={shell}
        position={[0, -0.12, 0]}
      />

      {/* elbow ring */}
      <mesh
        material={darkMetal}
        position={[0, -0.235, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <torusGeometry args={[0.082, 0.022, 16, 28]} />
      </mesh>

      {/* forearm — wider near the elbow */}
      <Capsule
        radiusTop={0.102}
        radiusBottom={0.088}
        length={0.17}
        material={shell}
        position={[0, -0.38, 0]}
      />

      {/* hand */}
      <group position={[0, -0.55, 0]}>
        <Hand shell={shell} open={side < 0} />
      </group>
    </group>
  );
}

/**
 * Chunky knee-less leg: dark metal hip socket, thick upper cylinder,
 * merging into an oversized rounded slipper foot.
 */
function Leg({ shell, darkMetal, side, legRef }) {
  return (
    <group
      ref={legRef}
      name={side < 0 ? "leftLeg" : "rightLeg"}
      position={[side * 0.17, 0.47, 0]}
      rotation={[0, 0, side * 0.04]}
    >
      {/* hip socket */}
      <mesh material={darkMetal} castShadow>
        <sphereGeometry args={[0.128, 22, 16]} />
      </mesh>

      {/* upper leg */}
      <mesh material={shell} position={[0, -0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.158, 0.172, 0.32, 32]} />
      </mesh>

      {/* slipper foot */}
      <group position={[0, -0.39, 0.06]}>
        <RoundedBox
          args={[0.3, 0.16, 0.4]}
          radius={0.08}
          smoothness={8}
          position={[0, 0, 0]}
          material={shell}
          castShadow
          receiveShadow
        />
        {/* smooth domed toe */}
        <mesh
          material={shell}
          position={[0, 0.018, 0.19]}
          scale={[1, 0.92, 1.15]}
          castShadow
        >
          <sphereGeometry args={[0.152, 28, 18]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Heart antenna: chrome stem angled slightly back, puffy emissive heart tip.
 */
function Antenna({ chrome, heartGlow, halo, side, heartRef, lightRef }) {
  return (
    <group
      position={[side * 0.2, 0.42, -0.05]}
      rotation={[-0.2, 0, side * 0.22]}
    >
      <mesh material={chrome} castShadow>
        <sphereGeometry args={[0.03, 16, 12]} />
      </mesh>

      <mesh material={chrome} position={[0, 0.13, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.02, 0.26, 18]} />
      </mesh>

      <group ref={heartRef} position={[0, 0.33, 0]} scale={0.5}>
        <PrimitiveHeart material={heartGlow} haloMaterial={halo} withHalo />
        <pointLight
          ref={lightRef}
          color="#ff86d6"
          intensity={0.6}
          distance={0.9}
        />
      </group>
    </group>
  );
}

/**
 * Side "ear" pod: thick disc, neon outer ring, glowing heart icon.
 */
function EarModule({ shell, heartGlow, halo, side }) {
  return (
    <group position={[side * 0.55, -0.02, 0.0]}>
      {/* disc body */}
      <mesh material={shell} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.14, 40]} />
      </mesh>

      {/* neon light strip */}
      <mesh
        material={heartGlow}
        position={[side * 0.076, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <torusGeometry args={[0.135, 0.016, 16, 44]} />
      </mesh>

      {/* center heart icon */}
      <group
        position={[side * 0.086, 0, 0]}
        rotation={[0, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
        scale={0.3}
      >
        <PrimitiveHeart material={heartGlow} haloMaterial={halo} withHalo={false} />
      </group>
    </group>
  );
}

/**
 * Pixel
 *
 * A lovable, code-only React Three Fiber robot mascot:
 * oversized flattened-TV head, glowing LED face, heart antennas,
 * ear pods, chest heart core, chunky body.
 *
 * API:
 * <Pixel animation="idle" scale={1} position={[0, 0, 0]} />
 */
export const Pixel = memo(function Pixel({
  animation = "idle",
  scale = 1,
  position = [0, 0, 0],
  ...props
}) {
  const mode = ANIMATIONS.has(animation) ? animation : "idle";

  const root = useRef(null);
  const headGroup = useRef(null);
  const bodyGroup = useRef(null);

  const leftArm = useRef(null);
  const rightArm = useRef(null);
  const leftLeg = useRef(null);
  const rightLeg = useRef(null);

  const eyeGroup = useRef(null);
  const smile = useRef(null);

  const chestHeart = useRef(null);
  const chestLight = useRef(null);

  const leftAntennaHeart = useRef(null);
  const rightAntennaHeart = useRef(null);
  const leftAntennaLight = useRef(null);
  const rightAntennaLight = useRef(null);

  const floatingHearts = useRef([]);

  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  /**
   * Shared materials, memoized so animation mutates them via refs
   * rather than through React re-renders.
   */
  const materials = useMemo(() => {
    // Pale warm gray / lavender-white plastic shell
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#d9d3e5",
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.28,
      sheen: 0.4,
      sheenColor: new THREE.Color("#ffffff"),
      reflectivity: 0.4,
    });

    // Glossy black face glass
    const screen = new THREE.MeshPhysicalMaterial({
      color: "#050510",
      roughness: 0.07,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      reflectivity: 0.6,
    });

    // Polished chrome (antenna stems)
    const chrome = new THREE.MeshStandardMaterial({
      color: "#e8e8f2",
      roughness: 0.16,
      metalness: 1,
    });

    // Dark metallic joints (neck, elbows, hips, shoulders)
    const darkMetal = new THREE.MeshStandardMaterial({
      color: "#2b2b34",
      roughness: 0.28,
      metalness: 0.92,
    });

    // Neon-pink emissive eyes/mouth
    const eyeGlow = new THREE.MeshStandardMaterial({
      color: "#ffd8ff",
      emissive: new THREE.Color("#ff6ed4"),
      emissiveIntensity: 2.6,
      roughness: 0.25,
      toneMapped: false,
    });

    const mouthGlow = new THREE.MeshStandardMaterial({
      color: "#ffd8ff",
      emissive: new THREE.Color("#ff6ed4"),
      emissiveIntensity: 2.4,
      roughness: 0.25,
      toneMapped: false,
    });

    // Muted purple eyebrows
    const browPurple = new THREE.MeshStandardMaterial({
      color: "#a98fd1",
      emissive: new THREE.Color("#8d6fc0"),
      emissiveIntensity: 0.5,
      roughness: 0.4,
      metalness: 0,
    });

    // Translucent emissive heart plastic
    const heartGlow = new THREE.MeshStandardMaterial({
      color: "#ffd9f5",
      emissive: new THREE.Color("#ff70d8"),
      emissiveIntensity: 2.4,
      roughness: 0.22,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });

    // Soft glow casing
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#fff0f8",
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transmission: 0.25,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });

    const halo = new THREE.MeshBasicMaterial({
      color: "#ff8fe0",
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      shell,
      screen,
      chrome,
      darkMetal,
      eyeGlow,
      mouthGlow,
      browPurple,
      heartGlow,
      glass,
      halo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials]);

  /**
   * Smooth, seamless inflated-trapezoid torso built as a lathe of revolution.
   * Wider through the chest, gently tapering to the base.
   */
  const torsoGeometry = useMemo(() => {
    const profile = [
      [0.0, 0.02],
      [0.14, 0.0],
      [0.24, 0.04],
      [0.275, 0.18],
      [0.31, 0.36],
      [0.325, 0.5],
      [0.285, 0.585],
      [0.16, 0.625],
      [0.0, 0.635],
    ].map(([x, y]) => new THREE.Vector2(x, y));

    return new THREE.LatheGeometry(profile, 64);
  }, []);

  useEffect(() => {
    return () => torsoGeometry.dispose();
  }, [torsoGeometry]);

  /**
   * Animation system. Groups: headGroup, bodyGroup, leftArm/rightArm,
   * leftLeg/rightLeg, chestHeart. Sine waves + damped interpolation.
   */
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const activeMode = hovered && mode === "idle" ? "happy" : mode;

    const baseX = position[0] ?? 0;
    const baseY = position[1] ?? 0;
    const baseZ = position[2] ?? 0;

    const pointerX = state.pointer.x;
    const pointerY = state.pointer.y;

    const breath = Math.sin(t * 2.1);
    const walkCycle = Math.sin(t * 5.8);

    let rootFloat = Math.sin(t * 1.35) * 0.03;
    let rootTurn = 0;

    let bodyTiltZ = Math.sin(t * 1.25) * 0.012;

    let headX = -pointerY * 0.1;
    let headY = pointerX * 0.22;
    let headZ = Math.sin(t * 1.15) * 0.016;

    // Idle: left hand raised in a friendly open wave, right arm relaxed
    let leftArmX = 0;
    let rightArmX = 0;
    let leftArmZ = -1.5 + Math.sin(t * 1.6) * 0.05;
    let rightArmZ = 0.3 + Math.sin(t * 1.6) * 0.035;

    let leftLegX = 0;
    let rightLegX = 0;
    let leftLegZ = -0.04;
    let rightLegZ = 0.04;

    let chestPulseAmount = 0.07;
    let chestPulseSpeed = 2.4;
    let smileTargetX = 1;
    let smileTargetY = 1;
    let eyeTargetY = 1;

    if (activeMode === "wave") {
      rootFloat += Math.sin(t * 2.2) * 0.02;

      leftArmZ = -1.62 + Math.sin(t * 8.5) * 0.34;
      leftArmX = Math.sin(t * 4.2) * 0.08;

      rightArmZ = 0.3 + Math.sin(t * 1.8) * 0.04;
      headZ = 0.06 + Math.sin(t * 3.1) * 0.035;

      smileTargetX = 1.12;
      smileTargetY = 1.15;
      eyeTargetY = 0.9;
    }

    if (activeMode === "walk") {
      rootFloat = Math.abs(walkCycle) * 0.045 + Math.sin(t * 1.2) * 0.015;

      leftLegX = walkCycle * 0.48;
      rightLegX = -walkCycle * 0.48;

      leftArmZ = -0.32;
      rightArmZ = 0.32;
      leftArmX = -walkCycle * 0.36;
      rightArmX = walkCycle * 0.36;

      bodyTiltZ = Math.sin(t * 5.8) * 0.035;
      headZ = Math.sin(t * 5.8) * 0.026;
    }

    if (activeMode === "happy") {
      rootFloat = Math.abs(Math.sin(t * 4.5)) * 0.115;
      rootTurn = Math.sin(t * 2.1) * 0.18;

      leftArmZ = -2.12 + Math.sin(t * 8) * 0.11;
      rightArmZ = 2.12 - Math.sin(t * 8) * 0.11;

      leftLegZ = -0.18 + Math.sin(t * 7) * 0.035;
      rightLegZ = 0.18 - Math.sin(t * 7) * 0.035;

      headZ = Math.sin(t * 5) * 0.055;

      chestPulseAmount = 0.12;
      chestPulseSpeed = 4.2;

      smileTargetX = 1.22;
      smileTargetY = 1.35;
      eyeTargetY = 0.78;
    }

    if (activeMode === "love") {
      rootFloat = Math.sin(t * 0.95) * 0.06 + 0.02;
      rootTurn = Math.sin(t * 0.65) * 0.08;

      leftArmX = -0.5;
      rightArmX = -0.5;
      leftArmZ = -0.96 + Math.sin(t * 1.6) * 0.06;
      rightArmZ = 0.96 - Math.sin(t * 1.6) * 0.06;

      headZ = Math.sin(t * 1.8) * 0.05;

      chestPulseAmount = 0.2;
      chestPulseSpeed = 4.8;

      smileTargetX = 1.16;
      smileTargetY = 1.22;
      eyeTargetY = 0.86;
    }

    if (root.current) {
      root.current.position.set(baseX, baseY + rootFloat, baseZ);
      root.current.rotation.y = THREE.MathUtils.damp(
        root.current.rotation.y,
        rootTurn,
        5,
        delta
      );
    }

    if (bodyGroup.current) {
      bodyGroup.current.scale.set(
        1 + breath * 0.004,
        1 + breath * 0.016,
        1 + breath * 0.004
      );

      bodyGroup.current.rotation.z = THREE.MathUtils.damp(
        bodyGroup.current.rotation.z,
        bodyTiltZ,
        6,
        delta
      );
    }

    dampRotation(headGroup, headX, headY, headZ, delta, 6);
    dampRotation(leftArm, leftArmX, 0, leftArmZ, delta, 8);
    dampRotation(rightArm, rightArmX, 0, rightArmZ, delta, 8);
    dampRotation(leftLeg, leftLegX, 0, leftLegZ, delta, 8);
    dampRotation(rightLeg, rightLegX, 0, rightLegZ, delta, 8);

    const rawPulse = Math.max(0, Math.sin(t * chestPulseSpeed));
    const chestScale = 1 + rawPulse * chestPulseAmount + (hovered ? 0.035 : 0);

    if (chestHeart.current) {
      chestHeart.current.scale.setScalar(chestScale);
    }

    if (chestLight.current) {
      chestLight.current.intensity = 0.75 + rawPulse * 1.65;
    }

    if (leftAntennaHeart.current && rightAntennaHeart.current) {
      const antennaPulse = 1 + Math.sin(t * 3.4) * 0.08;
      const loveBoost = activeMode === "love" ? 0.16 : 0;

      leftAntennaHeart.current.position.y = 0.33 + Math.sin(t * 1.5) * 0.022;
      rightAntennaHeart.current.position.y =
        0.33 + Math.sin(t * 1.5 + Math.PI) * 0.022;

      leftAntennaHeart.current.scale.setScalar(
        0.5 + loveBoost + antennaPulse * 0.06
      );
      rightAntennaHeart.current.scale.setScalar(
        0.5 + loveBoost + antennaPulse * 0.06
      );
    }

    if (leftAntennaLight.current && rightAntennaLight.current) {
      const intensity = activeMode === "love" ? 1.15 : 0.6;
      leftAntennaLight.current.intensity = intensity + rawPulse * 0.45;
      rightAntennaLight.current.intensity = intensity + rawPulse * 0.45;
    }

    if (materials.eyeGlow) {
      materials.eyeGlow.emissiveIntensity =
        2.5 +
        rawPulse * 0.35 +
        (hovered ? 0.55 : 0) +
        (activeMode === "happy" ? 0.45 : 0);
    }

    if (materials.heartGlow) {
      materials.heartGlow.emissiveIntensity =
        2.3 + rawPulse * 1.4 + (activeMode === "love" ? 0.7 : 0);
    }

    if (smile.current) {
      smile.current.scale.x = THREE.MathUtils.damp(
        smile.current.scale.x,
        smileTargetX,
        7,
        delta
      );
      smile.current.scale.y = THREE.MathUtils.damp(
        smile.current.scale.y,
        smileTargetY,
        7,
        delta
      );
    }

    if (eyeGroup.current) {
      const blink = Math.sin(t * 0.72) > 0.985 ? 0.18 : eyeTargetY;
      eyeGroup.current.scale.y = THREE.MathUtils.damp(
        eyeGroup.current.scale.y,
        blink,
        14,
        delta
      );
    }

    const showFloatingHearts =
      activeMode === "love" || activeMode === "happy" || hovered;

    floatingHearts.current.forEach((heart, index) => {
      if (!heart) return;

      const phase = t * 1.15 + index * 2.1;
      const targetScale = showFloatingHearts
        ? 0.45 + Math.sin(phase * 1.7) * 0.055
        : 0.001;

      const nextScale = THREE.MathUtils.damp(
        heart.scale.x,
        targetScale,
        5,
        delta
      );

      heart.scale.setScalar(nextScale);
      heart.visible = nextScale > 0.01;

      heart.position.x = Math.sin(phase) * (0.65 + index * 0.08);
      heart.position.y = 1.35 + index * 0.17 + Math.sin(phase * 0.85) * 0.18;
      heart.position.z = 0.18 + Math.cos(phase) * 0.16;
      heart.rotation.z = Math.sin(phase) * 0.28;
      heart.rotation.y = Math.sin(phase * 0.7) * 0.2;
    });
  });

  return (
    <group
      ref={root}
      scale={scale}
      dispose={null}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        setHovered(false);
      }}
      {...props}
    >
      {/* Invisible hit-area for easier hover interaction */}
      <mesh visible={false} position={[0, 1.1, 0]}>
        <sphereGeometry args={[1.5, 16, 16]} />
      </mesh>

      {/* Floating romantic hearts */}
      {[0, 1, 2, 3].map((item) => (
        <group
          key={item}
          ref={(node) => {
            floatingHearts.current[item] = node;
          }}
          scale={0.001}
          visible={false}
        >
          <PrimitiveHeart
            material={materials.heartGlow}
            haloMaterial={materials.halo}
            withHalo
          />
        </group>
      ))}

      {/* =========================
          Legs (knee-less, chunky)
         ========================= */}
      <Leg
        shell={materials.shell}
        darkMetal={materials.darkMetal}
        side={-1}
        legRef={leftLeg}
      />
      <Leg
        shell={materials.shell}
        darkMetal={materials.darkMetal}
        side={1}
        legRef={rightLeg}
      />

      {/* =========================
          Body group (torso)
         ========================= */}
      <group ref={bodyGroup} name="bodyGroup" position={[0, 0.47, 0]}>
        {/* Seamless inflated-trapezoid torso */}
        <mesh
          geometry={torsoGeometry}
          material={materials.shell}
          castShadow
          receiveShadow
        />

        {/* Chest heart core */}
        <group ref={chestHeart} name="chestHeart" position={[0, 0.34, 0.27]}>
          <PrimitiveHeart
            material={materials.heartGlow}
            haloMaterial={materials.halo}
            withHalo
          />
          <pointLight
            ref={chestLight}
            color="#ff7db8"
            intensity={1}
            distance={1.3}
          />
        </group>

        {/* Soft translucent casing over the heart */}
        <mesh
          material={materials.glass}
          position={[0, 0.34, 0.285]}
          scale={[1.35, 1.35, 0.6]}
        >
          <sphereGeometry args={[0.17, 32, 20]} />
        </mesh>
      </group>

      {/* Short dark telescopic neck */}
      <mesh
        material={materials.darkMetal}
        position={[0, 1.07, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.13, 0.15, 0.14, 28]} />
      </mesh>

      {/* =========================
          Head group
         ========================= */}
      <group ref={headGroup} name="headGroup" position={[0, 1.55, 0]}>
        {/* Flattened rounded-TV head shell */}
        <RoundedBox
          args={[1.12, 0.94, 0.82]}
          radius={0.32}
          smoothness={12}
          material={materials.shell}
          castShadow
          receiveShadow
        />

        {/* Recessed dark bezel behind the screen */}
        <RoundedBox
          args={[0.86, 0.62, 0.06]}
          radius={0.2}
          smoothness={10}
          position={[0, -0.02, 0.37]}
          material={materials.darkMetal}
        />

        {/* Glossy black face screen */}
        <RoundedBox
          args={[0.8, 0.56, 0.05]}
          radius={0.18}
          smoothness={12}
          position={[0, -0.02, 0.41]}
          material={materials.screen}
        />

        {/* LED face — sits just in front of the screen */}
        <group position={[0, 0, 0.44]}>
          {/* Closed smiling eyes (∩ arcs) */}
          <group ref={eyeGroup}>
            <Eye material={materials.eyeGlow} x={-0.2} />
            <Eye material={materials.eyeGlow} x={0.2} />
          </group>

          {/* Muted purple eyebrows */}
          <mesh
            material={materials.browPurple}
            position={[-0.2, 0.2, 0]}
            rotation={[0, 0, 0.22]}
          >
            <torusGeometry args={[0.09, 0.014, 12, 18, 0.95]} />
          </mesh>
          <mesh
            material={materials.browPurple}
            position={[0.2, 0.2, 0]}
            rotation={[0, 0, Math.PI - 0.22]}
          >
            <torusGeometry args={[0.09, 0.014, 12, 18, 0.95]} />
          </mesh>

          {/* Small pink smiling mouth */}
          <mesh
            ref={smile}
            material={materials.mouthGlow}
            position={[0, -0.17, 0]}
            rotation={[0, 0, Math.PI]}
          >
            <torusGeometry args={[0.05, 0.013, 12, 24, Math.PI]} />
          </mesh>
        </group>

        {/* Heart antennas */}
        <Antenna
          chrome={materials.chrome}
          heartGlow={materials.heartGlow}
          halo={materials.halo}
          side={-1}
          heartRef={leftAntennaHeart}
          lightRef={leftAntennaLight}
        />
        <Antenna
          chrome={materials.chrome}
          heartGlow={materials.heartGlow}
          halo={materials.halo}
          side={1}
          heartRef={rightAntennaHeart}
          lightRef={rightAntennaLight}
        />

        {/* Ear pods */}
        <EarModule
          shell={materials.shell}
          heartGlow={materials.heartGlow}
          halo={materials.halo}
          side={-1}
        />
        <EarModule
          shell={materials.shell}
          heartGlow={materials.heartGlow}
          halo={materials.halo}
          side={1}
        />
      </group>

      {/* =========================
          Arms (short, chunky)
         ========================= */}
      <Arm
        shell={materials.shell}
        darkMetal={materials.darkMetal}
        side={-1}
        armRef={leftArm}
      />
      <Arm
        shell={materials.shell}
        darkMetal={materials.darkMetal}
        side={1}
        armRef={rightArm}
      />
    </group>
  );
});

export default Pixel;