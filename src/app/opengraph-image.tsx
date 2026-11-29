import { ImageResponse } from "next/og";

export const alt = "Job Role Evaluator: see what a job ad really means";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(180deg, #e8ecff 0%, #f8f9fc 70%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 600, color: "#111" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#3b4fd8",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            J
          </div>
          Job Role Evaluator
        </div>
        <div style={{ marginTop: 48, fontSize: 76, fontWeight: 700, color: "#111", lineHeight: 1.05 }}>
          See what a job ad really means
        </div>
        <div style={{ marginTop: 28, fontSize: 32, color: "#555", lineHeight: 1.4, maxWidth: 950 }}>
          The real role, key requirements, your gaps, a salary range and good questions to ask, on one screen.
        </div>
      </div>
    ),
    size,
  );
}
