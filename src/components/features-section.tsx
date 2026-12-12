import { Bell, CalendarDays, Receipt, type LucideIcon } from "lucide-react";

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const features: Feature[] = [
  {
    icon: CalendarDays,
    title: "Schedules built for you",
    description:
      "Enter the price, the deposit, and the number of payments. Kreddt generates every due date and amount.",
  },
  {
    icon: Bell,
    title: "Reminders before they are due",
    description:
      "Customers get a message ahead of each payment by email or SMS, so fewer installments slip past their date.",
  },
  {
    icon: Receipt,
    title: "A receipt for every payment",
    description:
      "Each payment is matched to its installment, and the receipt goes out automatically. Overdue balances stay visible in the ledger.",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="border-t border-border"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-strong">
              Features
            </p>
            <h2
              id="features-heading"
              className="mt-3 font-heading text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              Everything a payment plan needs, in one ledger.
            </h2>
          </div>
          <p className="max-w-sm text-lg leading-relaxed text-muted-foreground">
            Kreddt handles the schedule, the reminders, and the receipts so your
            team can focus on the next sale.
          </p>
        </div>

        <ul className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="flex flex-col gap-5 bg-background p-6 sm:p-8"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-primary/10">
                <Icon
                  className="size-5 text-primary-strong"
                  aria-hidden="true"
                />
              </span>
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  {title}
                </h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
