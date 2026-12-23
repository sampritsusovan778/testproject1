import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireApprovedRole } from "@/lib/auth";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  getExtension,
  sanitizeFilename,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

const TRAINEE_CREDENTIAL_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg", ".webp"]);

export async function POST(request: Request) {
  const auth = await requireApprovedRole(["TRAINEE", "TRAINER", "ADMIN"]);
  if ("error" in auth) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file uploaded. Attach a file under the 'file' form field." },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error: `File exceeds the strict 25 MB limit (${(file.size / (1024 * 1024)).toFixed(
            2
          )} MB). Use an HTTPS YouTube/Drive link for larger media.`,
          code: "FILE_TOO_LARGE",
        },
        { status: 413 }
      );
    }

    const sanitized = sanitizeFilename(file.name);
    const ext = getExtension(sanitized);

    if (auth.user.role === "TRAINEE" && !TRAINEE_CREDENTIAL_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error:
            "Trainee credential uploads allow PDF and image files (.pdf, .png, .jpg, .jpeg, .webp) only.",
          code: "INVALID_EXTENSION",
        },
        { status: 400 }
      );
    }

    if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Unsupported file extension '${ext || "none"}'. Allowed: ${Array.from(
            ALLOWED_UPLOAD_EXTENSIONS
          ).join(", ")}.`,
          code: "INVALID_EXTENSION",
        },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported MIME type '${file.type}'.`,
          code: "INVALID_MIME",
        },
        { status: 400 }
      );
    }

    const uuid = crypto.randomUUID();
    const storedName = `${uuid}-${sanitized}`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    const destPath = path.join(uploadsDir, storedName);

    const buffer = Buffer.from(await file.arrayBuffer());

    try {
      await fs.mkdir(uploadsDir, { recursive: true });
      await fs.writeFile(destPath, buffer);
    } catch (fsErr) {
      const code = (fsErr as NodeJS.ErrnoException)?.code;
      if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
        return NextResponse.json(
          {
            error:
              "Server filesystem is read-only in this deployment environment. Please switch to the 'HTTPS / YouTube / Drive Link' tab to publish this resource.",
            code: "READ_ONLY_FS",
          },
          { status: 503 }
        );
      }
      throw fsErr;
    }

    return NextResponse.json(
      {
        url: `/uploads/${storedName}`,
        filename: storedName,
        originalName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type || "application/octet-stream",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Unable to process file upload." },
      { status: 500 }
    );
  }
}
