import type {
  EnrollmentStatus,
  LibraryFormat,
  ModuleType,
  ProctoringStatus,
} from "@prisma/client";

export interface CompetencyItem {
  id: string;
  code: string;
  nameEn: string;
  nameHi: string;
  domain: string;
  targetScore?: number;
}

export interface TrainerProfileDTO {
  cadre: string;
  qualifications: string;
  experienceYears: number;
  bio: string;
  bioEn: string;
  bioHi: string;
  subjectExpertiseTags: string[];
  avgRating: number;
  ratingCount: number;
}

export interface FeedbackItemDTO {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  course: { id: string; code: string; titleEn: string; titleHi: string };
  trainee: { name: string; division: string; cadre?: string; designation?: string };
}

export interface ModuleDTO {
  id?: string;
  orderIndex: number;
  titleEn: string;
  titleHi: string;
  type: ModuleType;
  contentUrl: string;
  readingBodyEn: string;
  readingBodyHi: string;
  durationMinutes: number;
}

export interface RosterRowDTO {
  enrollmentId: string;
  traineeId: string;
  name: string;
  email: string;
  division: string;
  status: EnrollmentStatus;
  progressPct: number;
  updatedAt: string;
  completedAt: string | null;
  certificate: {
    code: string;
    scorePct: number;
    status: "ISSUED" | "REVOKED";
    issuedAt: string;
  } | null;
}

export interface CourseDTO {
  id: string;
  code: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  trainerId: string;
  competencyId: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | string;
  estimatedHours: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  competency: { id: string; code: string; nameEn: string; nameHi: string; domain: string };
  trainer: {
    id: string;
    name: string;
    division: string;
    avgRating?: number;
    ratingCount?: number;
  };
  modules: ModuleDTO[];
  moduleCount: number;
  totalDurationMinutes: number;
  enrollmentCount: number;
  certificateCount: number;
  roster: RosterRowDTO[];
}

export interface LibraryResourceDTO {
  id: string;
  trainerId: string;
  competencyId: string | null;
  courseId: string | null;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  format: LibraryFormat;
  url: string;
  fileSizeBytes: number | null;
  mimeType: string | null;
  createdAt: string;
  isOwner: boolean;
  trainer: { id: string; name: string; division: string };
  competency: { id: string; code: string; nameEn: string; nameHi: string } | null;
  course: { id: string; code?: string | null; titleEn: string; titleHi: string } | null;
}

export interface ViolationLogEntry {
  timestamp?: string;
  type?: string;
  detail?: string;
}

export interface SubmissionDTO {
  id: string;
  assessmentId: string;
  traineeId: string;
  attemptNumber: number;
  scorePct: number;
  passed: boolean;
  proctoringStatus: ProctoringStatus;
  violationLogsJson: unknown;
  submittedAt: string;
  trainee: { id: string; name: string; email: string; division: string };
}

export interface QuestionDTO {
  id?: string;
  orderIndex: number;
  promptEn: string;
  promptHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctIndex: number;
  competencyId?: string | null;
}

export interface AssessmentDTO {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  courseId: string | null;
  competencyId: string | null;
  createdById: string;
  isBaseline: boolean;
  durationMinutes: number;
  passingScore: number;
  deadline: string | null;
  maxAttempts: number;
  enableProctoring: boolean;
  requireWebcam: boolean;
  createdAt: string;
  course: { id: string; code?: string | null; titleEn: string; titleHi: string } | null;
  competency: { id: string; code: string; nameEn: string; nameHi: string } | null;
  questions: QuestionDTO[];
  questionCount: number;
  integritySummary: {
    total: number;
    clean: number;
    flagged: number;
    autoSubmitted: number;
  };
  submissions: SubmissionDTO[];
}
