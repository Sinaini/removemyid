import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">This page doesn't exist</h1>
      <p className="mt-4 text-ink-300">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          to="/redact"
          className="rounded-lg bg-signal-500 px-5 py-3 text-base font-semibold text-accent-ink transition duration-300 hover:bg-signal-400"
        >
          Redact a file
        </Link>
        <Link to="/" className="px-5 py-3 text-base font-medium text-ink-300 transition duration-300 hover:text-ink-50">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
