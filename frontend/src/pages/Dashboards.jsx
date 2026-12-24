import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Box, ClipboardCheck, PackageCheck, RotateCcw, ShieldAlert, ShoppingBag, Users } from 'lucide-react'
import { Badge, Card, PageHeader, StatCard, TableCard, UnavailableNotice } from '../components/UI'
import { api } from '../services/api'
import { apiErrorMessage } from '../services/apiError'

function useDashboardSummary() {
  const [state, setState] = useState({ summary: null, loading: true, error: '' })

  useEffect(() => {
    let active = true
    api.get('/dashboard')
      .then(response => {
        if (active) setState({ summary: response.data.data.summary, loading: false, error: '' })
      })
      .catch(error => {
        if (active) {
          setState({
            summary: null,
            loading: false,
            error: apiErrorMessage(error, 'Unable to load dashboard data.'),
          })
        }
      })

    return () => { active = false }
  }, [])

  return state
}

function DashboardState({ title, loading, error }) {
  if (!loading && !error) return null

  return (
    <>
      <PageHeader title={title} />
      {loading
        ? <p role="status" className="py-10 text-center text-sm text-slate-500">Loading dashboard…</p>
        : <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </>
  )
}

function returnStatusTone(status) {
  if (status === 'approved' || status === 'completed') return 'green'
  if (status === 'rejected') return 'red'
  if (status === 'requested' || status === 'appealed') return 'amber'
  return 'blue'
}

export function CustomerDashboard() {
  const { summary, loading, error } = useDashboardSummary()
  if (loading || error) return <DashboardState title="Customer dashboard" loading={loading} error={error} />

  return (
    <>
      <PageHeader title="Customer dashboard" description="A summary of your orders and return requests." action={<Link to="/returns" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Request a return</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active orders" value={summary.stats.activeOrders} icon={ShoppingBag} />
        <StatCard label="Open returns" value={summary.stats.openReturns} icon={RotateCcw} tone="amber" />
        <StatCard label="Completed orders" value={summary.stats.completedOrders} icon={PackageCheck} tone="green" />
        <StatCard label="Open appeals" value={summary.stats.appeals} icon={ShieldAlert} tone="red" />
      </div>
      <div className="mt-5">
        {summary.recentReturns.length === 0
          ? <Card className="p-8 text-center text-sm text-slate-500">You have no return requests yet.</Card>
          : <TableCard title="Recent returns" headers={['Order', 'Product', 'Reason', 'Status']} rows={summary.recentReturns.map(returnRequest => [
            <strong className="text-slate-900">{returnRequest.orderNumber}</strong>,
            returnRequest.productName,
            returnRequest.reason.replaceAll('_', ' '),
            <Badge tone={returnStatusTone(returnRequest.status)}>{returnRequest.status.replaceAll('_', ' ')}</Badge>,
          ])} />}
      </div>
    </>
  )
}

export function SellerDashboard() {
  const { summary, loading, error } = useDashboardSummary()
  if (loading || error) return <DashboardState title="Seller dashboard" loading={loading} error={error} />

  return (
    <>
      <PageHeader title="Seller dashboard" description="Live order, product, and return-request totals for your catalogue." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={summary.stats.totalOrders} icon={ShoppingBag} />
        <StatCard label="Return requests" value={summary.stats.returnRequests} icon={RotateCcw} tone="amber" />
        <StatCard label="Under review" value={summary.stats.underReview} icon={ClipboardCheck} />
        <StatCard label="Active products" value={summary.stats.activeProducts} icon={Box} tone="green" />
      </div>
      <div className="mt-5">
        <Card className="p-5">
          <h2 className="font-semibold">Return trends</h2>
          <p className="mt-1 text-xs text-slate-400">Return requests submitted in the last six months.</p>
          <div className="mt-5 h-64"><ResponsiveContainer><AreaChart data={summary.returnTrend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="returns" stroke="#2563eb" fill="#dbeafe" /></AreaChart></ResponsiveContainer></div>
        </Card>
      </div>
    </>
  )
}

export function InspectorDashboard() {
  return (
    <>
      <PageHeader title="Inspector workspace" />
      <UnavailableNotice
        title="Inspector dashboard unavailable"
        message="Inspection assignments and reporting are not implemented yet. No sample assignments or status are shown."
      />
    </>
  )
}

export function AdminDashboard() {
  const { summary, loading, error } = useDashboardSummary()
  if (loading || error) return <DashboardState title="Administration" loading={loading} error={error} />

  return (
    <>
      <PageHeader title="Administration" description="Live platform totals and return activity." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" value={summary.stats.users} icon={Users} />
        <StatCard label="Products" value={summary.stats.products} icon={Box} />
        <StatCard label="Active returns" value={summary.stats.activeReturns} icon={RotateCcw} tone="amber" />
        <StatCard label="Open appeals" value={summary.stats.disputedDecisions} icon={ShieldAlert} tone="red" />
      </div>
      <div className="mt-5">
        <Card className="p-5">
          <h2 className="font-semibold">Return activity</h2>
          <p className="mt-1 text-xs text-slate-400">Return requests submitted in the last six months.</p>
          <div className="mt-5 h-64"><ResponsiveContainer><BarChart data={summary.returnTrend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="returns" fill="#2563eb" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
      </div>
    </>
  )
}
