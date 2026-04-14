"use client";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";

export const PRIZES = [
  { name: "Gọng kính",                        color: "#f43f5e", icon: "🕶️" },
  { name: "Khám mắt miễn phí",                color: "#fbbf24", icon: "👁️" },
  { name: "Voucher 1.000.000đ",               color: "#00e68a", icon: "💰" },
  { name: "Voucher nghỉ dưỡng 20.000.000đ",   color: "#3b82f6", icon: "🏖️" },
  { name: "Bút máy",                           color: "#a855f7", icon: "✒️" },
  { name: "iPad",                              color: "#fb923c", icon: "📱" },
] as const;

export type Prize = typeof PRIZES[number];

export interface SpinWheelHandle {
  spin: (targetIndex: number) => void;
}

// SVG arc path for segment i (0-indexed, 6 segments of 60° each, starting from top/12-o'clock)
function segmentPath(i: number): string {
  const cx = 80, cy = 80, r = 75;
  const startDeg = i * 60 - 90;
  const endDeg = (i + 1) * 60 - 90;
  const s = startDeg * (Math.PI / 180);
  const e = endDeg * (Math.PI / 180);
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`;
}

// Position of icon at mid-arc, 52px from center
function iconPos(i: number): { x: number; y: number } {
  const midDeg = (i * 60 + 30 - 90) * (Math.PI / 180);
  return { x: 80 + 52 * Math.cos(midDeg), y: 80 + 52 * Math.sin(midDeg) };
}

const SpinWheel = forwardRef<SpinWheelHandle, object>(function SpinWheel(_props, ref) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const rotationRef = useRef(0);

  useImperativeHandle(ref, () => ({
    spin(targetIndex: number) {
      if (isSpinning) return;
      // Mid-arc of segment i is at (i*60 + 30)° from top.
      // To bring it to top: rotate wheel by (360 - (i*60+30)) + extra full turns.
      const midArc = targetIndex * 60 + 30;
      const toTop = (360 - midArc + 360) % 360;
      const currentNorm = rotationRef.current % 360;
      const delta = ((toTop - currentNorm + 360) % 360) + 5 * 360;
      const newRotation = rotationRef.current + delta;

      setIsSpinning(true);
      setRotation(newRotation);
      rotationRef.current = newRotation;

      setTimeout(() => {
        setIsSpinning(false);
      }, 4200);
    },
  }));

  return (
    <div style={{ position: "relative", width: 160, height: 160, flexShrink: 0 }}>
      {/* Pointer arrow */}
      <div
        style={{
          position: "absolute",
          top: -12,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 3,
          width: 0,
          height: 0,
          borderLeft: "9px solid transparent",
          borderRight: "9px solid transparent",
          borderTop: "16px solid #00d4ff",
          filter: "drop-shadow(0 0 4px #00d4ff)",
        }}
      />

      {/* Wheel (rotates) */}
      <div
        style={{
          position: "relative",
          width: 160,
          height: 160,
          transition: isSpinning
            ? "transform 4.2s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
            : "none",
          transform: `rotate(${rotation}deg)`,
          transformOrigin: "center",
        }}
      >
        <svg
          width="160"
          height="160"
          viewBox="0 0 160 160"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {PRIZES.map((prize, i) => (
            <path
              key={prize.name}
              d={segmentPath(i)}
              fill={prize.color}
              stroke="#060b18"
              strokeWidth="2"
            />
          ))}
          <circle cx="80" cy="80" r="75" fill="none" stroke="#1a2d52" strokeWidth="3" />
        </svg>

        {PRIZES.map((prize, i) => {
          const pos = iconPos(i);
          return (
            <div
              key={prize.name}
              style={{
                position: "absolute",
                left: pos.x,
                top: pos.y,
                transform: "translate(-50%, -50%)",
                fontSize: 18,
                pointerEvents: "none",
                lineHeight: 1,
              }}
            >
              {prize.icon}
            </div>
          );
        })}
      </div>

      {/* Center hub */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 32,
          height: 32,
          background: "#060b18",
          borderRadius: "50%",
          border: "2px solid #1a2d52",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          zIndex: 2,
        }}
      >
        🎯
      </div>
    </div>
  );
});

export default SpinWheel;
