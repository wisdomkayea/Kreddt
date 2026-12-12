import { Bell, Check } from "lucide-react";

type InstallmentStatus = "paid" | "due" | "scheduled";

type Installment = {
  number: number;
  dueDate: string;
  status: InstallmentStatus;
};

const TOTAL_PRICE = 240000;
const INSTALLMENT_AMOUNT = 40000;

const installments: Installment[] = [
  { number: 1, dueDate: "Jan 4", status: "paid" },
  { number: 2, dueDate: "Feb 4", status: "paid" },
  { number: 3, dueDate: "Mar 4", status: "due" },
  { number: 4, dueDate: "Apr 4", status: "scheduled" },
  { number: 5, dueDate: "May 4", status: "scheduled" },
  { number: 6, dueDate: "Jun 4", status: "scheduled" },
];

const formatNGN = (amount: number) =>
  amount.toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  });

function StatusLabel({ status }: { status: InstallmentStatus }) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong">
        <Check className="size-4" aria-hidden="true" />
        Paid
      </span>
    );
  }

  if (status === "due") {
    return (
      <span className="inline-flex whitespace-nowrap rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
        Due in 3 days
      </span>
    );
  }

  return <span className="text-sm text-muted-foreground">Scheduled</span>;
}

export function LedgerPreview() {
  const paidCount = installments.filter(
    (installment) => installment.status === "paid",
  ).length;
  const paidAmount = paidCount * INSTALLMENT_AMOUNT;
  const remainingAmount = TOTAL_PRICE - paidAmount;
  const progress = Math.round((paidAmount / TOTAL_PRICE) * 100);
  const nextDue = installments.find(
    (installment) => installment.status === "due",
  );

  return (
    <div
      role="group"
      aria-label="Example payment plan"
      className="rounded-xl border border-border bg-card p-4 shadow-xl shadow-foreground/10 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Customer</p>
          <p className="mt-1 font-heading text-lg font-semibold text-foreground">
            Amara Okafor
          </p>
          <p className="text-sm text-muted-foreground">5 kW solar inverter</p>
        </div>
        <p className="shrink-0 whitespace-nowrap rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
          Active plan
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-3 divide-x divide-border rounded-lg border border-border">
        <div className="px-2 py-2.5 sm:px-4 sm:py-3">
          <dt className="text-xs text-muted-foreground">Collected</dt>
          <dd className="mt-1 font-heading text-sm font-semibold tabular-nums text-foreground sm:text-base">
            {formatNGN(paidAmount)}
          </dd>
        </div>
        <div className="px-2 py-2.5 sm:px-4 sm:py-3">
          <dt className="text-xs text-muted-foreground">Remaining</dt>
          <dd className="mt-1 font-heading text-sm font-semibold tabular-nums text-foreground sm:text-base">
            {formatNGN(remainingAmount)}
          </dd>
        </div>
        <div className="px-2 py-2.5 sm:px-4 sm:py-3">
          <dt className="text-xs text-muted-foreground">Next due</dt>
          <dd className="mt-1 whitespace-nowrap font-heading text-sm font-semibold text-foreground sm:text-base">
            {nextDue?.dueDate}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <div
          role="progressbar"
          aria-label="Plan paid"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {paidCount} of {installments.length} installments paid
        </p>
      </div>

      <table className="mt-4 w-full text-left text-sm">
        <caption className="sr-only">Installment schedule</caption>
        <thead>
          <tr className="border-b border-border text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <th scope="col" className="pb-2 font-medium">
              Installment
            </th>
            <th
              scope="col"
              className="hidden pb-2 text-right font-medium sm:table-cell"
            >
              Amount
            </th>
            <th scope="col" className="pb-2 text-right font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {installments.map((installment) => (
            <tr key={installment.number}>
              <th
                scope="row"
                className="whitespace-nowrap py-3 pr-3 text-left font-medium text-foreground"
              >
                Installment {installment.number}
                <span className="block whitespace-normal text-xs font-normal text-muted-foreground sm:text-sm">
                  Due {installment.dueDate}
                  <span className="sm:hidden">
                    {" "}
                    · {formatNGN(INSTALLMENT_AMOUNT)}
                  </span>
                </span>
              </th>
              <td className="hidden py-3 text-right font-medium tabular-nums text-foreground sm:table-cell">
                {formatNGN(INSTALLMENT_AMOUNT)}
              </td>
              <td className="whitespace-nowrap py-3 text-right">
                <StatusLabel status={installment.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2.5 text-sm text-foreground sm:px-4 sm:py-3">
        <Bell
          className="size-4 shrink-0 text-primary-strong"
          aria-hidden="true"
        />
        Reminder sent to Amara this morning for installment 3.
      </p>
    </div>
  );
}
