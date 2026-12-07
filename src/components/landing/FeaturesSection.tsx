import { SectionHeading } from "./SectionHeading";
import {
  IconCalendarCheck,
  IconChartOverview,
  IconInvoice,
  IconLayoutTemplate,
  IconMessageRequest,
  IconPalette,
  IconStar,
  IconTags,
} from "./icons";

const features = [
  {
    icon: IconLayoutTemplate,
    title: "Ready-Made Website Templates",
    description:
      "Choose from professionally designed templates crafted for service businesses — no design skills needed.",
    accent: "butter",
  },
  {
    icon: IconPalette,
    title: "Personalised Business Website",
    description:
      "Your colours, your services, your story. Each website is tailored to reflect your business identity.",
    accent: "gold",
  },
  {
    icon: IconTags,
    title: "Service Management",
    description:
      "Define your services with clear descriptions, durations and pricing — always up to date.",
    accent: "gold",
  },
  {
    icon: IconMessageRequest,
    title: "Customer Request Management",
    description:
      "Every customer enquiry from your website arrives in one organised inbox — never lost in chats again.",
    accent: "butter",
  },
  {
    icon: IconCalendarCheck,
    title: "Appointments & Availability",
    description:
      "Coordinate bookings, confirm time slots and avoid double bookings with a clear appointment view.",
    accent: "gold",
  },
  {
    icon: IconInvoice,
    title: "Invoice Management",
    description:
      "Create and track invoices for completed jobs, and keep your payments organised in one place.",
    accent: "butter",
  },
  {
    icon: IconStar,
    title: "Customer Reviews",
    description:
      "Showcase genuine feedback from happy customers to build trust with new visitors.",
    accent: "gold",
  },
  {
    icon: IconChartOverview,
    title: "Business Overview",
    description:
      "See requests, appointments and sales at a glance, so you always know how your business is doing.",
    accent: "butter",
  },
];

const accentStyles: Record<string, string> = {
  butter: "bg-butter text-brown group-hover:bg-gold group-hover:text-ink",
  gold: "bg-gold text-ink group-hover:bg-golden",
};

export function FeaturesSection() {
  return (
    <section id="features" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title="Everything a service business needs."
          description="From your public website to your daily operations — NL BizFlow covers the full journey."
        />

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <li
              key={feature.title}
              className="group rounded-2xl border border-brown/10 bg-cream p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-golden/40 hover:bg-butter/40 hover:shadow-xl hover:shadow-golden/20"
            >
              <span
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-colors duration-300 ${accentStyles[feature.accent]}`}
              >
                <feature.icon className="h-6 w-6" />
              </span>
              <h3 className="text-base font-semibold text-ink">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-brown/70">
                {feature.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
