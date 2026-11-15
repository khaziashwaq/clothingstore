import { SplitReveal } from "@/components/motion/SplitReveal";

const STEPS = [
  { title: "Browse", body: "Find your piece and check the measurements fit you." },
  { title: "DM / Pre-book", body: "Message @ssncee on Instagram with the piece you want." },
  { title: "Pay", body: "We confirm it’s yours and send the payment details in the DM." },
  { title: "Ships worldwide", body: "Your piece ships from India to wherever you are." },
];

export function HowToBuy() {
  return (
    <section aria-labelledby="how-title" className="px-5 py-16 md:px-10 md:py-24">
      <SplitReveal id="how-title" className="font-heading text-section text-white" lineClassName="chrome-text chrome-line">
        How to buy
      </SplitReveal>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="glass flex min-h-72 flex-col p-6">
            <span className="font-heading text-6xl text-transparent [-webkit-text-stroke:1px_var(--color-glow)]">
              {index + 1}
            </span>
            <h3 className="font-title mt-auto text-2xl text-white">{step.title}</h3>
            <p className="mt-2 text-base">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
