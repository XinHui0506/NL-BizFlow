import { SectionHeading } from "./SectionHeading";
import {
  IconChartOverview,
  IconLinkCheck,
  IconPalette,
  IconScreen,
  IconTags,
} from "./icons";

const steps = [
  {
    icon: IconChartOverview,
    step: "01",
    title: "Create Your Business",
    description:
      "The business owner provides basic business information.",
  },
  {
    icon: IconTags,
    step: "02",
    title: "Configure Your Services",
    description:
      "Business services, descriptions, durations and pricing information are prepared.",
  },
  {
    icon: IconPalette,
    step: "03",
    title: "Prepare Your Website",
    description:
      "The platform developer selects a suitable template and configures the business website.",
  },
  {
    icon: IconLinkCheck,
    step: "04",
    title: "Publish Your Website",
    description:
      "The business receives its own public website URL.",
  },
  {
    icon: IconScreen,
    step: "05",
    title: "Manage Your Business",
    description:
      "The owner manages customer requests, appointments, service progress and invoices through the dashboard.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="overflow-hidden py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="From setup to published website in five steps."
          description="A simple, guided workflow that takes your business from first details to a live website."
        />

        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, index) => (
            <li
              key={step.step}
              className="relative rounded-2xl border border-brown/10 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-golden/40 hover:shadow-lg hover:shadow-golden/20"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold text-ink">
                  <step.icon className="h-5.5 w-5.5" />
                </span>
                <span className="text-sm font-bold text-golden/60">
                  {step.step}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-brown/70">
                {step.description}
              </p>

              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-3 hidden h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-golden/50 lg:block"
                />
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
