import { notFound } from "next/navigation";

/** Any address without a page of its own shows the localized 404. */
export default function CatchAll() {
  notFound();
}
