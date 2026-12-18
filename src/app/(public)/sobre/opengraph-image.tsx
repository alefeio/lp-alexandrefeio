import { ImageResponse } from "next/og";
import { profile } from "@/data/profile";
import { siteConfig } from "@/data/site-config";

export const alt = `${siteConfig.name} — ${profile.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function AboutImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%",
        height: "100%", background: "#0b1220", padding: 76, color: "#f8fafc", borderLeft: "22px solid #1e5eff" }}>
        <div style={{ fontSize: 30, color: "#ff9266", letterSpacing: 4 }}>EXPERIÊNCIA E PROJETOS</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 112, letterSpacing: -5 }}>{siteConfig.name}</div>
          <div style={{ fontSize: 42, color: "#dbe6ff" }}>{profile.title}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
          <span>{siteConfig.location.short}</span>
          <span>{new URL(siteConfig.url).hostname}/sobre</span>
        </div>
      </div>
    ),
    size,
  );
}
