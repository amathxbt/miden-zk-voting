import { Link } from 'react-router-dom'
import { useWallet } from '../contexts/WalletContext'
import { usePolls } from '../contexts/PollContext'
import { truncateHash } from '../lib/zk-primitives'
import { midenClient } from '../lib/miden-client'
import { formatDistanceToNow } from 'date-fns'

export default function MyVotesPage() {
  const { connected, account } = useWallet()
  const { votes } = usePolls()

  if (!connected) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔗</div>
        <h2 className="text-white font-bold text-xl mb-2">Connect Your Wallet</h2>
        <p className="text-slate-500 text-sm">Connect your Miden wallet to view your voting history.</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">My Votes</h1>
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span className="font-mono">{account?.id}</span>
          <span>·</span>
          <span>{votes.length} vote{votes.length !== 1 ? 's' : ''} cast</span>
          <span className="badge-zk ml-2">ZK Protected</span>
        </div>
      </div>

      {votes.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🗳️</div>
          <h3 className="font-bold text-white mb-2">No votes yet</h3>
          <p className="text-slate-500 text-sm mb-5">
            You haven't cast any votes. Explore polls and vote anonymously with ZK proofs.
          </p>
          <Link to="/polls" className="btn-primary">
            Explore Polls →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {votes.map(vote => (
            <div key={vote.id} className="card glass-hover">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                {/* Left: info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="badge bg-green-500/15 text-green-400 border border-green-500/20">✓ Submitted</span>
                    <span className="badge-zk">STARK Proof</span>
                    <span className="text-xs text-slate-600 font-mono">
                      {formatDistanceToNow(vote.submittedAt, { addSuffix: true })}
                    </span>
                  </div>

                  <Link
                    to={`/polls/${vote.pollId}`}
                    className="font-semibold text-white hover:text-purple-300 transition-colors text-sm"
                  >
                    {vote.pollTitle}
                  </Link>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/8">
                      <div className="text-xs text-slate-600 mb-1">Commitment (public)</div>
                      <div className="font-mono text-xs text-cyan-400 break-all">
                        {truncateHash(vote.commitment, 12)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/8">
                      <div className="text-xs text-slate-600 mb-1">Nullifier (spent)</div>
                      <div className="font-mono text-xs text-purple-400 break-all">
                        {truncateHash(vote.nullifier, 12)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/8">
                      <div className="text-xs text-slate-600 mb-1">Transaction ID</div>
                      <a
                        href={midenClient.explorerTxUrl(vote.txId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-green-400 hover:underline break-all"
                      >
                        {truncateHash(vote.txId, 10)}↗
                      </a>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/30 border border-white/8">
                      <div className="text-xs text-slate-600 mb-1">Proof size</div>
                      <div className="font-mono text-xs text-slate-300">
                        📦 {vote.proof.combined_proof_size_kb}KB · ⚡ {vote.proof.commitment.verify_time_ms}ms verify
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: shield icon */}
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-xl">
                  🔐
                </div>
              </div>

              {/* Privacy note */}
              <div className="mt-3 pt-3 border-t border-white/8 flex items-center gap-2 text-xs text-slate-600">
                <span>🎭</span>
                <span>Your vote choice is hidden. Only the commitment hash is visible on-chain.</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
