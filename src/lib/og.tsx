import type { ReactNode } from "react";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared dark backdrop for generated social images. */
export function OgFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#07070c",
        color: "#e8e9f3",
        position: "relative",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -200,
          top: -260,
          width: 760,
          height: 760,
          borderRadius: 9999,
          background: "radial-gradient(circle, rgba(148,93,214,0.55), rgba(7,7,12,0) 70%)",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -220,
          bottom: -300,
          width: 760,
          height: 760,
          borderRadius: 9999,
          background: "radial-gradient(circle, rgba(19,173,199,0.45), rgba(7,7,12,0) 70%)",
          display: "flex",
        }}
      />
      {children}
      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 48,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 28,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: "3px solid #945dd6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#b8f97a",
            fontSize: 20,
          }}
        >
          TL
        </div>
        Tech Legends
      </div>
    </div>
  );
}
