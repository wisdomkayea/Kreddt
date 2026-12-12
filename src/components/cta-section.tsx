import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CtaSection() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28"
    >
      <div className="flex flex-col gap-8 rounded-xl bg-primary-strong px-7 py-12 text-primary-foreground sm:px-12 md:flex-row md:items-center md:justify-between md:py-16">
        <div className="max-w-2xl">
          <h2
            id="cta-heading"
            className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl"
          >
            Put your next sale on a payment plan.
          </h2>
          <p className="mt-4 text-lg leading-relaxed">
            Set up your first plan in minutes and let Kreddt handle the
            reminders and follow-up.
          </p>
        </div>
        <Link
          href="/signup"
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-accent px-6 py-3.5 text-base font-semibold text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground sm:w-auto"
        >
          Create your account
          <ArrowRight className="size-5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
