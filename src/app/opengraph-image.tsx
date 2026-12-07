import { ImageResponse } from "next/og";
import { OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "Tech Legends: the people who built computing";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", width: "100%" }}>
          <div style={{ fontSize: 26, letterSpacing: 8, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>
            A community tribute
          </div>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, marginTop: 24, display: "flex", flexDirection: "column" }}>
            <span>The people who</span>
            <span style={{ color: "#2cc6e0" }}>wrote the future.</span>
          </div>
          <div style={{ fontSize: 30, color: "#9aa0b4", marginTop: 28, display: "flex" }}>
            From Ada Lovelace to Linus Torvalds: explore, discuss and add the legends of computing.
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
