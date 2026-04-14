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

const SIZE = 360;
const CX = SIZE / 2;   // 180
const CY = SIZE / 2;   // 180
const R = 168;          // segment radius
const ICON_R = 117;     // icon distance from center

// SVG arc path for segment i (6 segments of 60° each, starting from top/12-o'clock)
function segmentPath(i: number): string {
  const startDeg = i * 60 - 90;
  const endDeg = (i + 1) * 60 - 90;
  const s = startDeg * (Math.PI / 180);
  const e = endDeg * (Math.PI / 180);
  const x1 = CX + R * Math.cos(s);
  const y1 = CY + R * Math.sin(s);
  const x2 = CX + R * Math.cos(e);
  const y2 = CY + R * Math.sin(e);
  return `M${CX},${CY} L${x1},${y1} A${R},${R} 0 0,1 ${x2},${y2} Z`;
}

// Position of icon at mid-arc
function iconPos(i: number): { x: number; y: number } {
  const midDeg = (i * 60 + 30 - 90) * (Math.PI / 180);
  return { x: CX + ICON_R * Math.cos(midDeg), y: CY + ICON_R * Math.sin(midDeg) };
}

const SpinWheel = forwardRef<SpinWheelHandle, object>(function SpinWheel(_props, ref) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const rotationRef = useRef(0);

  useImperativeHandle(ref, () => ({
    spin(targetIndex: number) {
      if (isSpinning) return;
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
      }, 15000);
    },
  }));

  return (
    <div style={{ position: "relative", width: SIZE, height: SIZE, flexShrink: 0 }}>
      {/* Pointer arrow */}
      <div
        style={{
          position: "absolute",
          top: -27,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 3,
          width: 0,
          height: 0,
          borderLeft: "20px solid transparent",
          borderRight: "20px solid transparent",
          borderTop: "36px solid #00d4ff",
          filter: "drop-shadow(0 0 8px #00d4ff)",
        }}
      />

      {/* Wheel (rotates) */}
      <div
        style={{
          position: "relative",
          width: SIZE,
          height: SIZE,
          transition: isSpinning
            ? "transform 15s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
            : "none",
          transform: `rotate(${rotation}deg)`,
          transformOrigin: "center",
        }}
      >
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {PRIZES.map((prize, i) => (
            <path
              key={prize.name}
              d={segmentPath(i)}
              fill={prize.color}
              stroke="#060b18"
              strokeWidth="3"
            />
          ))}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#1a2d52" strokeWidth="5" />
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
                fontSize: 40,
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
          width: 72,
          height: 72,
          background: "#060b18",
          borderRadius: "50%",
          border: "3px solid #1a2d52",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 30,
          zIndex: 2,
        }}
      >
        🎯
      </div>
    </div>
  );
});

export default SpinWheel;
