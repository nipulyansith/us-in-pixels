import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, SoftShadows } from "@react-three/drei";
import Pixel from "../Pixel.jsx";

export default function SceneEmbed() {
  const [animation, setAnimation] = useState("idle");

  useEffect(() => {
    function onMessage(e) {
      if (e.data && e.data.type === "pixel-animation") {
        setAnimation(e.data.animation || "idle");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0.9, 9], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <SoftShadows size={18} samples={12} focus={0.45} />
      <ambientLight intensity={0.85} />
      <directionalLight
        castShadow
        position={[4, 6, 4]}
        intensity={2.15}
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[-2, 2.8, 2.5]} color="#ffd1e6" intensity={1.2} distance={5} />
      <Pixel animation={animation} scale={1} position={[0, 0.03, 0]} />
      <ContactShadows position={[0, -0.025, 0]} opacity={0.25} scale={5} blur={2.6} far={2} />
      <Environment preset="city" />
    </Canvas>
  );
}
