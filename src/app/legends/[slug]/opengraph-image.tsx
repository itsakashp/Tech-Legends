import { ImageResponse } from "next/og";
import { initials, lifespanLabel } from "@/lib/format";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { OG_SIZE, OgFrame } from "@/lib/og";
import { getLegendDetail } from "@/lib/queries";

export const alt = "Tech Legends profile";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const legend = await getLegendDetail(slug, null);
  const name = legend?.name ?? "Legend not found";
  const image = legend?.image && isCloudinaryUrl(legend.image) ? withTransform(portrait(legend.image), "w_480,f_png") : null;

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", alignItems: "center", gap: 56, padding: "0 64px 60px", width: "100%" }}>
          <div
            style={{
              width: 380,
              height: 475,
              borderRadius: 36,
              overflow: "hidden",
              border: "3px solid rgba(167,123,230,0.8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#161827",
              flexShrink: 0,
            }}
          >
            {image ? (
              <img src={image} width={380} height={475} style={{ objectFit: "cover" }} alt="" />
            ) : (
              <span style={{ fontSize: 140, fontWeight: 800, color: "#a77be6" }}>{initials(name)}</span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            {legend?.born && (
              <div style={{ fontSize: 30, color: "#b8f97a", display: "flex" }}>{lifespanLabel(legend.born, legend.died)}</div>
            )}
            <div style={{ fontSize: name.length > 18 ? 72 : 88, fontWeight: 800, lineHeight: 1.02, marginTop: 14, display: "flex" }}>
              {name}
            </div>
            {legend?.knownFor && (
              <div style={{ fontSize: 34, color: "#c9cbe0", marginTop: 22, lineHeight: 1.25, display: "flex" }}>{legend.knownFor}</div>
            )}
            {legend && legend.fields.length > 0 && (
              <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
                {legend.fields.slice(0, 3).map((f) => (
                  <span
                    key={f}
                    style={{ fontSize: 20, border: "2px solid rgba(255,255,255,0.15)", borderRadius: 999, padding: "8px 18px", color: "#9aa0b4" }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
