import Link from "next/link";
import {
  Landmark,
  Wallet,
  ShieldCheck,
  ArrowRight,
  Globe,
  Eye,
  Ban,
  CircleDollarSign,
  Users,
  Store,
} from "lucide-react";

const STEPS = [
  {
    icon: Users,
    title: "Sponsor Creates Purse",
    description:
      "Deposit funds with built-in restrictions: allowed merchants, spending limits, and optional expiry dates.",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
  },
  {
    icon: Store,
    title: "Beneficiary Spends",
    description:
      "The beneficiary can only spend at pre-approved merchants. Every transaction is verified on-chain.",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
  },
  {
    icon: CircleDollarSign,
    title: "Sponsor Reclaims",
    description:
      "Unspent funds return automatically to the sponsor. No middleman, no disputes.",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Programmable Restrictions",
    description: "Whitelist specific merchants, set spending limits, and define expiry dates per purse.",
  },
  {
    icon: Globe,
    title: "On-Chain Enforcement",
    description: "Rules are enforced by Soroban smart contracts, not trusted intermediaries.",
  },
  {
    icon: Eye,
    title: "Real-Time Transparency",
    description: "Every transaction and balance is publicly verifiable on the Stellar ledger.",
  },
  {
    icon: Ban,
    title: "No Middleman",
    description: "Eliminate closed-loop card networks and manual reconciliation with trustless programmable money.",
  },
];

const PROBLEMS = [
  "Closed-loop benefit cards that lock funds to specific vendors",
  "Travel advances that require manual expense reconciliation",
  "Grants and subsidies with no verifiable spending compliance",
  "Corporate cards with no per-merchant spending controls",
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-emerald-500/5 blur-3xl" />
          <div className="absolute right-0 top-1/3 h-[400px] w-[400px] rounded-full bg-blue-500/5 blur-3xl" />
        </div>

        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 text-sm text-emerald-400">
              <Landmark className="h-4 w-4" />
              Built on Stellar + Soroban
            </div>

            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
              <span className="bg-gradient-to-r from-emerald-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent">
                Earmark
              </span>
              <span className="block text-slate-100">: Purpose-Bound Money on Stellar</span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
              Programmable money that goes where you intend. Create restricted purses that
              beneficiaries can only spend at your approved merchants &mdash; enforced by smart contracts, not trust.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-500 hover:shadow-emerald-500/30"
              >
                <Wallet className="h-5 w-5" />
                Connect Your Wallet
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-6 py-3 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
              >
                Learn More
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-bold text-slate-100 sm:text-3xl">
            The Problem with Unrestricted Funds
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
            Traditional money transfers come with no guarantees about how funds will be used.
          </p>
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {PROBLEMS.map((problem) => (
              <div
                key={problem}
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-5"
              >
                <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                <span className="text-sm text-slate-300">{problem}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-bold text-slate-100 sm:text-3xl">
            How It Works
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
            Three simple steps powered by smart contracts on Stellar.
          </p>

          <div className="relative mt-16">
            <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-emerald-500/40 via-blue-500/40 to-amber-500/40 lg:block" />

            <div className="grid gap-8 lg:grid-cols-3">
              {STEPS.map((step, i) => (
                <div key={step.title} className="relative">
                  <div className="flex flex-col items-center text-center">
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-2xl ${step.bg} ring-1 ring-white/5`}
                    >
                      <step.icon className={`h-8 w-8 ${step.color}`} />
                    </div>
                    <div className="mt-2 text-xs font-bold uppercase tracking-widest text-slate-600">
                      Step {i + 1}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-slate-100">{step.title}</h3>
                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-400">
                      {step.description}
                    </p>
                  </div>
                  {i < STEPS.length - 1 && (
                    <ArrowRight className="pointer-events-none absolute left-1/2 top-8 hidden h-5 w-5 -translate-x-1/2 text-slate-700 lg:block" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-bold text-slate-100 sm:text-3xl">
            Key Features
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-slate-400">
            Purpose-bound money built for transparency and control.
          </p>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border border-slate-800 bg-slate-900/50 p-6 transition-colors hover:border-slate-700 hover:bg-slate-900"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 transition-colors group-hover:bg-emerald-500/20">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-100">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-3xl font-bold text-slate-100 sm:text-4xl">
            Ready to Try Purpose-Bound Money?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-slate-400">
            Connect your Stellar wallet and create your first earmarked purse in seconds.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-500 hover:shadow-emerald-500/30"
            >
              <Wallet className="h-5 w-5" />
              Connect Your Wallet
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Landmark className="h-4 w-4" />
            Earmark &mdash; Built on Stellar
          </div>
          <p className="text-xs text-slate-600">
            Purpose-bound money enforced by Soroban smart contracts.
          </p>
        </div>
      </footer>
    </div>
  );
}
