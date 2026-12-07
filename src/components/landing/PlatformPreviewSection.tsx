import { SectionHeading } from "./SectionHeading";
import { DashboardMockup } from "./DashboardMockup";
import { WebsiteMockup } from "./WebsiteMockup";
import { IconLaptop, IconScreen } from "./icons";

const dashboardPoints = [
  "Overview",
  "Requests",
  "Appointments",
  "Invoices",
  "Services",
  "Sales summary",
];

const websitePoints = [
  "Business information",
  "Services",
  "About",
  "Booking",
  "Customer request form",
];

export function PlatformPreviewSection() {
  return (
    <section id="platform-preview" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Platform preview"
          title="One platform, two experiences."
          description="Business owners manage everything from the dashboard, while customers browse and book on a clean public website."
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-golden text-ink">
                <IconLaptop className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-bold text-ink">Owner Dashboard</h3>
            </div>
            <DashboardMockup />
            <ul className="mt-4 flex flex-wrap gap-2">
              {dashboardPoints.map((point) => (
                <li
                  key={point}
                  className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-brown/70 ring-1 ring-butter"
                >
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-brown/50">
              Illustrative preview — not the actual application.
            </p>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-butter text-brown">
                <IconScreen className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-bold text-ink">
                Public Business Website
              </h3>
            </div>
            <WebsiteMockup />
            <ul className="mt-4 flex flex-wrap gap-2">
              {websitePoints.map((point) => (
                <li
                  key={point}
                  className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-brown/70 ring-1 ring-butter"
                >
                  {point}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-brown/50">
              Illustrative preview — not the actual application.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
