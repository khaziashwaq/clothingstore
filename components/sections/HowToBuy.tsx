const STEPS = [
  { title: "Browse", body: "Find your piece and check its measurements against something you own." },
  { title: "DM / Pre-book", body: "Message @ssncee on Instagram with the piece you want." },
  { title: "Pay", body: "We confirm it’s yours and send the payment details in the DM." },
  { title: "Ships worldwide", body: "Your piece ships from India to wherever you are." },
];

export function HowToBuy() {
  return (
    <section aria-labelledby="how-title" className="px-5 py-16 md:px-10 md:py-24">
      <h2 id="how-title" className="font-heading chrome-text text-3xl md:text-5xl">
        How to buy
      </h2>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="glass flex min-h-52 flex-col p-5">
            <span className="text-sm text-glow tabular-nums">{index + 1} / {STEPS.length}</span>
            <h3 className="font-heading mt-12 text-lg text-white">{step.title}</h3>
            <p className="mt-2 text-sm">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
