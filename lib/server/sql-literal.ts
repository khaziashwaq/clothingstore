/** A SQL string literal. Ids are uuids; anything else that isn't plain text is refused. */
export function literal(value: string) {
  if (!/^[\w-]*$/.test(value)) throw new Error("Unexpected characters in a context id");
  return `'${value}'`;
}
