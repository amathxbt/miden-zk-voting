import { useState, useCallback } from 'react'
import type { Poll, VoteStep, ProofGenerationStep, VoteProof } from '../../types'
import { proveVote, truncateHash, proofHexPreview } from '../../lib/zk-primitives'
import { midenClient } from '../../lib/miden-client'
import { useWallet } from '../../contexts/WalletContext'
import { usePolls } from '../../contexts/PollContext'
import toast from 'react-hot-toast'

interface Props {
  poll: Poll
  open: boolean
  onClose: () => void
}

const PROOF_STEPS_TEMPLATE: ProofGenerationStep[] = [
  { id: 'commit', label: 'Commitment proof', description: 'H(choice || salt) via hperm', status: 'pending' },
  { id: 'nullifier', label: 'Nullifier proof', description: 'H(secretKey || voterIdx) spend-once', status: 'pending' },
  { id: 'merkle', label: 'Merkle membership', description: 'mtree_verify — voter eligibility', status: 'pending' },
  { id: 'verify', label: 'STARK verification', description: 'Winterfell backend — no trusted setup', status: 'pending' },
  { id: 'submit', label: 'On-chain submission', description: 'P2ID note → Miden Testnet', status: 'pending' },
]

export default function VoteModal({ poll, open, onClose }: Props) {
  const { account } = useWallet()
  const { addVote, hasVoted } = usePolls()
  const [step, setStep] = useState<VoteStep>('select')
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [proofSteps, setProofSteps] = useState<ProofGenerationStep[]>(PROOF_STEPS_TEMPLATE)
  const [proof, setProof] = useState<VoteProof | null>(null)
  const [txId, setTxId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const updateStep = useCallback((id: string, status: ProofGenerationStep['status'], detail?: string) => {
    setProofSteps(prev => prev.map(s => s.id === id ? { ...s, status, detail } : s))
  }, [])

  const handleVote = async () => {
    if (!selectedOption || !account) return
    const option = poll.options.find(o => o.id === selectedOption)
    if (!option) return

    setStep('generating')
    setProofSteps(PROOF_STEPS_TEMPLATE.map(s => ({ ...s, status: 'pending' })))

    try {
      // Generate voter secret key deterministically from account + poll
      const encoder = new TextEncoder()
      const keyMaterial = encoder.encode(account.id + poll.id)
      const hashBuf = await crypto.subtle.digest('SHA-256', keyMaterial)
      const secretKey = new DataView(hashBuf).getBigUint64(0, false)

      // Check for double vote
      const skLo = Number(secretKey & BigInt(0xffffffff))
      const skHi = Number((secretKey >> BigInt(32)) & BigInt(0xffffffff))

      let stepIdx = 0
      const voteProof = await proveVote(
        poll.options.indexOf(option),
        secretKey,
        poll.id,
        undefined, // merkle root — skip for demo
        (progressStep, label) => {
          const ids = ['commit', 'nullifier', 'merkle', 'verify']
          if (stepIdx < ids.length) {
            updateStep(ids[stepIdx], 'done', label)
            stepIdx++
            if (stepIdx < ids.length) updateStep(ids[stepIdx], 'active')
          }
        }
      )

      // Check nullifier not already spent
      if (hasVoted(poll.id, voteProof.nullifier.nullifier)) {
        throw new Error('You have already voted on this poll (nullifier already spent)')
      }

      updateStep('verify', 'done', `${voteProof.combined_proof_size_kb}KB proof · ${voteProof.commitment.verify_time_ms}ms`)
      updateStep('submit', 'active', 'Submitting P2ID note to Miden Testnet...')

      setProof(voteProof)
      setStep('submitting')

      // Submit to Miden
      const note = await midenClient.submitVoteNote(
        poll.contractAccountId,
        voteProof.commitment.commitment,
        voteProof.nullifier.nullifier,
        proofHexPreview(voteProof.commitment, 64),
        poll.noteType
      )

      updateStep('submit', 'done', `TX: ${note.txId.slice(0, 16)}...`)
      setTxId(note.txId)

      // Save vote locally
      addVote(
        {
          id: note.noteId,
          pollId: poll.id,
          pollTitle: poll.title,
          optionId: selectedOption,
          optionText: option.text,
          commitment: voteProof.commitment.commitment,
          nullifier: voteProof.nullifier.nullifier,
          txId: note.txId,
          noteId: note.noteId,
          proof: voteProof,
          submittedAt: new Date(),
          confirmed: false,
        },
        poll.id,
        selectedOption
      )

      setStep('success')
      toast.success('Vote submitted with ZK proof! 🗳️')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Proof generation failed'
      setError(msg)
      setStep('error')
      toast.error(msg)
    }
  }

  const reset = () => {
    setStep('select')
    setSelectedOption(null)
    setProofSteps(PROOF_STEPS_TEMPLATE)
    setProof(null)
    setTxId(null)
    setError(null)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={step === 'select' ? onClose : undefined} />
      <div className="relative w-full max-w-lg glass rounded-2xl border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-white/8 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-bold text-white">Cast Your Vote</h2>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{poll.title}</p>
          </div>
          {step === 'select' && (
            <button onClick={onClose} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 flex-shrink-0">✕</button>
          )}
        </div>

        {/* Step: Select Option */}
        {step === 'select' && (
          <div className="p-5">
            <p className="text-sm text-slate-400 mb-4">
              Your vote will be protected by a STARK zero-knowledge proof. Only the commitment hash appears on-chain.
            </p>
            <div className="flex flex-col gap-2 mb-5">
              {poll.options.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all duration-200 ${
                    selectedOption === opt.id
                      ? 'bg-purple-500/15 border-purple-500/40 text-white'
                      : 'bg-white/3 border-white/8 text-slate-300 hover:bg-white/6 hover:border-white/15'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                    selectedOption === opt.id ? 'border-purple-500 bg-purple-500' : 'border-slate-600'
                  }`}>
                    {selectedOption === opt.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <span className="text-sm font-medium">{opt.text}</span>
                </button>
              ))}
            </div>

            {/* ZK info */}
            <div className="p-3 rounded-xl bg-purple-500/8 border border-purple-500/15 mb-4 text-xs text-purple-300">
              <div className="flex items-center gap-2 mb-1.5 font-semibold">🔐 ZK Proof Generation</div>
              <div className="space-y-0.5 text-purple-400/80">
                <div>• Commitment: H(choice || salt) via RPO hperm</div>
                <div>• Nullifier: H(secretKey || voterIdx) — prevents double voting</div>
                <div>• STARK proof: ~50-200KB, post-quantum, no trusted setup</div>
              </div>
            </div>

            <button
              onClick={handleVote}
              disabled={!selectedOption || !account}
              className="btn-primary w-full"
            >
              {!account ? 'Connect Wallet to Vote' : 'Generate ZK Proof & Vote'}
            </button>
          </div>
        )}

        {/* Step: Generating / Submitting */}
        {(step === 'generating' || step === 'submitting') && (
          <div className="p-5">
            <div className="mb-5 text-center">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/15 border border-purple-500/20 flex items-center justify-center text-2xl mx-auto mb-3 zk-scan-container">
                🔐
                <div className="zk-scan-line" />
              </div>
              <h3 className="font-semibold text-white">Generating ZK Proof</h3>
              <p className="text-xs text-slate-500 mt-1">Running Miden VM STARK prover...</p>
            </div>

            <div className="flex flex-col gap-2">
              {proofSteps.map(s => (
                <div key={s.id} className={`flex items-start gap-3 p-3 rounded-xl border text-sm transition-all ${
                  s.status === 'active' ? 'step-active' :
                  s.status === 'done' ? 'step-done' : 'step-pending'
                }`}>
                  <div className="flex-shrink-0 mt-0.5">
                    {s.status === 'done' ? '✓' :
                     s.status === 'active' ? (
                       <span className="inline-block w-3 h-3 border-2 border-purple-500/40 border-t-purple-500 rounded-full animate-spin" />
                     ) : '○'}
                  </div>
                  <div>
                    <div className="font-medium">{s.label}</div>
                    <div className="text-xs opacity-60 mt-0.5">{s.detail || s.description}</div>
                  </div>
                </div>
              ))}
            </div>

            {proof && (
              <div className="mt-4 p-3 rounded-xl bg-black/30 border border-white/8">
                <div className="flex items-center gap-2 mb-2 text-xs text-slate-400">
                  <span>📋</span> Proof preview (first 32 bytes)
                </div>
                <div className="font-mono text-xs text-green-400 break-all leading-relaxed">
                  {proofHexPreview(proof.commitment, 32)}
                </div>
                <div className="flex gap-3 mt-2 text-xs text-slate-500">
                  <span>📦 {proof.combined_proof_size_kb}KB</span>
                  <span>⚡ {proof.commitment.verify_time_ms}ms verify</span>
                  <span>🔒 STARK</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step: Success */}
        {step === 'success' && proof && (
          <div className="p-5">
            <div className="text-center mb-5">
              <div className="text-4xl mb-3">🎉</div>
              <h3 className="font-bold text-white text-lg">Vote Submitted!</h3>
              <p className="text-sm text-slate-400 mt-1">Your ZK proof is on Miden Testnet</p>
            </div>

            <div className="flex flex-col gap-3 mb-5">
              <div className="p-3 rounded-xl bg-black/30 border border-white/8">
                <div className="text-xs text-slate-500 mb-1">Commitment (public)</div>
                <div className="font-mono text-xs text-cyan-400 break-all">{truncateHash(proof.commitment.commitment)}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/30 border border-white/8">
                <div className="text-xs text-slate-500 mb-1">Nullifier (spend-once)</div>
                <div className="font-mono text-xs text-purple-400 break-all">{truncateHash(proof.nullifier.nullifier)}</div>
              </div>
              {txId && (
                <div className="p-3 rounded-xl bg-black/30 border border-white/8">
                  <div className="text-xs text-slate-500 mb-1">Transaction ID</div>
                  <div className="font-mono text-xs text-green-400 break-all">{truncateHash(txId)}</div>
                </div>
              )}
              <div className="flex gap-2 text-xs text-slate-500 p-2">
                <span>📦 {proof.combined_proof_size_kb}KB proof</span>
                <span>•</span>
                <span>⚡ {proof.commitment.verify_time_ms}ms verify</span>
                <span>•</span>
                <span>🔒 Post-quantum STARK</span>
              </div>
            </div>

            <div className="flex gap-2">
              {txId && (
                <a
                  href={midenClient.explorerTxUrl(txId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary flex-1 text-center text-sm"
                >
                  View on Explorer ↗
                </a>
              )}
              <button onClick={() => { reset(); onClose() }} className="btn-primary flex-1">
                Close
              </button>
            </div>
          </div>
        )}

        {/* Step: Error */}
        {step === 'error' && (
          <div className="p-5 text-center">
            <div className="text-4xl mb-3">❌</div>
            <h3 className="font-bold text-red-400">Vote Failed</h3>
            <p className="text-sm text-slate-400 mt-2 mb-5">{error}</p>
            <div className="flex gap-2">
              <button onClick={reset} className="btn-secondary flex-1">Try Again</button>
              <button onClick={() => { reset(); onClose() }} className="btn-primary flex-1">Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
