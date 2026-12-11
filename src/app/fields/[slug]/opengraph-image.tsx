import { ImageResponse } from "next/og";
import { getFieldPage } from "@/lib/field-queries";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "Tech legends in one field of computing";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = await getFieldPage((await params).slug);
  const faces = (page?.legends ?? [])
    .flatMap((l) => (l.image && isCloudinaryUrl(l.image) ? [withTransform(portrait(l.image, "1:1"), "w_200,f_png")] : []))
    .slice(0, 6);

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 64px 0", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>
            {`Field · ${page?.legends.length ?? 0} legends`}
          </div>
          <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 18, display: "flex", maxWidth: 1000 }}>
            {page?.field ?? "Tech Legends"}
          </div>
          <div style={{ display: "flex", marginTop: 44 }}>
            {faces.map((src, i) => (
              <div
                key={src}
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 999,
                  overflow: "hidden",
                  border: "4px solid #07070c",
                  marginLeft: i ? -24 : 0,
                  display: "flex",
                }}
              >
                <img src={src} width={120} height={120} alt="" />
              </div>
            ))}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
