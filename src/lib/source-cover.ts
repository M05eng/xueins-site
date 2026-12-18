import fs from "fs";
import path from "path";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function detectImageExtension(buffer: Buffer): ".jpg" | ".png" | ".webp" | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return ".png";
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  return null;
}

export async function saveSourceCoverImage(
  imageUrl: string,
  slug: string,
  referer?: string
): Promise<string | undefined> {
  try {
    const parsed = new URL(imageUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }

    const res = await fetch(parsed.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8",
        ...(referer ? { Referer: referer } : {}),
      },
      signal: AbortSignal.timeout(30000),
      redirect: "follow",
    });
    if (!res.ok) return undefined;

    const contentLength = Number(res.headers.get("content-length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
      return undefined;
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return undefined;

    const extension = detectImageExtension(buffer);
    if (!extension) return undefined;

    const uploadDir = path.join(
      process.cwd(),
      "public",
      "uploads",
      "covers"
    );
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const safeSlug = slug.replace(/[^a-z0-9-]/gi, "") || "news";
    const filename = `${safeSlug}-source-${Date.now()}${extension}`;
    fs.writeFileSync(path.join(uploadDir, filename), buffer);
    return `/uploads/covers/${filename}`;
  } catch {
    return undefined;
  }
}
