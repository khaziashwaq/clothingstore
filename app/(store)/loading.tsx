/**
 * Shown the instant a link is clicked, while the next page is fetched: a moving
 * bar under the header and the rough shape of a page, so a click always answers.
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-[1440px] px-4 pt-6 md:px-8">
      <div aria-hidden className="page-progress fixed inset-x-0 top-0 z-50 h-[3px]" />
      <div className="skeleton h-14 w-2/3 max-w-xl md:h-20" />
      <div className="skeleton mt-3 h-4 w-40" />
      <ul aria-hidden className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex flex-col gap-3">
            <div className="skeleton aspect-[3/4]" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-4 w-1/3" />
          </li>
        ))}
      </ul>
    </div>
  );
}
