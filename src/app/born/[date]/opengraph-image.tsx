import { ImageResponse } from "next/og";
import { getBornOn } from "@/lib/birthday-queries";
import { formatMonthDay, parseMonthDaySlug } from "@/lib/birthdays";
import { initials } from "@/lib/format";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "Tech legends born on this day";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ date: string }> }) {
  const md = parseMonthDaySlug((await params).date);
  const legends = md ? (await getBornOn(md)).slice(0, 3) : [];
  const label = md ? formatMonthDay(md) : "this day";

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 64px 0", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>
            Born on this day
          </div>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1, marginTop: 18, display: "flex" }}>{label}</div>
          <div style={{ display: "flex", gap: 28, marginTop: 44 }}>
            {legends.map((l) => {
              const src = l.image && isCloudinaryUrl(l.image) ? withTransform(portrait(l.image, "1:1"), "w_240,f_png") : null;
              return (
                <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <div
                    style={{
                      width: 120,
                      height: 120,
                      borderRadius: 999,
                      overflow: "hidden",
                      border: "3px solid rgba(167,123,230,0.8)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "#161827",
                    }}
                  >
                    {src ? (
                      <img src={src} width={120} height={120} alt="" />
                    ) : (
                      <span style={{ fontSize: 44, color: "#a77be6", fontWeight: 800 }}>{initials(l.name)}</span>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 34, fontWeight: 700 }}>{l.name}</span>
                    <span style={{ fontSize: 24, color: "#9aa0b4" }}>{new Date(l.born!).getUTCFullYear()}</span>
                  </div>
                </div>
              );
            })}
            {legends.length === 0 && <span style={{ fontSize: 34, color: "#9aa0b4" }}>See the full birthday calendar</span>}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
