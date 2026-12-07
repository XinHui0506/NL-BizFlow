import { SectionHeading } from "./SectionHeading";
import {
  IconCalendarX,
  IconChatScatter,
  IconFolderScatter,
  IconGlobeOff,
} from "./icons";

const problems = [
  {
    icon: IconGlobeOff,
    title: "No professional online presence",
    description:
      "Customers can't find clear information about your services, prices or how to reach you — so they book elsewhere.",
  },
  {
    icon: IconChatScatter,
    title: "Scattered communication",
    description:
      "Bookings arrive through WhatsApp, phone calls and DMs, and details get lost across conversations.",
  },
  {
    icon: IconCalendarX,
    title: "Manual appointment coordination",
    description:
      "Scheduling by hand leads to double bookings, missed slots and long back-and-forth just to confirm a time.",
  },
  {
    icon: IconFolderScatter,
    title: "Disorganised service information",
    description:
      "Services, pricing and customer details live in notebooks and chats, with no single place to keep them.",
  },
];

export function ProblemSection() {
  return (
    <section id="problem" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="The problem"
          title="Running a service business shouldn't be this scattered."
          description="Sound familiar? These everyday struggles slow small service businesses down."
        />

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {problems.map((problem) => (
            <li
              key={problem.title}
              className="rounded-2xl border border-brown/10 bg-cream p-6 transition-all duration-300 hover:-translate-y-1 hover:border-golden/40 hover:shadow-lg hover:shadow-golden/20"
            >
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-butter text-brown transition-colors duration-300 group-hover:bg-gold">
                <problem.icon className="h-6 w-6" />
              </span>
              <h3 className="text-base font-semibold text-ink">
                {problem.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-brown/70">
                {problem.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
