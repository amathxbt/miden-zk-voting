import { Link } from 'react-router-dom'
import { usePolls } from '../contexts/PollContext'
import { useWallet } from '../contexts/WalletContext'

const FEATURES = [
  {
    icon: '🔐',
    title: 'STARK Zero-Knowledge Proofs',
    desc: 'Every vote is protected by a Winterfell STARK proof. Post-quantum secure, no trusted setup required.',
    tag: 'miden-zk-primitives',
  },
  {
    icon: '⛓️',
    title: 'On-Chain via Miden Notes',
    desc: 'Votes are submitted as P2ID notes to poll contract accounts on Miden Testnet. Fully verifiable on-chain.',
    tag: 'Miden VM',
  },
  {
    icon: '🚫',
    title: 'Double-Vote Prevention',
    desc: 'Nullifiers derived from H(secretKey || voterIndex) are committed on-chain, preventing any replay attacks.',
    tag: 'nullifier.rs',
  },
  {
    icon: '🎭',
    title: 'Anonymous by Default',
    desc: 'Only the commitment H(choice || salt) is revealed. Your actual vote choice stays private forever.',
    tag: 'commitment.rs',
  },
  {
    icon: '🔗',
    title: 'Miden Wallet Connect',
    desc: 'Native integration with Miden Wallet, Miden Web Wallet, and Para MPC (no seed phrase).',
    tag: 'wallet-adapter',
  },
  {
    icon: '✅',
    title: 'Publicly Verifiable',
    desc: 'Anyone can verify the STARK proof in milliseconds. Proofs are ~50–200KB and include full audit trail.',
    tag: 'Goldilocks field',
  },
]

const ZK_FLOW_STEPS = [
  { label: 'Vote Choice', color: 'from-purple-500 to-purple-600', icon: '🗳️' },
  { label: 'Commitment\nH(choice || salt)', color: 'from-purple-600 to-indigo-600', icon: '🔑' },
  { label: 'Nullifier\nH(sk || idx)', color: 'from-indigo-600 to-blue-600', icon: '🚫' },
  { label: 'STARK Proof\n~100KB', color: 'from-blue-600 to-cyan-600', icon: '⚡' },
  { label: 'On-Chain Note\nMiden Testnet', color: 'from-cyan-600 to-teal-500', icon: '⛓️' },
]

export default function HomePage() {
  const { polls, loading } = usePolls()
  const { connected } = useWallet()

  const activePolls = polls.filter(p => p.status === 'Active')
  const totalVotes = polls.reduce((s, p) => s + p.totalVotes, 0)
  const totalProofs = totalVotes // 1 proof per vote

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero */}
      <div className="text-center mb-20">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-mono mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
          Built on Miden VM · miden-zk-primitives · STARK Proofs
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold text-white mb-5 leading-tight">
          Vote{' '}
          <span className="bg-gradient-to-r from-purple-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
            Privately
          </span>
          ,<br />
          Verified{' '}
          <span className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent">
            Publicly
          </span>
        </h1>

        <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed mb-8">
          MidenVote uses{' '}
          <a href="https://github.com/amathxbt/miden-zk-primitives" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">
            miden-zk-primitives
          </a>
          {' '}to generate STARK proofs for every vote.
          Your choice stays private; the proof stays on-chain. No trusted setup. Post-quantum secure.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/polls" className="btn-primary text-base px-8 py-3.5">
            🗳️ Explore Polls
          </Link>
          {connected ? (
            <Link to="/create" className="btn-secondary text-base px-8 py-3.5">
              ✚ Create Poll
            </Link>
          ) : (
            <a href="https://github.com/amathxbt/miden-zk-primitives" target="_blank" rel="noopener noreferrer"
              className="btn-secondary text-base px-8 py-3.5">
              📦 View ZK Primitives
            </a>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-20">
        {[
          { label: 'Active Polls', value: loading ? '...' : activePolls.length.toString(), icon: '🗳️' },
          { label: 'Total Votes', value: loading ? '...' : totalVotes.toLocaleString(), icon: '📊' },
          { label: 'STARK Proofs', value: loading ? '...' : totalProofs.toLocaleString(), icon: '🔐' },
          { label: 'Network', value: 'Testnet', icon: '⛓️' },
        ].map(stat => (
          <div key={stat.label} className="card text-center">
            <div className="text-2xl mb-2">{stat.icon}</div>
            <div className="text-2xl font-bold gradient-text">{stat.value}</div>
            <div className="text-xs text-slate-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* ZK Flow Diagram */}
      <div className="mb-20">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">How ZK Voting Works</h2>
          <p className="text-slate-500 text-sm">
            Powered by{' '}
            <a href="https://github.com/amathxbt/miden-zk-primitives" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline font-mono">
              miden-zk-primitives
            </a>
            {' '}· Winterfell STARK backend · Goldilocks field
          </p>
        </div>

        <div className="glass p-6 rounded-2xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 overflow-x-auto">
            {ZK_FLOW_STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-3 flex-shrink-0">
                <div className={`flex flex-col items-center text-center w-28`}>
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} bg-opacity-20 flex items-center justify-center text-2xl mb-2 shadow-lg`}>
                    {s.icon}
                  </div>
                  <span className="text-xs text-slate-300 font-medium whitespace-pre-line leading-tight">{s.label}</span>
                </div>
                {i < ZK_FLOW_STEPS.length - 1 && (
                  <span className="text-slate-600 text-xl hidden sm:block">→</span>
                )}
              </div>
            ))}
          </div>

          {/* MASM snippet */}
          <div className="mt-6 pt-5 border-t border-white/8">
            <p className="text-xs text-slate-500 mb-2 font-mono">// Miden Assembly (commitment.rs)</p>
            <div className="proof-box text-slate-300">
              <span className="text-purple-400">begin</span>{'\n'}
              {'  '}<span className="text-cyan-400">push.{'{vote_choice}'}</span>{'  '}<span className="text-slate-500">// secret vote</span>{'\n'}
              {'  '}<span className="text-cyan-400">push.{'{salt}'}</span>{'         '}<span className="text-slate-500">// random blinding</span>{'\n'}
              {'  '}<span className="text-yellow-400">hperm</span>{'              '}<span className="text-slate-500">// RPO hash: H(choice || salt)</span>{'\n'}
              {'  '}<span className="text-slate-500">// stack top = commitment (public)</span>{'\n'}
              <span className="text-purple-400">end</span>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-white mb-2">Everything You Need</h2>
          <p className="text-slate-500 text-sm">Production-quality ZK primitives, real Miden integration</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(f => (
            <div key={f.title} className="card glass-hover">
              <div className="text-2xl mb-3">{f.icon}</div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-white text-sm">{f.title}</h3>
                <span className="badge bg-purple-500/10 text-purple-400 border border-purple-500/15 text-xs flex-shrink-0 font-mono">{f.tag}</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="text-center">
        <div className="glass gradient-border p-8 rounded-2xl inline-block w-full max-w-xl">
          <h3 className="text-xl font-bold text-white mb-3">Ready to Vote Anonymously?</h3>
          <p className="text-slate-400 text-sm mb-6">
            Connect your Miden wallet and cast your first ZK-verified vote on-chain.
          </p>
          <Link to="/polls" className="btn-primary text-sm px-8 py-3">
            View Active Polls →
          </Link>
        </div>
      </div>
    </div>
  )
}
