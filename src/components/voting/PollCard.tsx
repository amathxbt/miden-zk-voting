import { Link } from 'react-router-dom'
import type { Poll } from '../../types'
import { formatDistanceToNow } from 'date-fns'

interface Props {
  poll: Poll
  userVoted?: boolean
}

export default function PollCard({ poll, userVoted }: Props) {
  const isActive = poll.status === 'Active'
  const timeLeft = isActive
    ? `Ends ${formatDistanceToNow(poll.endDate, { addSuffix: true })}`
    : `Ended ${formatDistanceToNow(poll.endDate, { addSuffix: true })}`

  const topOption = [...poll.options].sort((a, b) => b.voteCount - a.voteCount)[0]

  return (
    <div className="card glass-hover flex flex-col h-full group">
      {/* Status row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={isActive ? 'badge-active' : 'badge-closed'}>
            {isActive ? '● Active' : '◉ Closed'}
          </span>
          <span className="badge-zk">ZK</span>
          <span className={`badge ${poll.noteType === 'Private' ? 'bg-slate-700/30 text-slate-400 border border-slate-600/20' : 'badge-network'}`}>
            {poll.noteType}
          </span>
        </div>
        {userVoted && (
          <span className="badge bg-green-500/15 text-green-400 border border-green-500/20 text-xs">
            ✓ Voted
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="font-semibold text-white text-sm leading-snug mb-2 group-hover:text-purple-200 transition-colors line-clamp-2">
        {poll.title}
      </h3>

      {/* Description */}
      <p className="text-xs text-slate-500 leading-relaxed mb-3 line-clamp-2 flex-1">
        {poll.description}
      </p>

      {/* Leading option bar */}
      {topOption && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="truncate max-w-[60%]">Leading: {topOption.text}</span>
            <span>{topOption.percentage}%</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full transition-all duration-500"
              style={{ width: `${topOption.percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
        <span>🗳️ {poll.totalVotes.toLocaleString()} votes</span>
        <span>⏱️ {timeLeft}</span>
      </div>

      {/* Tags */}
      {poll.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {poll.tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-2 py-0.5 rounded-full bg-white/5 border border-white/8 text-xs text-slate-500">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        <Link
          to={`/polls/${poll.id}`}
          className="btn-primary flex-1 text-center text-sm py-2.5"
        >
          {isActive ? 'Vote Now' : 'View Results'}
        </Link>
        <Link
          to={`/polls/${poll.id}?tab=proof`}
          className="btn-secondary text-sm py-2.5 px-4"
          title="View ZK Proof"
        >
          🔐
        </Link>
      </div>
    </div>
  )
}
