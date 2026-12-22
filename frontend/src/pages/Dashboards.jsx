import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Box, ClipboardCheck, PackageCheck, RotateCcw, ShieldAlert, ShoppingBag, Users, WalletCards } from 'lucide-react'
import { Badge, Card, PageHeader, StatCard, TableCard } from '../components/UI'

const trend = [
  { name: 'Jan', returns: 18 }, { name: 'Feb', returns: 25 }, { name: 'Mar', returns: 21 },
  { name: 'Apr', returns: 32 }, { name: 'May', returns: 28 }, { name: 'Jun', returns: 36 },
]

export function CustomerDashboard() {
  return (
    <>
      <PageHeader title="Customer dashboard" description="Sample data preview — not connected to live orders." action={<Link to="/returns" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Request a return</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active orders" value="6" icon={ShoppingBag} />
        <StatCard label="Open returns" value="2" icon={RotateCcw} tone="amber" />
        <StatCard label="Completed" value="11" icon={PackageCheck} tone="green" />
        <StatCard label="Appeals" value="1" icon={ShieldAlert} tone="red" />
      </div>
      <div className="mt-5"><TableCard title="Recent returns" headers={['Return', 'Product', 'Reason', 'Status']} rows={[
        [<strong className="text-slate-900">FR-1048</strong>, 'Canvas trainers', 'Damaged received', <Badge tone="amber">Under inspection</Badge>],
        [<strong className="text-slate-900">FR-1031</strong>, 'Linen shirt', 'Wrong size', <Badge tone="green">Approved</Badge>],
        [<strong className="text-slate-900">FR-1024</strong>, 'Wireless earbuds', 'Missing accessories', <Badge tone="blue">Evidence requested</Badge>],
      ]} /></div>
    </>
  )
}

export function SellerDashboard() {
  return (
    <>
      <PageHeader title="Seller dashboard" description="Sample data preview — product and return totals are illustrative." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value="284" icon={ShoppingBag} />
        <StatCard label="Return requests" value="42" icon={RotateCcw} tone="amber" />
        <StatCard label="Under inspection" value="8" icon={ClipboardCheck} />
        <StatCard label="Financial impact" value="$3.8k" icon={WalletCards} tone="green" note="Estimated preview" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="p-5"><h2 className="font-semibold">Return trends</h2><p className="mt-1 text-xs text-slate-400">Illustrative monthly sample</p><div className="mt-5 h-64"><ResponsiveContainer><AreaChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip /><Area type="monotone" dataKey="returns" stroke="#2563eb" fill="#dbeafe" /></AreaChart></ResponsiveContainer></div></Card>
        <Card className="p-5"><h2 className="font-semibold">Potential discrepancies</h2><div className="mt-5 space-y-4">{[['Potential mismatch','5','red'],['Missing accessories','3','amber'],['Visible damage','7','blue']].map(([label,count,tone]) => <div key={label} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><span className="text-sm text-slate-600">{label}</span><Badge tone={tone}>{count}</Badge></div>)}</div></Card>
      </div>
    </>
  )
}

export function InspectorDashboard() {
  return (
    <>
      <PageHeader title="Inspector workspace" description="Sample assignments and inspection status." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Assigned tasks" value="7" icon={ClipboardCheck} />
        <StatCard label="Awaiting report" value="4" icon={RotateCcw} tone="amber" />
        <StatCard label="Completed today" value="3" icon={PackageCheck} tone="green" />
      </div>
      <div className="mt-5"><TableCard title="Assigned inspections" headers={['Task','Product','Priority','Due']} rows={[
        [<strong>INS-208</strong>, 'Noise-cancelling headphones', <Badge tone="red">High</Badge>, 'Today, 2:30 PM'],
        [<strong>INS-207</strong>, 'Cotton jacket', <Badge tone="amber">Medium</Badge>, 'Tomorrow'],
        [<strong>INS-204</strong>, 'Smart watch', <Badge tone="green">Standard</Badge>, 'Friday'],
      ]} /></div>
    </>
  )
}

export function AdminDashboard() {
  return (
    <>
      <PageHeader title="Administration" description="Sample platform metrics — not live operational data." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" value="1,248" icon={Users} />
        <StatCard label="Products" value="386" icon={Box} />
        <StatCard label="Active returns" value="74" icon={RotateCcw} tone="amber" />
        <StatCard label="Disputed decisions" value="9" icon={ShieldAlert} tone="red" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card className="p-5"><h2 className="font-semibold">Monthly platform activity</h2><div className="mt-5 h-64"><ResponsiveContainer><BarChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="returns" fill="#2563eb" radius={[5,5,0,0]} /></BarChart></ResponsiveContainer></div></Card>
        <TableCard title="Items requiring review" headers={['Item','Type','Status']} rows={[
          [<strong>USR-8821</strong>, 'Role change', <Badge tone="amber">Pending</Badge>],
          [<strong>FR-1048</strong>, 'Appeal', <Badge tone="red">Escalated</Badge>],
          [<strong>POL-031</strong>, 'Policy update', <Badge tone="blue">Review</Badge>],
        ]} />
      </div>
    </>
  )
}
