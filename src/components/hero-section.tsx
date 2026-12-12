import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { LedgerPreview } from "@/components/ledger-preview";

const proofPoints = [
  // "No customer accounts to create",
  "Reminders before every due date",
  "A receipt for every payment",
];

export function HeroSection() {
  return (
    <section
      id="get-started"
      aria-labelledby="hero-heading"
      className="mx-auto grid max-w-6xl items-start gap-14 px-5 py-16 lg:grid-cols-[1fr_1.02fr] lg:gap-16 lg:px-8 lg:py-24"
    >
      <div>
        {/* <p className="text-sm font-semibold uppercase tracking-wide text-primary-strong">
          Payment plans for vendors
        </p> */}

        <h1
          id="hero-heading"
          className="mt-4 font-heading text-4xl font-extrabold leading-[1.05] tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl"
        >
          Keep every Installment plan on track.
        </h1>

        <p className="mt-6 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
          Set up each customer&apos;s schedule once. Kreddt sends the reminders,
          matches every payment to its installment, and shows what is paid, due,
          and still open.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary-strong px-6 py-3.5 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start your first plan
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center rounded-md border border-border px-6 py-3.5 text-base font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            See how it works
          </a>
        </div>

        <ul className="mt-10 grid gap-3 border-t border-border pt-8 text-sm text-muted-foreground sm:grid-cols-3 sm:gap-5">
          {proofPoints.map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <Check
                className="mt-0.5 size-4 shrink-0 text-primary-strong"
                aria-hidden="true"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <LedgerPreview />
      </div>
    </section>
  );
}
