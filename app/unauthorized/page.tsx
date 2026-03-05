import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-sm rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-neutral-900 shadow-sm p-8 flex flex-col gap-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-red-600 dark:text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Access Denied</h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Your account is not authorised to access this system. Contact an administrator to request access.
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-foreground transition-colors"
        >
          ← Back to login
        </Link>
      </div>
    </div>
  );
}
