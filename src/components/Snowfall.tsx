import { useEffect, useRef } from "react";

const SNOWFLAKE_COUNT = 15;

export function Snowfall({ side }: { side: "left" | "right" }) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.innerHTML = "";

        for (let i = 0; i < SNOWFLAKE_COUNT; i++) {
            const flake = document.createElement("img");

            flake.src = Math.random() < 0.5
                ? "/assets/images/snowflake1.png"
                : "/assets/images/snowflake2.png";

            flake.className = "snowflake";

            const scale = 0.3 + Math.random() * 0.7;
            flake.style.transform = `scale(${scale})`;

            const scaledWidth = 64 * scale;

            const containerWidthPx = window.innerWidth * 0.10;
            const maxLeftPct = Math.max(0, 100 - (scaledWidth / containerWidthPx) * 100);

            flake.style.left = `${Math.random() * maxLeftPct}%`;

            flake.style.animationDuration = `${6 + Math.random() * 6}s`;
            flake.style.opacity = `${0.35 + Math.random() * 0.65}`;

            container.appendChild(flake);
        }
    }, []);

    return (
        <div
            className={`snowfall-container snowfall-${side}`}
            ref={containerRef}
        />
    );
}
