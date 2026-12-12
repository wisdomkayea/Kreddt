import { Plus } from "lucide-react";

const questions = [
  {
    question: "Who is Kreddt for?",
    answer:
      "Vendors who sell on installments, such as equipment suppliers, furniture stores, schools, and service providers that collect payment over weeks or months.",
  },
  {
    question: "Do my customers need an account?",
    answer:
      "Yes. They get a reminder from their account and receipt, see their balance, the full schedule, and their next payment.",
  },
  {
    question: "How do customers pay?",
    answer:
      "Customers pay through the methods you enable. Each payment is matched to its installment as soon as it clears.",
  },
  {
    question: "Can I change a plan after it starts?",
    answer:
      "Yes. Adjust the remaining installments and Kreddt recalculates the schedule and tells the customer about the change.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-border"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8 lg:py-28">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="mt-3 font-heading text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Questions vendors ask first.
          </h2>
        </div>

        <div className="divide-y divide-border border-y border-border">
          {questions.map(({ question, answer }) => (
            <details key={question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm text-left font-heading text-lg font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  className="size-5 shrink-0 text-foreground transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
