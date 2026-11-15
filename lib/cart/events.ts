/** The header, product pages and quick view open the bag drawer through this one event. */
export const OPEN_BAG = "bag:open";
export const openBag = () => window.dispatchEvent(new Event(OPEN_BAG));
