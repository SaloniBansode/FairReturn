import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Camera, ClipboardCheck, Scale, ShieldCheck, Users } from 'lucide-react'
import { Card } from '../components/UI'

export default function LandingPage() {
  return (
    <main>
      <section className="overflow-hidden bg-gradient-to-b from-slate-50 to-white px-5 py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
              <ShieldCheck size={16} /> Transparent return verification
            </div>
            <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-navy-950 sm:text-6xl">
              Fair decisions for every return.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              FairReturn connects customers, sellers and inspection teams with clear evidence,
              consistent policies and human-reviewed decisions.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-blue-700">
                Start a return <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">
                View platform
              </Link>
            </div>
          </div>
          <Card className="p-5 shadow-xl shadow-slate-200/60 sm:p-8">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-slate-500">Return overview</p><p className="mt-1 text-xl font-bold">FR-2026-1048</p></div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">Under review</span>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[['Evidence', 'Submitted', 'text-blue-700'], ['AI assistance', 'Reviewing', 'text-amber-700'], ['Decision', 'Human review', 'text-slate-700']].map(([title, status, color]) =>
                <div key={title} className="rounded-lg border border-slate-100 p-3"><p className="text-xs text-slate-400">{title}</p><p className={`mt-2 text-sm font-bold ${color}`}>{status}</p></div>)}
            </div>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              AI findings are recommendations. Inspectors and authorized reviewers make final decisions with evidence and policy context.
            </div>
          </Card>
        </div>
      </section>
      <section className="px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">Built for trust</p>
          <h2 className="mt-3 text-3xl font-bold text-navy-950">One evidence-led process for everyone</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              [Camera, 'Clear evidence', 'Customers provide photographs and documents in a guided workflow.'],
              [Scale, 'Policy-aware review', 'Decisions consider applicable return policies and statutory rights.'],
              [BadgeCheck, 'Human accountability', 'Disputed or uncertain cases receive human review and an explanation.'],
            ].map(([Icon, title, text]) => (
              <Card key={title} className="p-6"><span className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Icon size={20} /></span><h3 className="mt-5 font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{text}</p></Card>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
