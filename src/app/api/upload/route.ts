import crypto from "node:crypto";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { requireApprovedRole } from "@/lib/auth";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  getExtension,
  sanitizeFilename,
} from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided. Include a 'file' field in multipart/form-data." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the maximum allowed size of 25 MB." },
        { status: 400 }
      );
    }

    const safeName = sanitizeFilename(file.name);
    const ext = getExtension(safeName);
    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Unsupported file type (${ext || "unknown"}). Allowed: PDF, PPT, PPTX, MP4, WEBM, HTML, PNG, JPG, WEBP.`,
        },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: `Unsupported MIME type: ${file.type}.` },
        { status: 400 }
      );
    }

    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeName}`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    const targetPath = path.join(uploadsDir, uniqueName);
    const bytes = Buffer.from(await file.arrayBuffer());

    try {
      await mkdir(uploadsDir, { recursive: true });
      await writeFile(targetPath, bytes);
    } catch (fsErr) {
      const code = (fsErr as NodeJS.ErrnoException)?.code ?? "";
      if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
        return NextResponse.json(
          {
            error:
              "This hosting environment uses a read-only filesystem. Please publish an HTTPS external link (e.g., Google Drive / YouTube / cloud bucket) instead of uploading directly.",
            code: "READ_ONLY_FS",
          },
          { status: 503 }
        );
      }
      throw fsErr;
    }

    return NextResponse.json(
      {
        url: `/uploads/${uniqueName}`,
        fileName: safeName,
        fileSizeBytes: file.size,
        mimeType: file.type || "application/octet-stream",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload POST error:", err);
    return NextResponse.json({ error: "Unable to process file upload." }, { status: 500 });
  }
}
