import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWallet } from '../contexts/WalletContext'
import { usePolls } from '../contexts/PollContext'
import { midenClient } from '../lib/miden-client'
import type { Poll, NoteType } from '../types'
import toast from 'react-hot-toast'

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map(b => b.toString(16).padStart(2, '0')).join('')
}

export default function CreatePollPage() {
  const { connected, account } = useWallet()
  const { addPoll } = usePolls()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [durationDays, setDurationDays] = useState(7)
  const [noteType, setNoteType] = useState<NoteType>('Public')
  const [tags, setTags] = useState('')
  const [deploying, setDeploying] = useState(false)
  const [deployStep, setDeployStep] = useState<string | null>(null)

  const addOption = () => {
    if (options.length < 8) setOptions([...options, ''])
  }

  const removeOption = (i: number) => {
    if (options.length > 2) setOptions(options.filter((_, idx) => idx !== i))
  }

  const updateOption = (i: number, val: string) => {
    setOptions(options.map((o, idx) => (idx === i ? val : o)))
  }

  const valid =
    title.trim().length >= 5 &&
    options.filter(o => o.trim().length > 0).length >= 2

  const handleDeploy = async () => {
    if (!valid || !account) return
    setDeploying(true)

    try {
      setDeployStep('Compiling poll contract account...')
      await new Promise(r => setTimeout(r, 800))

      setDeployStep('Generating STARK proof for deployment...')
      await new Promise(r => setTimeout(r, 1200))

      setDeployStep('Deploying account to Miden Testnet...')
      const contractId = await midenClient.deployPollContract(title, options.length, new Date())

      setDeployStep('Confirming on-chain...')
      await new Promise(r => setTimeout(r, 600))

      const validOptions = options.filter(o => o.trim().length > 0)
      const now = new Date()
      const end = new Date(now.getTime() + durationDays * 86400000)

      const poll: Poll = {
        id: randomHex(8),
        title: title.trim(),
        description: description.trim(),
        contractAccountId: contractId,
        creatorAccountId: account.id,
        options: validOptions.map((text, i) => ({
          id: String(i + 1),
          text: text.trim(),
          voteCount: 0,
          percentage: 0,
        })),
        startDate: now,
        endDate: end,
        status: 'Active',
        totalVotes: 0,
        noteType,
        nullifiers: [],
        createdAt: now,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      }

      addPoll(poll)
      toast.success('Poll deployed on Miden Testnet! 🎉')
      navigate(`/polls/${poll.id}`)
    } catch (err) {
      toast.error('Deployment failed: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setDeploying(false)
      setDeployStep(null)
    }
  }

  if (!connected) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔗</div>
        <h2 className="text-white font-bold text-xl mb-2">Connect Your Wallet</h2>
        <p className="text-slate-500 text-sm">You need to connect your Miden wallet to create a poll.</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Create Poll</h1>
        <p className="text-slate-500 text-sm">
          Deploy a new poll as a Miden account (smart contract) on Miden Testnet.
        </p>
      </div>

      <div className="flex flex-col gap-5">
        {/* Title */}
        <div className="card">
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Poll Title <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Should Miden implement private DeFi?"
            className="input-field"
            maxLength={120}
          />
          <p className="text-xs text-slate-600 mt-1.5">{title.length}/120 characters</p>
        </div>

        {/* Description */}
        <div className="card">
          <label className="block text-sm font-medium text-slate-300 mb-2">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the proposal or question in detail..."
            className="input-field resize-none"
            rows={3}
            maxLength={500}
          />
        </div>

        {/* Options */}
        <div className="card">
          <label className="block text-sm font-medium text-slate-300 mb-3">
            Voting Options <span className="text-red-400">*</span>
            <span className="text-slate-500 font-normal ml-2">(min 2, max 8)</span>
          </label>
          <div className="flex flex-col gap-2">
            {options.map((opt, i) => (
              <div key={i} className="flex gap-2">
                <div className="w-7 h-11 flex items-center justify-center text-slate-600 text-sm flex-shrink-0">
                  {i + 1}.
                </div>
                <input
                  type="text"
                  value={opt}
                  onChange={e => updateOption(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                  className="input-field flex-1"
                  maxLength={100}
                />
                {options.length > 2 && (
                  <button
                    onClick={() => removeOption(i)}
                    className="w-11 h-11 flex items-center justify-center rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/8 transition-colors flex-shrink-0"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          {options.length < 8 && (
            <button onClick={addOption} className="mt-3 btn-ghost text-sm flex items-center gap-2">
              ✚ Add Option
            </button>
          )}
        </div>

        {/* Settings */}
        <div className="card">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Poll Settings</h3>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-slate-500 mb-2">Duration</label>
              <select
                value={durationDays}
                onChange={e => setDurationDays(Number(e.target.value))}
                className="input-field"
              >
                {[1, 3, 7, 14, 30].map(d => (
                  <option key={d} value={d}>{d} {d === 1 ? 'day' : 'days'}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-2">Note Type</label>
              <select
                value={noteType}
                onChange={e => setNoteType(e.target.value as NoteType)}
                className="input-field"
              >
                <option value="Public">Public Notes</option>
                <option value="Private">Private Notes</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-2">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={e => setTags(e.target.value)}
              placeholder="governance, defi, protocol"
              className="input-field"
            />
          </div>
        </div>

        {/* Note type info */}
        <div className="p-3 rounded-xl bg-blue-500/8 border border-blue-500/15 text-xs text-blue-300">
          <strong>Note Type:</strong>{' '}
          {noteType === 'Public'
            ? 'Public notes are stored by the Miden network and visible on-chain. Nullifiers are publicly committed.'
            : 'Private notes are not stored by the network. Must be exchanged directly between parties. Maximum privacy.'}
        </div>

        {/* Deploy button */}
        <button
          onClick={handleDeploy}
          disabled={!valid || deploying}
          className="btn-primary py-4 text-base"
        >
          {deploying ? (
            <span className="flex items-center justify-center gap-3">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {deployStep || 'Deploying...'}
            </span>
          ) : (
            '⛓️ Deploy Poll to Miden Testnet'
          )}
        </button>

        <p className="text-xs text-slate-600 text-center">
          Deploying creates a new Miden account (smart contract) that will receive vote notes.
        </p>
      </div>
    </div>
  )
}
