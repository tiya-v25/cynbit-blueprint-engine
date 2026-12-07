import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <span className="chip">Blueprint not found</span>
      <h1 className="mt-6 text-4xl font-extrabold">We couldn&apos;t find that blueprint</h1>
      <p className="mt-4 text-muted">The link may be mistyped, or the blueprint was created on a demo server that has since restarted.</p>
      <Link href="/blueprint" className="btn-primary mt-8">
        Create a new blueprint
      </Link>
    </div>
  );
}
