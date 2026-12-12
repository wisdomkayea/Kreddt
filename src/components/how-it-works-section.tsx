const steps = [
  {
    title: "Create the plan",
    description:
      "Choose the customer, the item, the price, the deposit, and the number of payments. The schedule is ready immediately.",
  },
  {
    title: "Send it to your customer",
    description:
      "Your customer gets a secure link with the full schedule, what is due next, and how to pay.",
  },
  {
    title: "Track until it is closed",
    description:
      "Watch each installment clear, follow up on anything late, and close the plan with a final receipt for both sides.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-secondary"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary-strong">
            How it works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 font-heading text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            From agreement to final payment in three steps.
          </h2>
        </div>

        <div className="relative mt-14">
          <span
            aria-hidden="true"
            className="absolute left-5 right-5 top-5 hidden h-px bg-border md:block"
          />
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-4">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary-strong font-heading text-sm font-bold tabular-nums text-primary-foreground ring-8 ring-secondary">
                  {index + 1}
                </span>
                <h3 className="font-heading text-xl font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
