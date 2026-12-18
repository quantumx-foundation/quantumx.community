import type { Metadata } from "next";
import { ApplyForm } from "@/components/apply-form";
import { JobBoard } from "@/components/job-board";
import { Button, PageHero, Tag, container } from "@/components/ui";
import { gigForm } from "@/lib/forms";
import { getGigs, getSettings } from "@/server/content";

export const metadata: Metadata = {
  title: "Gig board",
  description:
    "Hiring in quantum? Post jobs, internships and research positions to the QuantumX Community for free.",
  alternates: { canonical: "/gigs" },
};

export default async function GigsPage() {
  // The listings show only when the admin turns the board on (Website, Site settings).
  const [{ gigBoard }, all] = await Promise.all([getSettings(), getGigs()]);
  const gigs = gigBoard ? all : [];

  return (
    <>
      <PageHero eyebrow="Gig board" title="Work in quantum" corner={gigs.length > 0 && <Button href="#post">Post a role</Button>}>
        {gigs.length ? (
          <>
            Jobs, internships and research positions across the quantum industry, not only at QuantumX. Search and
            filter by role, organisation and city. Hiring? Post your role below for free.
          </>
        ) : (
          <>
            Hiring for a job, internship or research position in quantum? Post your role below for free and reach
            students, researchers and engineers across every QuantumX chapter.
          </>
        )}
      </PageHero>

      {gigs.length > 0 && (
        <section aria-label="Open roles" className={`${container} py-8`}>
          <JobBoard gigs={gigs} />
        </section>
      )}

      <section id="post" aria-labelledby="post-title" className={`${container} scroll-mt-8 ${gigs.length ? "py-20" : "pb-20 pt-8"}`}>
        <Tag>For companies and labs</Tag>
        <h2 id="post-title" className="mt-6 max-w-3xl text-4xl tracking-tight sm:text-5xl">
          Post a role
        </h2>
        <p className="mt-4 max-w-2xl text-muted">
          Free, and seen by students, researchers and engineers across every QuantumX chapter. Full-time, internships,
          PhDs and research roles are all welcome. We check each listing before it goes up.
        </p>
        <div className="mt-12">
          <ApplyForm form={gigForm} />
        </div>
      </section>
    </>
  );
}
