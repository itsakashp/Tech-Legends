import { ImageResponse } from "next/og";
import { getCollection } from "@/lib/collection-queries";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "A curated collection of tech legends";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const collection = await getCollection((await params).slug);
  const faces = (collection?.items ?? [])
    .flatMap((i) => (i.legend.image && isCloudinaryUrl(i.legend.image) ? [withTransform(portrait(i.legend.image, "1:1"), "w_200,f_png")] : []))
    .slice(0, 6);

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 64px 0", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>
            {`Collection · ${collection?.items.length ?? 0} legends`}
          </div>
          <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.05, marginTop: 18, display: "flex", maxWidth: 1000 }}>
            {collection?.title ?? "Tech Legends"}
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
