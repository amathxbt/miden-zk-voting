import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePolls } from '../contexts/PollContext'
import { useWallet } from '../contexts/WalletContext'
import PollCard from '../components/voting/PollCard'

type Filter = 'All' | 'Active' | 'Closed'

export default function PollsPage() {
  const { polls, votes, loading } = usePolls()
  const { connected } = useWallet()
  const [filter, setFilter] = useState<Filter>('All')
  const [search, setSearch] = useState('')

  const filtered = polls
    .filter(p => filter === 'All' || p.status === filter)
    .filter(p =>
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
    )

  const votedPollIds = new Set(votes.map(v => v.pollId))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Explore Polls</h1>
          <p className="text-slate-500 text-sm mt-1">
            {polls.length} polls · {polls.filter(p => p.status === 'Active').length} active
          </p>
        </div>
        {connected && (
          <Link to="/create" className="btn-primary flex items-center gap-2">
            ✚ Create Poll
          </Link>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
          <input
            type="text"
            placeholder="Search polls by title, description, tag..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/8">
          {(['All', 'Active', 'Closed'] as Filter[]).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-64 skeleton" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-white font-semibold mb-2">No polls found</h3>
          <p className="text-slate-500 text-sm">
            {search ? `No results for "${search}"` : 'No polls in this category yet.'}
          </p>
          {connected && (
            <Link to="/create" className="btn-primary mt-4 inline-block">
              Create the first poll
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(poll => (
            <PollCard
              key={poll.id}
              poll={poll}
              userVoted={votedPollIds.has(poll.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
