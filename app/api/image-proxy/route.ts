import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url).searchParams.get("url");
    if (!url) return new NextResponse("Missing image URL", { status: 400 });
    const target = new URL(url);
    if (target.protocol !== "https:" || !/(^|\.)instagram\.com$/i.test(target.hostname) && !/(^|\.)fbcdn\.net$/i.test(target.hostname) && !/(^|\.)cdninstagram\.com$/i.test(target.hostname)) {
      return new NextResponse("Unsupported image host", { status: 400 });
    }
    const response = await fetch(target.toString(), {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8" },
      cache: "no-store",
    });
    if (!response.ok) return new NextResponse("Image fetch failed", { status: response.status });
    const contentType = response.headers.get("content-type") || "image/jpeg";
    const body = await response.arrayBuffer();
    return new NextResponse(body, {
      status: 200,
      headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    });
  } catch {
    return new NextResponse("Image proxy failed", { status: 502 });
  }
}
