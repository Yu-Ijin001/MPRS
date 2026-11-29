import React from 'react';

export function QRCodeSVG({ seed = 'MPRBMS', text, size = 110 }) {
  const input = String(text || seed || 'MPRBMS');
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }

  const cells = 21;
  const cellSize = size / cells;
  const rects = [];

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isTopLeft = r < 7 && c < 7;
      const isTopRight = r < 7 && c >= cells - 7;
      const isBottomLeft = r >= cells - 7 && c < 7;

      let isFilled = false;
      if (isTopLeft || isTopRight || isBottomLeft) {
        const localR = isBottomLeft ? r - (cells - 7) : r;
        const localC = isTopRight ? c - (cells - 7) : c;
        if (
          localR === 0 ||
          localR === 6 ||
          localC === 0 ||
          localC === 6 ||
          (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4)
        ) {
          isFilled = true;
        }
      } else {
        const bit = (hash ^ (r * 31 + c * 17)) & 1;
        isFilled = bit === 1;
      }

      if (isFilled) {
        rects.push(
          <rect
            key={`${r}-${c}`}
            x={c * cellSize}
            y={r * cellSize}
            width={cellSize}
            height={cellSize}
            fill="#0a4d68"
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'inline-block', borderRadius: 8, border: '4px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
    >
      <rect width={size} height={size} fill="#ffffff" />
      {rects}
    </svg>
  );
}

window.QRCodeSVG = QRCodeSVG;
