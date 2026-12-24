import { z } from "zod";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  ".pdf",
  ".ppt",
  ".pptx",
  ".mp4",
  ".webm",
  ".html",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "video/mp4",
  "video/webm",
  "text/html",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function sanitizeFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "asset";
  return base
    .normalize("NFKD")
    .replace(/[^\w.\-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "")
    .slice(0, 80)
    .toLowerCase();
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx < 0) return "";
  return filename.slice(idx).toLowerCase();
}

/**
 * Validates public homepage notice links:
 * Allows only relative internal routes (starting with "/" and NOT "//")
 * or valid HTTPS URLs.
 */
export function isSafeNoticeLink(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.includes("..")) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Strict URL whitelist for trainer course modules and library resources:
 * Allows ONLY:
 * - https://... URLs
 * - local /uploads/... paths (no path traversal)
 * - static /resources/*.html paths (no path traversal)
 */
export function isSafeResourceUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("http://") ||
    lower.startsWith("vbscript:") ||
    trimmed.includes("..") ||
    trimmed.includes("\\")
  ) {
    return false;
  }

  if (trimmed.startsWith("/uploads/")) {
    return trimmed.length > "/uploads/".length;
  }

  if (trimmed.startsWith("/resources/") && lower.endsWith(".html")) {
    return trimmed.length > "/resources/.html".length;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function extractYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        const id = parsed.searchParams.get("v");
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (parsed.pathname.startsWith("/embed/")) {
        return url;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function extractGoogleDrivePreviewUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("drive.google.com")) return null;
    const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (match?.[1]) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
    return null;
  } catch {
    return null;
  }
}

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  expectedRole: z.enum(["TRAINEE", "TRAINER", "ADMIN"]),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  division: z.string().trim().min(2).max(120),
  role: z.enum(["TRAINEE", "TRAINER"]),
  cadre: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(120).optional(),
  qualifications: z.string().trim().max(240).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  bio: z.string().trim().max(1500).optional(),
  subjectExpertiseTags: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  skillsTags: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
});

export const trainerProfileUpdateSchema = z.object({
  cadre: z.string().trim().max(120).optional(),
  qualifications: z.string().trim().min(2).max(300),
  experienceYears: z.coerce.number().int().min(0).max(60),
  bio: z.string().trim().max(2000).optional(),
  bioEn: z.string().trim().max(2000).optional(),
  bioHi: z.string().trim().max(2000).optional(),
  subjectExpertiseTags: z.array(z.string().trim().min(1).max(60)).max(25),
});

export const moduleInputSchema = z.object({
  id: z.string().optional(),
  orderIndex: z.coerce.number().int().min(0).default(0),
  titleEn: z.string().trim().min(2).max(200),
  titleHi: z.string().trim().max(200).optional().default(""),
  type: z.enum(["READING", "VIDEO", "PPT", "PDF", "HTML"]),
  contentUrl: z.string().trim().max(1000).optional().default(""),
  readingBodyEn: z.string().max(30000).optional().default(""),
  readingBodyHi: z.string().max(30000).optional().default(""),
  durationMinutes: z.coerce.number().int().min(1).max(600).default(15),
});

export const courseCreateSchema = z.object({
  code: z.string().trim().max(40).optional(),
  titleEn: z.string().trim().min(3).max(200),
  titleHi: z.string().trim().max(200).optional().default(""),
  descriptionEn: z.string().trim().min(10).max(3000),
  descriptionHi: z.string().trim().max(3000).optional().default(""),
  competencyId: z.string().trim().min(1),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Intermediate"),
  estimatedHours: z.coerce.number().min(0.25).max(500).optional(),
  isPublished: z.boolean().optional().default(false),
  modules: z.array(moduleInputSchema).optional().default([]),
});

export const courseUpdateSchema = courseCreateSchema.partial();

export const libraryCreateSchema = z.object({
  titleEn: z.string().trim().min(2).max(200),
  titleHi: z.string().trim().max(200).optional().default(""),
  descriptionEn: z.string().trim().max(2000).optional().default(""),
  descriptionHi: z.string().trim().max(2000).optional().default(""),
  format: z.enum(["PDF", "PPT", "VIDEO", "HTML", "READING", "LINK", "STUDY_MATERIAL"]),
  url: z.string().trim().min(1).max(1000),
  competencyId: z.string().trim().nullable().optional(),
  courseId: z.string().trim().nullable().optional(),
  fileSizeBytes: z.coerce.number().int().min(0).max(MAX_UPLOAD_BYTES).nullable().optional(),
  mimeType: z.string().trim().max(120).nullable().optional(),
});

export const libraryUpdateSchema = libraryCreateSchema.partial();

export const questionInputSchema = z.object({
  id: z.string().optional(),
  orderIndex: z.coerce.number().int().min(0).default(0),
  promptEn: z.string().trim().min(3).max(1000),
  promptHi: z.string().trim().max(1000).optional().default(""),
  optionsEn: z.array(z.string().trim().min(1).max(400)).min(2).max(6),
  optionsHi: z.array(z.string().trim().max(400)).optional().default([]),
  correctIndex: z.coerce.number().int().min(0).max(5),
  competencyId: z.string().trim().nullable().optional(),
});

export const assessmentCreateSchema = z.object({
  titleEn: z.string().trim().min(3).max(200),
  titleHi: z.string().trim().max(200).optional().default(""),
  descriptionEn: z.string().trim().max(2000).optional().default(""),
  descriptionHi: z.string().trim().max(2000).optional().default(""),
  courseId: z.string().trim().nullable().optional(),
  competencyId: z.string().trim().nullable().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(300).default(20),
  passingScore: z.coerce.number().int().min(1).max(100).default(60),
  deadline: z.string().nullable().optional(),
  maxAttempts: z.coerce.number().int().min(1).max(5).default(3),
  enableProctoring: z.boolean().default(true),
  requireWebcam: z.boolean().default(true),
  questions: z.array(questionInputSchema).min(1).max(100),
});

export const assessmentUpdateSchema = assessmentCreateSchema.partial();

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const clean = raw.trim().replace(/\s+/g, " ");
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function extractVimeoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === "player.vimeo.com" && parsed.pathname.startsWith("/video/")) {
      return url;
    }
    return null;
  } catch {
    return null;
  }
}

export const enrollmentCreateSchema = z.object({
  courseId: z.string().trim().min(1),
});

export const enrollmentToggleSchema = z.object({
  courseId: z.string().trim().min(1),
  moduleId: z.string().trim().min(1),
  completed: z.boolean().optional(),
});

export const feedbackCreateSchema = z.object({
  courseId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(2).max(1500),
});

export const credentialItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(2).max(160),
  issuer: z.string().trim().min(2).max(160),
  issueYear: z.string().trim().max(20).optional(),
  fileUrl: z.string().trim().max(500).optional().default(""),
  mimeType: z.string().trim().max(120).optional().default(""),
  source: z.enum(["MANUAL", "UPLOAD"]).optional(),
  uploadedAt: z.string().trim().min(1),
});

export const traineeProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  division: z.string().trim().min(2).max(120).optional(),
  cadre: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(120).optional(),
  qualifications: z.string().trim().max(300).optional(),
  workExperience: z.string().trim().max(2000).optional(),
  subjectInterests: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  technicalSkills: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
  credentialsJson: z.array(credentialItemSchema).max(30).optional(),
});

export const violationLogSchema = z.object({
  timestamp: z.string().trim().min(1).max(60),
  type: z.enum([
    "TAB_SWITCH",
    "NO_FACE_DETECTED",
    "MULTIPLE_FACES",
    "COPY_PASTE_ATTEMPT",
    "FULLSCREEN_EXIT",
    "CONTEXT_MENU",
    "PRINT_ATTEMPT",
    "AUTO_SUBMIT",
  ]),
  detail: z.string().trim().min(1).max(400),
});

export const submitAssessmentSchema = z.object({
  answers: z.record(z.string(), z.coerce.number().int().min(0).max(5)).default({}),
  violationLogs: z.array(violationLogSchema).max(50).optional().default([]),
  autoSubmitted: z.boolean().optional().default(false),
});
