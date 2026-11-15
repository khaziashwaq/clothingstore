import { redirect } from "next/navigation";

/** Search lives on the shop page, where it combines with the filters. */
export default function SearchPage() {
  redirect("/shop");
}
