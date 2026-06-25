import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  OrbitControls,
  SoftShadows,
  Sparkles,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import Pixel from "./Pixel";

const MODES = ["idle", "wave", "walk", "happy", "love"];

export default function Scene() {
  const [animation, setAnimation] = useState("idle");

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        minHeight: 560,
        position: "relative",
        overflow: "hidden",
        background:
          "radial-gradient(circle at 50% 32%, #1a1b40 0%, #0c0d28 45%, #050510 100%)",
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [0, 1.25, 4.7],
          fov: 40,
        }}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <SoftShadows size={18} samples={12} focus={0.45} />

        <color attach="background" args={["#070718"]} />
        <fog attach="fog" args={["#070718", 7, 16]} />

        {/* Low ambient for a moody navy scene */}
        <ambientLight intensity={0.35} />

        {/* Key light — soft white, front upper */}
        <directionalLight
          castShadow
          position={[3, 6, 5]}
          intensity={1.7}
          color="#ffffff"
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={16}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />

        {/* Pink rim lights from both sides */}
        <pointLight
          position={[-3.2, 2.2, 1.2]}
          color="#ff7ec8"
          intensity={2.4}
          distance={11}
        />
        <pointLight
          position={[3.2, 2.2, 1.2]}
          color="#ff7ec8"
          intensity={2.4}
          distance={11}
        />

        {/* Cool back fill to separate from the navy backdrop */}
        <pointLight
          position={[0, 3.5, -4]}
          color="#6a7bff"
          intensity={1.2}
          distance={12}
        />

        {/* Ambient romantic sparkles */}
        <Sparkles
          count={40}
          scale={[4.6, 3, 3.2]}
          position={[0, 1.4, 0]}
          size={1.8}
          speed={0.32}
          color="#ffc1ec"
        />

        {/* The mascot */}
        <Pixel animation={animation} scale={1} position={[0, 0.03, 0]} />

        {/* Subtle dark ground plane */}
        <mesh
          receiveShadow
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.035, 0]}
        >
          <circleGeometry args={[3.4, 72]} />
          <meshStandardMaterial color="#0c0d28" roughness={0.55} metalness={0.25} />
        </mesh>

        <ContactShadows
          position={[0, -0.025, 0]}
          opacity={0.45}
          scale={5}
          blur={2.6}
          far={2}
          color="#000010"
        />

        {/* "city" only affects reflections, not the visible navy backdrop */}
        <Environment preset="city" />

        <OrbitControls
          enablePan={false}
          enableZoom={false}
          target={[0, 1.05, 0]}
          minPolarAngle={Math.PI / 3.2}
          maxPolarAngle={Math.PI / 1.9}
        />

        {/* Bloom for the neon glow + soft vignette */}
        <EffectComposer disableNormalPass>
          <Bloom
            intensity={0.9}
            luminanceThreshold={0.25}
            luminanceSmoothing={0.32}
            mipmapBlur
            radius={0.7}
          />
          <Vignette eskil={false} offset={0.3} darkness={0.7} />
        </EffectComposer>
      </Canvas>

      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 28,
          transform: "translateX(-50%)",
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          justifyContent: "center",
          padding: "10px 12px",
          borderRadius: 999,
          background: "rgba(18, 16, 38, 0.6)",
          boxShadow: "0 18px 60px rgba(255, 110, 200, 0.18)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(255, 130, 210, 0.28)",
        }}
      >
        {MODES.map((mode) => {
          const active = animation === mode;

          return (
            <button
              key={mode}
              type="button"
              onClick={() => setAnimation(mode)}
              style={{
                border: 0,
                borderRadius: 999,
                padding: "9px 14px",
                cursor: "pointer",
                fontWeight: 700,
                textTransform: "capitalize",
                color: active ? "#ffffff" : "#f3b9dd",
                background: active
                  ? "linear-gradient(135deg, #ff6ed4, #ff9ad6)"
                  : "rgba(255, 255, 255, 0.06)",
                boxShadow: active
                  ? "0 8px 26px rgba(255, 110, 216, 0.4)"
                  : "none",
              }}
            >
              {mode}
            </button>
          );
        })}
      </div>
    </div>
  );
}