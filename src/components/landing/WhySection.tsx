import { SectionHeading } from "./SectionHeading";
import { IconCheckCircle } from "./icons";

const benefits = [
  {
    title: "No coding required",
    description:
      "You focus on your craft — the platform handles the technical side for you.",
  },
  {
    title: "Ready-made templates",
    description:
      "Start from designs prepared for service businesses and publish quickly.",
  },
  {
    title: "A website dedicated to your business",
    description:
      "Your own public URL, presenting your services exactly the way you want.",
  },
  {
    title: "Centralised operations",
    description:
      "Requests, appointments, services and invoices all live in one place.",
  },
  {
    title: "Easier request tracking",
    description:
      "Every customer enquiry is captured and organised — nothing slips away.",
  },
  {
    title: "A consistent experience",
    description:
      "Your customers always see the same clear information, from any device.",
  },
];

export function WhySection() {
  return (
    <section id="why-nl-bizflow" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Why NL BizFlow"
          title="Why choose NL BizFlow?"
          description="Built for real small businesses — simple to start, organised to run."
        />

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit) => (
            <li
              key={benefit.title}
              className="flex gap-4 rounded-2xl border border-brown/10 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-golden/20"
            >
              <IconCheckCircle className="h-6 w-6 shrink-0 text-golden" />
              <div>
                <h3 className="text-base font-semibold text-ink">
                  {benefit.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-brown/70">
                  {benefit.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
