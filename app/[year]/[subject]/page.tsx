import React from "react";
import type { Metadata } from "next";
import fs from "fs";
import path from "path";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import Footer from "@/components/Footer";
import UnitList from "@/components/UnitList";
import AdSlot from "@/components/AdSlot";
import SubjectViewTracker from "@/components/SubjectViewTracker";
import SubjectHeaderProgress from "@/components/SubjectHeaderProgress";
import CommunityResources from "@/components/CommunityResources";
import indexData from "@/content/index.json";
import { formatYearTitle } from "@/lib/year-utils";


interface Resource {
  label: string;
  type: string;
  url: string;
  lastUpdated?: string;
}

interface Unit {
  unitNumber: number;
  title: string;
  focus?: string;
  resources: Resource[];
}

interface SubjectGuide {
  overview: string;
  howToStudy: string;
  faqs: { question: string; answer: string }[];
}

interface SubjectData {
  id: string;
  name: string;
  year: string;
  icon: string;
  lastUpdated: string;
  semester?: number | null;
  courseCode?: string | null;
  pattern?: string;
  indexable?: boolean;
  guide?: SubjectGuide;
  units: Unit[];
  bonus: Resource[];
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

function loadSubject(year: string, subject: string): SubjectData | null {
  const filePath = path.join(process.cwd(), "content", year, `${subject}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as SubjectData;
  } catch (error) {
    console.error("Failed to load subject details:", error);
    return null;
  }
}

interface PageProps {
  params: {
    year: string;
    subject: string;
  };
}

export async function generateStaticParams() {
  // Only subjects listed in content/index.json get pages. Unlisted content
  // files (unverified/empty subjects) are not published.
  const paths: { year: string; subject: string }[] = [];
  for (const [year, subjects] of Object.entries(indexData as Record<string, { id: string }[]>)) {
    for (const subject of subjects) {
      paths.push({ year, subject: subject.id });
    }
  }
  return paths;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { year, subject } = params;
  if (!Object.keys(indexData).includes(year)) return {};
  const subjectData = loadSubject(year, subject);
  if (!subjectData) return {};

  const yearLabel = formatYearTitle(year);
  const semLabel = subjectData.semester ? `Semester ${ROMAN[subjectData.semester]}` : yearLabel;
  const title = `${subjectData.name} (${semLabel}, 2023 Pattern) | Study Buddy KKW`;
  const description = subjectData.guide
    ? subjectData.guide.overview.split(". ").slice(0, 2).join(". ").slice(0, 300)
    : `Notes and study resources for ${subjectData.name} at K.K. Wagh (${semLabel}, 2023 pattern).`;

  return {
    title,
    description,
    ...(subjectData.indexable === false ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: `/${year}/${subject}`,
      siteName: "Study Buddy KKW",
      images: [{ url: "/og-preview.png", width: 1200, height: 630, alt: `${subjectData.name} - Study Buddy KKW` }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og-preview.png"] },
  };
}

export default async function SubjectPage({ params }: PageProps) {
  const { year, subject } = params;
  if (!Object.keys(indexData).includes(year)) notFound();
  const subjectData = loadSubject(year, subject);
  if (!subjectData) notFound();

  const guide = subjectData.guide;
  // Legacy/unverified folders stay visible as links but must not make a page
  // ad-eligible on their own — their contents were never checked.
  const isVerifiedResource = (r: { url?: string; label?: string }) =>
    Boolean(r.url && r.url !== "#") && !/legacy|unverified/i.test(r.label ?? "");
  const hasRealResources =
    subjectData.units.some((u) => u.resources?.some(isVerifiedResource)) ||
    (subjectData.bonus?.some(isVerifiedResource) ?? false);
  // Ads only on pages with the full original content section and real resources.
  const showAds = Boolean(guide) && hasRealResources;

  return (
    <div className="flex flex-col min-h-screen">

      <main className="flex-grow max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
        {/* Back Link */}
        <Link 
          href={`/${year}`}
          className="inline-flex items-center gap-1 text-body-sm font-medium text-text-secondary-light dark:text-text-secondary-dark hover:text-primary dark:hover:text-primary-fixed-dim mb-6 transition-colors group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-[2px] transition-transform" />
          Back to {formatYearTitle(year)}
        </Link>

        {/* Subject Header */}
        <div className="mb-10 pb-6 border-b border-border-light dark:border-border-dark flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <span className="font-mono text-label-mono text-primary dark:text-primary-fixed-dim bg-primary-fixed dark:bg-inverse-surface px-2.5 py-1 rounded-md uppercase">
              {formatYearTitle(year)}{subjectData.semester ? ` · Semester ${ROMAN[subjectData.semester]}` : ""} · 2023 Pattern{subjectData.courseCode ? ` · ${subjectData.courseCode}` : ""}
            </span>
            <h1 className="font-sora font-bold text-headline-lg md:text-headline-xl text-on-surface dark:text-text-primary-dark mt-3 mb-2">
              {subjectData.name}
            </h1>
            <p className="font-inter text-body-sm text-text-secondary-light dark:text-text-secondary-dark">
              {guide ? guide.overview : `Resources for studying ${subjectData.name} at K.K. Wagh.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <SubjectHeaderProgress
              subjectId={subjectData.id}
              totalUnitsCount={subjectData.units.length}
              subjectName={subjectData.name}
              year={year}
            />
            <div className="flex flex-col items-start sm:items-end gap-2.5">
              <div className="font-inter text-[12px] text-text-secondary-light dark:text-text-secondary-dark">

                Last updated:{" "}
                <span className="font-medium text-on-surface dark:text-text-primary-dark">
                  {new Date(subjectData.lastUpdated).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric"
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>


        {guide && (
          <section className="mb-10 max-w-3xl">
            <h2 className="font-sora font-semibold text-headline-sm text-on-surface dark:text-text-primary-dark mb-4">
              What you will study
            </h2>
            <ul className="space-y-3">
              {subjectData.units.map((u) => (
                <li key={u.unitNumber} className="font-inter text-body-md text-text-secondary-light dark:text-text-secondary-dark">
                  <strong className="text-on-surface dark:text-text-primary-dark">Unit {u.unitNumber} — {u.title}</strong>
                  {u.focus ? <> — {u.focus}</> : null}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Units / Resources List */}
        <UnitList
          subjectId={subjectData.id}
          subjectName={subjectData.name}
          year={year}
          units={subjectData.units}
          bonus={subjectData.bonus}
        />

        {guide && (
          <section className="mt-10 max-w-3xl space-y-8">
            <div>
              <h2 className="font-sora font-semibold text-headline-sm text-on-surface dark:text-text-primary-dark mb-3">
                How to study this subject
              </h2>
              <p className="font-inter text-body-md text-text-secondary-light dark:text-text-secondary-dark leading-relaxed">
                {guide.howToStudy}
              </p>
            </div>
            <div>
              <h2 className="font-sora font-semibold text-headline-sm text-on-surface dark:text-text-primary-dark mb-3">
                Frequently asked questions
              </h2>
              <div className="space-y-5">
                {guide.faqs.map((faq) => (
                  <div key={faq.question}>
                    <h3 className="font-sora font-semibold text-body-lg text-on-surface dark:text-text-primary-dark mb-1">{faq.question}</h3>
                    <p className="font-inter text-body-md text-text-secondary-light dark:text-text-secondary-dark leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Ads only after the full content section, never on thin/empty pages. */}
        <AdSlot hasContent={showAds} />
        <CommunityResources subjectId={subjectData.id} />
        <SubjectViewTracker 
          subjectId={subjectData.id} 
          subjectName={subjectData.name} 
          year={year} 
        />
      </main>

      <Footer />
    </div>
  );
}
