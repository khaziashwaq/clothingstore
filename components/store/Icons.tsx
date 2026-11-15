/** One small line-icon set (1.6px stroke) so every icon shares a visual language. Decorative: pair with visible text. */
type P = { className?: string };
const base = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
export const SearchIcon = ({ className }: P) => <svg {...base} className={className}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>;
export const BagIcon = ({ className }: P) => <svg {...base} className={className}><path d="M5 8h14l-1.2 12H6.2L5 8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>;
export const HeartIcon = ({ className }: P) => <svg {...base} className={className}><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" /></svg>;
export const HomeIcon = ({ className }: P) => <svg {...base} className={className}><path d="M4 11l8-6.5 8 6.5V20H4z" /><path d="M10 20v-5h4v5" /></svg>;
export const GridIcon = ({ className }: P) => <svg {...base} className={className}><rect x="4" y="4" width="7" height="9" /><rect x="13" y="4" width="7" height="5" /><rect x="13" y="11" width="7" height="9" /><rect x="4" y="15" width="7" height="5" /></svg>;
export const UserIcon = ({ className }: P) => <svg {...base} className={className}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" /></svg>;
