import { SectionHeading } from "./SectionHeading";
import { IconCheckCircle } from "./icons";

const centralised = [
  "Public business websites",
  "Customer requests",
  "Appointment management",
  "Service information",
  "Invoices",
  "Business overview",
];

export function SolutionSection() {
  return (
    <section id="solution" className="overflow-hidden py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <SectionHeading
            align="left"
            eyebrow="Our solution"
            title="NL BizFlow brings it into one place."
            description="Instead of juggling chats, notebooks and spreadsheets, everything about your business lives in a single platform — your website, your customers and your daily operations."
          />

          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full bg-butter blur-2xl"
            />
            <ul className="relative grid gap-3 rounded-2xl border border-brown/10 bg-white p-6 shadow-md shadow-golden/15 sm:grid-cols-2 sm:p-8">
              {centralised.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <IconCheckCircle className="h-5 w-5 shrink-0 text-golden" />
                  <span className="text-sm font-medium text-ink/80">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
