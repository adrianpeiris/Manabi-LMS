"use client";

import React, { useState } from "react";
import { BookOpen, CheckCircle2, Plus, Search } from "lucide-react";
import type { Course, Enrollment } from "@/types/lms";

interface CourseCatalogProps {
  courses: Course[];
  enrollments: Enrollment[];
  onEnrollToggle: (courseId: string, enroll: boolean) => Promise<void>;
  onOpenCourse: (courseId: string) => void;
}

export default function CourseCatalog({
  courses,
  enrollments,
  onEnrollToggle,
  onOpenCourse,
}: CourseCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const categories = [
    "All",
    ...Array.from(new Set(courses.map((c) => c.category))),
  ];

  const filtered = courses.filter((c) => {
    const matchCat = category === "All" || c.category === category;
    const matchQuery =
      !query.trim() ||
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.code.toLowerCase().includes(query.toLowerCase()) ||
      c.subtitle.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Course Catalog</h1>
          <p className="text-sm text-slate-500">
            Browse available courses, inspect module syllabi, and enroll in one click
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses or codes..."
            className="w-full rounded-lg bg-white border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer border transition ${
              category === cat
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((course) => {
          const enrolled = enrollments.some((e) => e.courseId === course.id);
          const totalLessons = course.modules.reduce(
            (acc, m) => acc + m.lessons.length,
            0
          );

          return (
            <div
              key={course.id}
              className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs flex flex-col"
            >
              <div
                className="h-2"
                style={{ backgroundColor: course.accentColor }}
              />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                      {course.code}
                    </span>
                    <span className="text-slate-500 font-medium">
                      {course.level}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {course.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {course.description || course.subtitle}
                  </p>
                  <div className="text-[11px] text-slate-500 pt-1">
                    {course.instructorName} · {course.modules.length} Modules ·{" "}
                    {totalLessons} Lessons
                  </div>
                  {(course.estimatedHours || course.targetAudience) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {course.estimatedHours ? (
                        <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                          {course.estimatedHours} study hours
                        </span>
                      ) : null}
                      {course.targetAudience && (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                          {course.targetAudience}
                        </span>
                      )}
                    </div>
                  )}
                  {course.prerequisites && (
                    <p className="text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Recommended background:
                      </span>{" "}
                      {course.prerequisites}
                    </p>
                  )}
                  {!!course.learningOutcomes?.length && (
                    <div className="pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Learning outcomes
                      </p>
                      <ul className="mt-1 space-y-1">
                        {course.learningOutcomes.slice(0, 3).map((outcome, index) => (
                          <li
                            key={`${course.id}-outcome-${index}`}
                            className="text-[11px] text-slate-600"
                          >
                            • {outcome}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  {enrolled ? (
                    <>
                      <button
                        onClick={() => onOpenCourse(course.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Open Course
                      </button>
                      <button
                        onClick={() => onEnrollToggle(course.id, false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 cursor-pointer"
                        title="Click to unenroll"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Enrolled
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => onEnrollToggle(course.id, true)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-blue-600 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Enroll in Course
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
