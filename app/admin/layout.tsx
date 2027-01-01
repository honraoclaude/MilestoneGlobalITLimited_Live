import { inter } from '../fonts'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${inter.className} min-h-screen bg-mgil-bg text-slate-200`}>{children}</div>
}
