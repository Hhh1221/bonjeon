import Link from "next/link";
import { UiText } from "@/components/UiText";

export default function NotFound() {
  return (
    <main className="plain-page">
      <h1>
        <UiText k="notFoundTitle" />
      </h1>
      <p>
        <UiText k="notFoundBody" />
      </p>
      <Link href="/claw">
        <UiText k="backMachine" />
      </Link>
      <p>
        <UiText k="sourceLine" />
      </p>
    </main>
  );
}
