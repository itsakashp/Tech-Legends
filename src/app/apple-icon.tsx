import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#07070c", alignItems: "center", justifyContent: "center" }}>
        <svg viewBox="0 0 32 32" width="150" height="150">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#945dd6" />
              <stop offset="1" stopColor="#13adc7" />
            </linearGradient>
          </defs>
          <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="none" stroke="url(#g)" strokeWidth="1.6" />
          <path d="M8 9.5h10M13 9.5v13.5M19.5 13.5v9.5h6" fill="none" stroke="url(#g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8" cy="9.5" r="1.9" fill="#b8f97a" />
          <circle cx="19.5" cy="13.5" r="1.9" fill="#b8f97a" />
          <circle cx="25.5" cy="23" r="1.9" fill="#b8f97a" />
        </svg>
      </div>
    ),
    size,
  );
}
