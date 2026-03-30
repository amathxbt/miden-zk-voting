import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-white/8 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-sm">🗳️</div>
              <span className="font-bold text-white">MidenVote</span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Anonymous, verifiable on-chain voting powered by STARK zero-knowledge proofs on the Miden blockchain.
            </p>
            <div className="flex gap-3 mt-4">
              <a href="https://github.com/amathxbt/miden-zk-voting" target="_blank" rel="noopener noreferrer"
                className="btn-ghost text-xs">GitHub</a>
              <a href="https://github.com/amathxbt/miden-zk-primitives" target="_blank" rel="noopener noreferrer"
                className="btn-ghost text-xs">ZK Primitives</a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-300 mb-4">Navigation</h4>
            <div className="flex flex-col gap-2">
              {[['/', 'Home'], ['/polls', 'Explore Polls'], ['/create', 'Create Poll'], ['/my-votes', 'My Votes']].map(([to, label]) => (
                <Link key={to} to={to} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">{label}</Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-300 mb-4">Built On</h4>
            <div className="flex flex-col gap-2">
              {[
                ['https://github.com/0xMiden/miden-vm', 'Miden VM (STARK backend)'],
                ['https://github.com/amathxbt/miden-zk-primitives', 'miden-zk-primitives'],
                ['https://github.com/demox-labs/miden-wallet-adapter', 'Miden Wallet Adapter'],
                ['https://miden.xyz', '0xMiden'],
              ].map(([href, label]) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                  className="text-sm text-slate-500 hover:text-purple-400 transition-colors">{label}</a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/8 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-600 font-mono">
            Powered by Miden VM STARK Proofs · Post-quantum secure · No trusted setup
          </p>
          <div className="flex items-center gap-2">
            <span className="badge-zk text-xs">MIT License</span>
            <span className="badge-network text-xs">Open Source</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
