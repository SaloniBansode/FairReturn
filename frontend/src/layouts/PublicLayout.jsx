import { NavLink, Outlet } from 'react-router-dom'
import { SearchCheck } from 'lucide-react'

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-bold text-navy-950">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white"><SearchCheck size={18} /></span>
            FairReturn
          </NavLink>
          <nav className="flex items-center gap-2">
            <NavLink to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Sign in</NavLink>
            <NavLink to="/register" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Create account</NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-slate-100 px-5 py-8 text-center text-sm text-slate-500">
        © 2026 FairReturn. Fair verification for modern commerce.
      </footer>
    </div>
  )
}
