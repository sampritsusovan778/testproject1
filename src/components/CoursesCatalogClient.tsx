"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Layers, Search, Star } from "lucide-react";
import type { FeaturedCourseDTO, HomepageDomainDTO } from "@/lib/homepage";
import { CourseThumbnail } from "@/components/CourseThumbnail";
import { EmptyState } from "@/components/ui/EmptyState";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDuration } from "@/lib/format";

interface CoursesCatalogClientProps {
  locale: Locale;
  courses: FeaturedCourseDTO[];
  domains: HomepageDomainDTO[];
  initialQuery?: string;
}

export function CoursesCatalogClient({
  locale,
  courses,
  domains,
  initialQuery = "",
}: CoursesCatalogClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [domain, setDomain] = useState("ALL");
  const [difficulty, setDifficulty] = useState("ALL");

  const q = query.trim().toLowerCase();
  const filtered = courses.filter((c) => {
    if (domain !== "ALL" && c.competency.domain !== domain) return false;
    if (difficulty !== "ALL" && c.difficulty !== difficulty) return false;
    if (!q) return true;
    return (
      c.titleEn.toLowerCase().includes(q) ||
      c.titleHi.toLowerCase().includes(q) ||
      c.competency.code.toLowerCase().includes(q) ||
      c.competency.domain.toLowerCase().includes(q) ||
      c.trainer.name.toLowerCase().includes(q)
    );
  });

  return (
    <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 border-b border-edge pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
          Academic Catalog
        </p>
        <h1 className="font-editorial text-4xl font-semibold text-ink">
          {locale === "hi" ? "सभी प्रकाशित पाठ्यक्रम" : "Course Discovery"}
        </h1>
        <p className="text-sm text-ink-secondary max-w-2xl">
          Browse operational meteorology courses mapped to MoES and IMD core competencies.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, competency codes, or instructors…"
            aria-label="Search course catalog"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-surface border border-edge-strong rounded-md text-ink"
          />
        </div>
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          aria-label="Filter by competency domain"
          className="px-3 py-2.5 text-sm bg-surface border border-edge-strong rounded-md text-ink"
        >
          <option value="ALL">All Domains ({courses.length})</option>
          {domains.map((d) => (
            <option key={d.domain} value={d.domain}>
              {d.domain} ({d.courseCount})
            </option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          aria-label="Filter by difficulty"
          className="px-3 py-2.5 text-sm bg-surface border border-edge-strong rounded-md text-ink"
        >
          <option value="ALL">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="No courses match your filters"
          description="Try clearing the search box or choosing another competency domain."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.id}`}
              className="card-surface card-interactive rounded-md overflow-hidden flex flex-col justify-between group"
            >
              <div>
                <CourseThumbnail
                  competencyCode={course.competency.code}
                  domain={course.competency.domain}
                />
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-accent truncate">{course.trainer.name}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-gold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {course.trainer.avgRating > 0
                        ? course.trainer.avgRating.toFixed(1)
                        : "New"}
                    </span>
                  </div>
                  <h2 className="font-editorial text-xl font-semibold text-ink group-hover:text-accent transition-colors leading-snug">
                    {pickLocalized(locale, course.titleEn, course.titleHi)}
                  </h2>
                  <p className="text-sm text-ink-secondary leading-relaxed line-clamp-2">
                    {pickLocalized(locale, course.descriptionEn, course.descriptionHi)}
                  </p>
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-edge bg-elevated/50 flex items-center justify-between text-xs text-ink-secondary tabular-nums">
                <span className="font-semibold text-ink">{course.difficulty}</span>
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-accent" />
                    {course.moduleCount} modules
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    {formatDuration(course.totalDurationMinutes, locale)}
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
