import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { usePolls } from '../contexts/PollContext'
import { useWallet } from '../contexts/WalletContext'
import VoteModal from '../components/voting/VoteModal'
import { truncateHash } from '../lib/zk-primitives'
import { MIDEN_EXPLORER_BASE } from '../lib/miden-client'
import { formatDistanceToNow } from 'date-fns'

type Tab = 'vote' | 'results' | 'proof'

export default function PollDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const { getPoll, votes } = usePolls()
  const { connected } = useWallet()
  const [activeTab, setActiveTab] = useState<Tab>(
    (searchParams.get('tab') as Tab) || 'vote'
  )
  const [showVoteModal, setShowVoteModal] = useState(false)

  const poll = getPoll(id!)
  const myVote = votes.find(v => v.pollId === id)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  if (!poll) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-white font-bold text-xl mb-2">Poll not found</h2>
        <Link to="/polls" className="btn-primary mt-4 inline-block">← Back to Polls</Link>
      </div>
    )
  }

  const isActive = poll.status === 'Active'
  const maxVotes = Math.max(...poll.options.map(o => o.voteCount), 1)

  return (
    <>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        {/* Back */}
        <Link to="/polls" className="btn-ghost flex items-center gap-2 mb-6 w-fit">
          ← Back to Polls
        </Link>

        {/* Poll header */}
        <div className="card mb-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className={isActive ? 'badge-active' : 'badge-closed'}>
              {isActive ? '● Active' : '◉ Closed'}
            </span>
            <span className="badge-zk">STARK ZK</span>
            <span className={`badge ${poll.noteType === 'Private' ? 'bg-slate-700/30 text-slate-400 border border-slate-600/20' : 'badge-network'}`}>
              {poll.noteType} Notes
            </span>
            {myVote && <span className="badge bg-green-500/15 text-green-400 border border-green-500/20">✓ Voted</span>}
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">{poll.title}</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-4">{poll.description}</p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-mono">
            <span>🗳️ {poll.totalVotes.toLocaleString()} votes</span>
            <span>⛓️ {truncateHash(poll.contractAccountId, 8)}</span>
            <span>{isActive ? `⏱️ Ends ${formatDistanceToNow(poll.endDate, { addSuffix: true })}` : `✅ Ended ${formatDistanceToNow(poll.endDate, { addSuffix: true })}`}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/8 mb-6">
          {(['vote', 'results', 'proof'] as Tab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium capitalize transition-all ${
                activeTab === tab ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'vote' ? '🗳️ Vote' : tab === 'results' ? '📊 Results' : '🔐 ZK Proof'}
            </button>
          ))}
        </div>

        {/* Tab: Vote */}
        {activeTab === 'vote' && (
          <div className="card">
            {myVote ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">✅</div>
                <h3 className="font-bold text-white mb-2">You've already voted</h3>
                <p className="text-slate-500 text-sm mb-4">
                  Your nullifier prevents double-voting on this poll.
                </p>
                <div className="p-3 rounded-xl bg-black/30 border border-white/8 mb-4 text-left">
                  <div className="text-xs text-slate-500 mb-1">Your nullifier (on-chain)</div>
                  <div className="font-mono text-xs text-purple-400 break-all">{truncateHash(myVote.nullifier)}</div>
                </div>
                <button onClick={() => setActiveTab('results')} className="btn-primary">
                  View Results →
                </button>
              </div>
            ) : !isActive ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">🔒</div>
                <h3 className="font-bold text-white mb-2">Voting Closed</h3>
                <p className="text-slate-500 text-sm mb-4">This poll has ended.</p>
                <button onClick={() => setActiveTab('results')} className="btn-primary">
                  View Results →
                </button>
              </div>
            ) : !connected ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">🔗</div>
                <h3 className="font-bold text-white mb-2">Connect Your Wallet</h3>
                <p className="text-slate-500 text-sm mb-4">
                  Connect your Miden wallet to vote with ZK proof.
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm text-slate-400 mb-4">
                  Casting a vote will generate a STARK proof locally, then submit it as a P2ID note to the poll contract on Miden Testnet.
                </p>
                <div className="flex flex-col gap-2 mb-5">
                  {poll.options.map(opt => (
                    <div key={opt.id} className="flex items-center gap-3 p-3.5 rounded-xl bg-white/3 border border-white/8">
                      <div className="w-3 h-3 rounded-full border-2 border-slate-600 flex-shrink-0" />
                      <span className="text-sm text-slate-300">{opt.text}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setShowVoteModal(true)}
                  className="btn-primary w-full"
                >
                  🔐 Generate ZK Proof & Vote
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab: Results */}
        {activeTab === 'results' && (
          <div className="card">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-white">Live Results</h3>
              <span className="text-xs text-slate-500 font-mono">{poll.totalVotes} votes total</span>
            </div>
            <div className="flex flex-col gap-4">
              {[...poll.options].sort((a, b) => b.voteCount - a.voteCount).map((opt, i) => (
                <div key={opt.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      {i === 0 && poll.totalVotes > 0 && <span className="text-yellow-400 text-sm">👑</span>}
                      <span className="text-sm text-slate-300">{opt.text}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{opt.voteCount.toLocaleString()} votes</span>
                      <span className="font-bold text-slate-300">{opt.percentage}%</span>
                    </div>
                  </div>
                  <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        i === 0 ? 'bg-gradient-to-r from-purple-500 to-cyan-500' : 'bg-purple-500/50'
                      }`}
                      style={{ width: `${(opt.voteCount / maxVotes) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-white/8 flex items-center gap-3 text-xs text-slate-500">
              <span className="badge-zk">ZK Verified</span>
              <span>{poll.nullifiers.length} unique nullifiers on-chain</span>
            </div>
          </div>
        )}

        {/* Tab: ZK Proof */}
        {activeTab === 'proof' && (
          <div className="flex flex-col gap-4">
            {/* Architecture */}
            <div className="card">
              <h3 className="font-semibold text-white mb-4">🔐 ZK Proof Architecture</h3>
              <div className="flex flex-col gap-3 text-sm">
                {[
                  { label: 'Commitment Scheme', value: 'RPO (Rescue Prime Optimized)', detail: 'hperm instruction · Goldilocks field', color: 'purple' },
                  { label: 'Nullifier', value: 'H(secretKey || voterIndex)', detail: 'Spend-once token · prevents double voting', color: 'cyan' },
                  { label: 'Proof System', value: 'STARK (Winterfell backend)', detail: 'No trusted setup · post-quantum · ~50-200KB', color: 'green' },
                  { label: 'Note Type', value: poll.noteType + ' Note', detail: 'P2ID note to poll contract account', color: 'yellow' },
                  { label: 'Contract Account', value: truncateHash(poll.contractAccountId, 8), detail: 'Miden account = smart contract', color: 'purple' },
                ].map(item => (
                  <div key={item.label} className="flex items-start gap-3 p-3 rounded-xl bg-white/3 border border-white/8">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      item.color === 'purple' ? 'bg-purple-500' :
                      item.color === 'cyan' ? 'bg-cyan-500' :
                      item.color === 'green' ? 'bg-green-500' : 'bg-yellow-500'
                    }`} />
                    <div>
                      <div className="text-xs text-slate-500">{item.label}</div>
                      <div className="text-slate-200 font-medium text-sm">{item.value}</div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono">{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* MASM programs */}
            <div className="card">
              <h3 className="font-semibold text-white mb-4">Miden Assembly Programs</h3>
              <div className="proof-box mb-3">
                <div className="text-slate-500 text-xs mb-2">// commitment.rs — prove_commit_open(choice, salt)</div>
                <span className="text-purple-400">begin</span>{'\n'}
                {'  '}<span className="text-cyan-400">push.choice  push.salt</span>{'\n'}
                {'  '}<span className="text-yellow-400">hperm</span>{'  '}<span className="text-slate-500">// RPO hash → commitment</span>{'\n'}
                <span className="text-purple-400">end</span>
              </div>
              <div className="proof-box">
                <div className="text-slate-500 text-xs mb-2">// nullifier.rs — prove_nullifier(secret_key, note_index)</div>
                <span className="text-purple-400">begin</span>{'\n'}
                {'  '}<span className="text-cyan-400">push.sk_lo  push.sk_hi  push.note_idx</span>{'\n'}
                {'  '}<span className="text-yellow-400">hperm</span>{'  '}<span className="text-slate-500">// RPO hash → nullifier</span>{'\n'}
                {'  '}<span className="text-slate-500">// outputs[0] = nullifier (committed on-chain)</span>{'\n'}
                <span className="text-purple-400">end</span>
              </div>
            </div>

            {/* Sample nullifiers */}
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-white">On-Chain Nullifiers</h3>
                <span className="text-xs text-slate-500">{poll.nullifiers.length} total</span>
              </div>
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {poll.nullifiers.slice(0, 20).map((n, i) => (
                  <div key={i} className="font-mono text-xs text-slate-500 px-2 py-1 rounded bg-white/3 hover:text-purple-400 transition-colors truncate">
                    {n}
                  </div>
                ))}
                {poll.nullifiers.length > 20 && (
                  <div className="text-xs text-slate-600 text-center py-2">
                    +{poll.nullifiers.length - 20} more nullifiers on-chain
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <VoteModal poll={poll} open={showVoteModal} onClose={() => setShowVoteModal(false)} />
    </>
  )
}
