// ─── ZK Proof Types (mirrors miden-zk-primitives API) ───────────────────────

export interface ZKBundle {
  proof_bytes: Uint8Array
  outputs: bigint[]
  commitment: string       // hex RPO hash H(choice || salt)
  nullifier: string        // hex RPO hash H(secretKey || voterIndex)
  proof_size_kb: number
  verify_time_ms: number
  program: string          // MASM program name
  stack_inputs: number[]
}

export interface VoteProof {
  commitment: ZKBundle
  nullifier: ZKBundle
  merkle?: ZKBundle
  combined_proof_size_kb: number
  generated_at: Date
}

// ─── Miden Blockchain Types ──────────────────────────────────────────────────

export type NoteType = 'Public' | 'Private'
export type NetworkType = 'Testnet' | 'Localnet' | 'Mainnet'

export interface MidenAccount {
  id: string               // Miden account ID (hex)
  address: string          // display address (truncated)
  network: NetworkType
  balance: number          // MIDEN token balance
  nonce: number
}

export interface VoteNote {
  noteId: string
  noteType: NoteType
  commitment: string
  nullifier: string
  proofHex: string
  targetAccountId: string  // poll contract account
  voterAccountId: string
  submittedAt: Date
  txId: string
  confirmed: boolean
}

// ─── Voting Domain Types ─────────────────────────────────────────────────────

export type PollStatus = 'Active' | 'Closed' | 'Pending'

export interface PollOption {
  id: string
  text: string
  voteCount: number
  percentage: number
}

export interface Poll {
  id: string
  title: string
  description: string
  options: PollOption[]
  creatorAccountId: string
  contractAccountId: string   // on-chain Miden account for this poll
  startDate: Date
  endDate: Date
  status: PollStatus
  totalVotes: number
  noteType: NoteType
  nullifiers: string[]         // all submitted nullifiers (anonymized)
  createdAt: Date
  tags: string[]
}

export interface Vote {
  id: string
  pollId: string
  pollTitle: string
  optionId: string
  optionText: string           // hidden in UI, stored locally
  commitment: string
  nullifier: string
  txId: string
  noteId: string
  proof: VoteProof
  submittedAt: Date
  confirmed: boolean
}

// ─── Wallet Types ────────────────────────────────────────────────────────────

export type WalletType = 'MidenWallet' | 'MidenWebWallet' | 'Para' | 'Demo'

export interface WalletState {
  connected: boolean
  connecting: boolean
  account: MidenAccount | null
  walletType: WalletType | null
  error: string | null
}

// ─── UI State Types ──────────────────────────────────────────────────────────

export type VoteStep = 'select' | 'generating' | 'submitting' | 'success' | 'error'

export interface ProofGenerationStep {
  id: string
  label: string
  description: string
  status: 'pending' | 'active' | 'done' | 'error'
  detail?: string
}

export interface CreatePollForm {
  title: string
  description: string
  options: string[]
  durationDays: number
  noteType: NoteType
  tags: string
}
