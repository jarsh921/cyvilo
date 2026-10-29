import { ImageResponse } from "next/og";
import { getPublishedPageBySlug } from "@/lib/tenant/getPage";

// Each render fetches the hero photo from Blob and rasterizes a PNG, so
// don't redo that for every link-preview crawler hit.
export const revalidate = 600;

export const alt = "Creator profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);

  const name = page?.display_name ?? slug;
  const tagline = page?.tagline ?? "";
  const photoUrl = page?.asset?.blob_url;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0e0e10",
          position: "relative",
        }}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt=""
            width={1200}
            height={630}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "1200px",
              height: "630px",
              objectFit: "cover",
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            padding: "64px",
            background:
              "linear-gradient(to top, rgba(6,6,7,0.96) 0%, rgba(6,6,7,0.55) 45%, rgba(6,6,7,0.1) 75%, rgba(6,6,7,0) 100%)",
          }}
        >
          <div
            style={{
              fontSize: 76,
              fontWeight: 800,
              textTransform: "uppercase",
              color: "#f5f3ef",
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            {name}
          </div>
          {tagline ? (
            <div
              style={{
                marginTop: 18,
                fontSize: 28,
                textTransform: "uppercase",
                letterSpacing: 4,
                color: "#c9622b",
              }}
            >
              {tagline}
            </div>
          ) : null}
        </div>
      </div>
    ),
    { ...size }
  );
}
