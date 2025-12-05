import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";


interface Particle {
    id: number;
    x: number;
    y: number;
    angle: number;
    size: number;
    speed: number;
}

interface ParticleEffectsProps {
    trigger: boolean;
    x?: number;
    y?: number;
    type?: "confetti" | "sparkles" | "stars" | "subtle" | "random";
}

export const ParticleEffects: React.FC<ParticleEffectsProps> = ({
                                                                    trigger,
                                                                    x = 0,
                                                                    y = 0,
                                                                    type = "random",
                                                                }) => {
    const [particles, setParticles] = useState<Particle[]>([]);
    const [key, setKey] = useState(0);

    const palette = [
        "#2870ed",
        "#00ffaa",
        "#ffe066",
        "#ff4f78",
    ];

    useEffect(() => {
        if (!trigger) return;

        const effectType =
            type === "random"
                ? (["confetti", "sparkles", "stars", "subtle"] as const)[
                    Math.floor(Math.random() * 4)
                    ]
                : type;

        const particleCount =
            effectType === "confetti" ? 40 : effectType === "sparkles" ? 30 : effectType === "stars" ? 22 : 28;

        const newParticles = Array.from({ length: particleCount }, (_, i) => ({
            id: i,
            x,
            y,
            angle: Math.random() * Math.PI * 2,
            size: effectType === "subtle" ? 6 + Math.random() * 4 : 8 + Math.random() * 6,
            speed: 140 + Math.random() * 80,
        }));

        setParticles(newParticles);
        setKey((prev) => prev + 1);

        const timer = setTimeout(() => setParticles([]), 1500);
        return () => clearTimeout(timer);
    }, [trigger, x, y, type]);

    const getParticleContent = (particle: Particle) => {
        const color = palette[particle.id % palette.length];

        switch (type) {
            case "sparkles":
                return (
                    <div
                        style={{
                            width: particle.size,
                            height: particle.size,
                            borderRadius: "50%",
                            backgroundColor: color,
                            boxShadow: `0 0 8px ${color}, 0 0 16px ${color}55`,
                        }}
                    />
                );

            case "stars":
                return (
                    <div
                        style={{
                            fontSize: particle.size * 2,
                            filter: `drop-shadow(0 0 6px ${color})`,
                        }}
                    >
                        ✦
                    </div>
                );

            case "subtle":
                return (
                    <div
                        style={{
                            width: particle.size,
                            height: particle.size,
                            backgroundColor: color,
                            borderRadius: "50%",
                            opacity: 0.7,
                            boxShadow: `0 0 4px ${color}aa`,
                        }}
                    />
                );

            default:
                return (
                    <div
                        style={{
                            width: particle.size,
                            height: particle.size * 0.6,
                            borderRadius: 4,
                            backgroundColor: color,
                            boxShadow: `0 0 6px ${color}aa`,
                        }}
                    />
                );
        }
    };

    return (
        <div key={key} style={{ pointerEvents: "none" }}>
            {particles.map((p) => {
                const dist = p.speed;
                const endX = x + Math.cos(p.angle) * dist;
                const endY = y + Math.sin(p.angle) * dist - 50;

                return (
                    <motion.div
                        key={p.id}
                        initial={{ x: p.x, y: p.y, opacity: 1, scale: 1 }}
                        animate={{ x: endX, y: endY, opacity: 0, scale: 0.6 }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                        style={{ position: "fixed", zIndex: 9998 }}
                    >
                        {getParticleContent(p)}
                    </motion.div>
                );
            })}
        </div>
    );
};