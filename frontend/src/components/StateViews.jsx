/**
 * Reusable loading/empty/error states shared across pages.
 */

export function Spinner({ label = 'Memuat data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-app-muted">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-app-text/20 border-t-app-accent" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function ErrorState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-app-muted">
      <p className="text-sm font-medium text-red-500">Gagal memuat data</p>
      <p className="text-xs">{message}</p>
    </div>
  )
}

export function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-app-muted">
      <p className="text-sm font-medium">{message}</p>
    </div>
  )
}
