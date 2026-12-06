import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  const match = filename.match(/^([\da-f-]+)\.(png|jpg|webp)$/i);
  if (!match) return new NextResponse(null, { status: 404 });

  try {
    const image = await readFile(join(process.cwd(), "uploads", "services", filename));
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": MIME_TYPES[match[2].toLowerCase()],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
