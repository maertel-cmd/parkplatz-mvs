import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#FF5A5F",
          color: "#ffffff",
          fontSize: 320,
          fontWeight: 700,
        }}
      >
        P
      </div>
    ),
    { width: 512, height: 512 }
  );
}
