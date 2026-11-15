/** Only same-site paths, so a crafted ?redirectTo= cannot send people to another site. */
export const safeRedirect = (value: string | null | undefined) =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/account";
