import React from "react";
export const { useState, useEffect, useRef, useMemo, useCallback } = React;
export function useTheme() {
  return {
    font: { family: "Inter, system-ui, sans-serif", mono: "'JetBrains Mono', monospace" },
    bg: { base: "#FFFFFF", elevated: "#FBFAF8" },
    border: { default: "rgba(47,52,65,0.12)", strong: "rgba(47,52,65,0.35)" },
    text: { primary: "#1F2330", secondary: "#4A5060", tertiary: "#80869A" },
    fill: { hover: "rgba(242,138,46,0.10)", secondary: "rgba(47,52,65,0.10)" },
  };
}
export type ChangeEvent<T=any> = React.ChangeEvent<T>;
export type KeyboardEvent<T=any> = React.KeyboardEvent<T>;
export type PointerEvent<T=any> = React.PointerEvent<T>;
export type CSSProperties = React.CSSProperties;
