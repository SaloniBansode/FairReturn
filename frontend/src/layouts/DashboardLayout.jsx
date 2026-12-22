import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell, Box, ClipboardCheck, LayoutDashboard, LogOut, Menu, PackageCheck,
  ReceiptText, RotateCcw, SearchCheck, ShieldAlert, Users, ScrollText,
  BarChart3, FileSearch, X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'

const navigationByRole = {
  customer: [
    ['Dashboard', '/customer', LayoutDashboard],
    ['Products', '/products', Box],
    ['Orders', '/orders', ReceiptText],
    ['Return requests', '/returns', RotateCcw],
    ['Appeals', '/appeals', ShieldAlert],
    ['Notifications', '/notifications', Bell],
    ['Profile', '/profile', Users],
  ],
  seller: [
    ['Dashboard', '/seller', LayoutDashboard],
    ['Products', '/products', Box],
    ['Orders', '/orders', ReceiptText],
    ['Return requests', '/returns', RotateCcw],
    ['AI verification', '/verification', FileSearch],
    ['Reports', '/reports', BarChart3],
    ['Notifications', '/notifications', Bell],
    ['Profile', '/profile', Users],
  ],
  inspector: [
    ['Dashboard', '/inspector', LayoutDashboard],
    ['Inspections', '/inspection', ClipboardCheck],
    ['Return requests', '/returns', RotateCcw],
    ['Notifications', '/notifications', Bell],
    ['Profile', '/profile', Users],
  ],
  admin: [
    ['Dashboard', '/admin', LayoutDashboard],
    ['Users & roles', '/admin/users', Users],
    ['Products', '/products', Box],
    ['Orders', '/orders', ReceiptText],
    ['Inspections', '/inspection', PackageCheck],
    ['Appeals', '/appeals', ShieldAlert],
    ['AI verification', '/verification', FileSearch],
    ['Audit logs', '/audit', ScrollText],
    ['Reports', '/reports', BarChart3],
    ['Notifications', '/notifications', Bell],
    ['Profile', '/profile', Users],
  ],
}

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const { notifications } = useApp()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const unread = notifications.filter(item => item.unread).length
  const navigation = navigationByRole[user.role] || []
  const initials = user.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  const signOut = async () => {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      navigate('/login', {
        replace: true,
        state: {
          logoutWarning: 'This device is signed out, but the server could not revoke the token. It may remain valid until it expires.',
        },
      })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {open && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-bold text-navy-950">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white"><SearchCheck size={18} /></span>
            FairReturn
          </NavLink>
          <button aria-label="Close sidebar" className="lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav className="space-y-1 p-3">
          {navigation.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === '/customer' || path === '/seller' || path === '/inspector' || path === '/admin'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 border-t border-slate-100 p-3">
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700">
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button aria-label="Open sidebar" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm font-medium capitalize text-slate-500 sm:inline">{user.role}</span>
            <NavLink to="/notifications" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
              <Bell size={20} />
              {unread > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-red-500 ring-2 ring-white" />}
            </NavLink>
            <NavLink to="/profile" aria-label="Your profile" className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{initials}</NavLink>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
