import { ImageResponse } from "next/og";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { getMilestone, MILESTONE_KINDS } from "@/lib/milestones";
import { OG_SIZE, OgFrame } from "@/lib/og";
import { getTimeline } from "@/lib/queries";

export const alt = "A milestone in the history of computing";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const milestone = getMilestone((await params).slug);
  const legends = milestone ? await getTimeline() : [];
  const faces = legends
    .filter((l) => milestone?.legends.includes(l.slug) && l.image && isCloudinaryUrl(l.image))
    .map((l) => withTransform(portrait(l.image!, "1:1"), "w_200,f_png"))
    .slice(0, 4);

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px 64px 0", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>
            {milestone ? `${milestone.year} · ${MILESTONE_KINDS[milestone.kind]}` : "Milestone"}
          </div>
          <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.05, marginTop: 18, display: "flex", maxWidth: 1050 }}>
            {milestone?.title ?? "Tech Legends"}
          </div>
          <div style={{ fontSize: 32, color: "#9aa0b4", marginTop: 20, display: "flex", maxWidth: 1000, lineHeight: 1.3 }}>
            {milestone?.detail ?? ""}
          </div>
          <div style={{ display: "flex", marginTop: 36 }}>
            {faces.map((src, i) => (
              <div
                key={src}
                style={{ width: 110, height: 110, borderRadius: 999, overflow: "hidden", border: "4px solid #07070c", marginLeft: i ? -22 : 0, display: "flex" }}
              >
                <img src={src} width={110} height={110} alt="" />
              </div>
            ))}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
