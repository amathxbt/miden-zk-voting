import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { Poll, Vote } from '../types'
import {
  savePollsToStorage, loadPollsFromStorage,
  saveVotesToStorage, loadVotesFromStorage,
  seedDemoPolls,
} from '../lib/miden-client'

interface PollContextValue {
  polls: Poll[]
  votes: Vote[]
  loading: boolean
  addPoll: (poll: Poll) => void
  addVote: (vote: Vote, pollId: string, optionId: string) => void
  getPoll: (id: string) => Poll | undefined
  hasVoted: (pollId: string, nullifier: string) => boolean
  refreshPolls: () => void
}

const PollContext = createContext<PollContextValue | null>(null)

export function PollProvider({ children }: { children: React.ReactNode }) {
  const [polls, setPolls] = useState<Poll[]>([])
  const [votes, setVotes] = useState<Vote[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = loadPollsFromStorage()
    const storedVotes = loadVotesFromStorage()
    setVotes(storedVotes)

    if (stored.length === 0) {
      seedDemoPolls().then(demos => {
        setPolls(demos)
        savePollsToStorage(demos)
        setLoading(false)
      })
    } else {
      setPolls(stored)
      setLoading(false)
    }
  }, [])

  const addPoll = useCallback((poll: Poll) => {
    setPolls(prev => {
      const next = [poll, ...prev]
      savePollsToStorage(next)
      return next
    })
  }, [])

  const addVote = useCallback((vote: Vote, pollId: string, optionId: string) => {
    setVotes(prev => {
      const next = [...prev, vote]
      saveVotesToStorage(next)
      return next
    })
    setPolls(prev => {
      const next = prev.map(p => {
        if (p.id !== pollId) return p
        const updatedOptions = p.options.map(o => {
          if (o.id !== optionId) return o
          return { ...o, voteCount: o.voteCount + 1 }
        })
        const total = updatedOptions.reduce((s, o) => s + o.voteCount, 0)
        const withPct = updatedOptions.map(o => ({
          ...o,
          percentage: Math.round((o.voteCount / total) * 100),
        }))
        return {
          ...p,
          options: withPct,
          totalVotes: total,
          nullifiers: [...p.nullifiers, vote.nullifier],
        }
      })
      savePollsToStorage(next)
      return next
    })
  }, [])

  const getPoll = useCallback((id: string) => polls.find(p => p.id === id), [polls])

  const hasVoted = useCallback((pollId: string, nullifier: string) => {
    const poll = polls.find(p => p.id === pollId)
    if (!poll) return false
    return poll.nullifiers.includes(nullifier) || votes.some(v => v.pollId === pollId && v.nullifier === nullifier)
  }, [polls, votes])

  const refreshPolls = useCallback(() => {
    const stored = loadPollsFromStorage()
    setPolls(stored)
  }, [])

  return (
    <PollContext.Provider value={{ polls, votes, loading, addPoll, addVote, getPoll, hasVoted, refreshPolls }}>
      {children}
    </PollContext.Provider>
  )
}

export function usePolls(): PollContextValue {
  const ctx = useContext(PollContext)
  if (!ctx) throw new Error('usePolls must be used within PollProvider')
  return ctx
}
