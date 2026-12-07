import { ButtonLink } from "./Button";
import { IconArrowRight, IconSparkle } from "./icons";

export function FinalCtaSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brown px-6 py-14 text-center sm:px-12 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-gold/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-12 h-56 w-56 rounded-full bg-golden/25 blur-2xl"
          />
          <div className="bg-dots-light pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink">
              <IconSparkle className="h-4 w-4" />
              Start today
            </p>
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to Bring Your Business Online?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-butter/80 sm:text-lg">
              Create your business website and manage your services with NL
              BizFlow.
            </p>
            <div className="mt-8">
              <ButtonLink
                href="/owner/register"
                variant="onDark"
                size="lg"
                ariaLabel="Get started with NL BizFlow today"
              >
                Get Started
                <IconArrowRight className="h-4 w-4" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
