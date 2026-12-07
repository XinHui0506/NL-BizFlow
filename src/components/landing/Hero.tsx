import { IconArrowRight, IconSparkle } from "./icons";
import { ButtonLink } from "./Button";
import { DashboardMockup } from "./DashboardMockup";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-dots">
      {/* Decorative shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-butter/80 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-gold/40 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 hidden h-16 w-16 -rotate-12 rounded-2xl bg-butter/70 lg:block"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:gap-10 lg:pb-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brown shadow-sm ring-1 ring-butter">
            <IconSparkle className="h-4 w-4 text-golden" />
            For appointment-based service businesses
          </p>

          <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
            Your Business,{" "}
            <span className="relative inline-block">
              <span className="relative z-10">Online</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0.5 z-0 h-3 rounded-sm bg-gold"
              />
            </span>{" "}
            and Organised.
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-brown/80">
            Create a professional business website and manage your services,
            appointments and customers — all from one platform.
          </p>

          <p className="mt-4 max-w-xl text-sm leading-6 text-brown/60">
            Built for beauty salons, repair services, cleaners, tutors,
            photographers and other appointment-based businesses.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/owner/register" size="lg" ariaLabel="Get started with NL BizFlow">
              Get Started
              <IconArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="#features" variant="secondary" size="lg" ariaLabel="Explore the features of NL BizFlow">
              Explore Features
            </ButtonLink>
          </div>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 right-6 hidden h-12 w-12 rotate-12 rounded-2xl bg-gold/80 lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 left-8 hidden h-10 w-10 -rotate-6 rounded-full bg-butter lg:block"
          />
          <DashboardMockup />
          <p className="mt-3 text-center text-xs text-brown/50">
            Illustrative preview of the Owner Dashboard
          </p>
        </div>
      </div>
    </section>
  );
}
