import { ImageResponse } from "next/og";
import { getChain } from "@/lib/degrees-queries";
import { isCloudinaryUrl, portrait, withTransform } from "@/lib/images/url";
import { OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "The chain of connections between two tech legends";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const chain = await getChain((await params).pair);
  const people = chain ? [chain.a, ...(chain.steps ?? []).map((s) => s.person)] : [];
  if (chain && !chain.steps) people.push(chain.b);
  const faces = people.slice(0, 7).map((p) => (p.image && isCloudinaryUrl(p.image) ? withTransform(portrait(p.image, "1:1"), "w_200,f_png") : null));
  const label = chain?.steps ? (chain.steps.length === 1 ? "Directly connected" : `${chain.steps.length} steps apart`) : "Six degrees";

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", padding: "64px", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 6, color: "#b8f97a", textTransform: "uppercase", display: "flex" }}>{label}</div>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1, marginTop: 18, display: "flex", maxWidth: 1070 }}>
            {chain ? `${chain.a.name} → ${chain.b.name}` : "Tech Legends"}
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 48 }}>
            {faces.map((src, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center" }}>
                {i > 0 && <div style={{ width: 36, height: 4, background: "#945dd6", display: "flex" }} />}
                <div style={{ width: 112, height: 112, borderRadius: 999, overflow: "hidden", border: "4px solid #13adc7", background: "#1a1b26", display: "flex" }}>
                  {src && <img src={src} width={112} height={112} alt="" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </OgFrame>
    ),
    size,
  );
}
