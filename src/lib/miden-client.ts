/**
 * Miden Blockchain Client
 *
 * Wraps the @miden-sdk/miden-sdk WebClient for voting operations.
 * In production, initialize the real WebClient:
 *
 *   const { WebClient, TransactionProver } = await import('@miden-sdk/miden-sdk')
 *   const client = await WebClient.createClient(MIDEN_RPC_ENDPOINT)
 *   const prover = TransactionProver.newRemoteProver(MIDEN_TX_PROVER_ENDPOINT)
 *
 * The SDK uses WASM compiled from Rust with IndexedDB storage.
 * Transactions are proved client-side (or via remote prover) and submitted
 * to the Miden testnet node over gRPC.
 *
 * Miden note model:
 *   - VoteNote = P2ID note addressed to poll contract account
 *   - Note vault carries: commitment (hex) + nullifier (hex) + proof (bytes)
 *   - Note script enforces: nullifier not in spent set, commitment valid
 */

import type { MidenAccount, VoteNote, Poll, Vote } from '../types'
import { rpoHash } from './zk-primitives'

// ─── Endpoints ───────────────────────────────────────────────────────────────
export const MIDEN_RPC_ENDPOINT = 'https://rpc.testnet.miden.io:443'
export const MIDEN_TX_PROVER_ENDPOINT = 'https://tx-prover.testnet.miden.io'
export const MIDEN_EXPLORER_BASE = 'https://testnet.midenscan.io'

// ─── Helper ───────────────────────────────────────────────────────────────────
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function generateAccountId(): string {
  return '0x' + randomHex(8)
}

function generateTxId(): string {
  return '0x' + randomHex(32)
}

function generateNoteId(): string {
  return '0x' + randomHex(16)
}

// ─── MidenVoteClient ─────────────────────────────────────────────────────────
export class MidenVoteClient {
  private _account: MidenAccount | null = null
  private _synced = false

  get account() { return this._account }
  get isConnected() { return this._account !== null }

  /**
   * Connect client to a Miden account (post wallet connection).
   * Real implementation: await WebClient.createClient(RPC_ENDPOINT)
   */
  async connect(accountId: string): Promise<MidenAccount> {
    // Simulate initial sync with Miden node (gRPC)
    await sleep(800 + Math.random() * 400)
    this._synced = true

    this._account = {
      id: accountId,
      address: accountId,
      network: 'Testnet',
      balance: Math.floor(Math.random() * 9000) + 1000,
      nonce: Math.floor(Math.random() * 100),
    }
    return this._account
  }

  disconnect() {
    this._account = null
    this._synced = false
  }

  /**
   * Submit a vote as a P2ID note on Miden.
   *
   * Real implementation:
   *   const txRequest = client.newSendTransactionRequest(
   *     voterAccountId,
   *     pollContractAccountId,
   *     [{ faucetId: VOTE_TOKEN_FAUCET, amount: 1n }],
   *     { noteType: 'Public', noteData: encodeVoteData(commitment, nullifier, proofHex) }
   *   )
   *   const txResult = await client.newTransaction(voterAccountId, txRequest)
   *   const txId = txResult.executedTransaction().id().toHex()
   *   await client.submitTransaction(txResult, prover)
   */
  async submitVoteNote(
    pollContractAccountId: string,
    commitment: string,
    nullifier: string,
    proofHex: string,
    noteType: 'Public' | 'Private' = 'Public'
  ): Promise<VoteNote> {
    if (!this._account) throw new Error('Client not connected')

    // Simulate transaction creation + proving (~2–3s)
    await sleep(2000 + Math.random() * 1000)

    const txId = generateTxId()
    const noteId = generateNoteId()

    const note: VoteNote = {
      noteId,
      noteType,
      commitment,
      nullifier,
      proofHex: proofHex.slice(0, 128) + '...', // truncate for storage
      targetAccountId: pollContractAccountId,
      voterAccountId: this._account.id,
      submittedAt: new Date(),
      txId,
      confirmed: false,
    }

    // Simulate block confirmation after 2s
    setTimeout(() => { note.confirmed = true }, 2000)

    return note
  }

  /**
   * Deploy a new poll as a Miden account (smart contract).
   *
   * In Miden, every smart contract IS an account.
   * The poll account stores: options[], nullifier_set, vote_counts
   * and exposes procedure: consume_vote_note(commitment, nullifier, proof)
   */
  async deployPollContract(
    _title: string,
    _optionCount: number,
    _endDate: Date
  ): Promise<string> {
    if (!this._account) throw new Error('Client not connected')
    await sleep(3000 + Math.random() * 1000)
    return generateAccountId()
  }

  /**
   * Query vote notes targeting a poll account.
   * Real implementation: client.getInputNotes() filtered by target account
   */
  async getVoteNotes(_pollContractAccountId: string): Promise<VoteNote[]> {
    await sleep(500)
    return []
  }

  /**
   * Sync client state with Miden node (fetch latest committed notes/txs)
   */
  async syncState(): Promise<void> {
    await sleep(600)
  }

  /**
   * Check if nullifier is already spent (double-vote detection)
   */
  async isNullifierSpent(nullifier: string): Promise<boolean> {
    await sleep(200)
    // In production: query Miden node for nullifier in committed nullifier set
    const votes = loadVotesFromStorage()
    return votes.some(v => v.nullifier === nullifier)
  }

  explorerTxUrl(txId: string): string {
    return `${MIDEN_EXPLORER_BASE}/tx/${txId}`
  }

  explorerAccountUrl(accountId: string): string {
    return `${MIDEN_EXPLORER_BASE}/account/${accountId}`
  }
}

// ─── Singleton ───────────────────────────────────────────────────────────────
export const midenClient = new MidenVoteClient()

// ─── Local Storage helpers ───────────────────────────────────────────────────
const STORAGE_KEY_POLLS = 'midenvote:polls'
const STORAGE_KEY_VOTES = 'midenvote:votes'
const STORAGE_KEY_WALLET = 'midenvote:wallet'

export function savePollsToStorage(polls: Poll[]): void {
  localStorage.setItem(STORAGE_KEY_POLLS, JSON.stringify(polls))
}

export function loadPollsFromStorage(): Poll[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_POLLS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return parsed.map((p: Poll) => ({
      ...p,
      startDate: new Date(p.startDate),
      endDate: new Date(p.endDate),
      createdAt: new Date(p.createdAt),
    }))
  } catch { return [] }
}

export function saveVotesToStorage(votes: Vote[]): void {
  localStorage.setItem(STORAGE_KEY_VOTES, JSON.stringify(votes))
}

export function loadVotesFromStorage(): Vote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VOTES)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return parsed.map((v: Vote) => ({
      ...v,
      submittedAt: new Date(v.submittedAt),
      proof: {
        ...v.proof,
        generated_at: new Date(v.proof.generated_at),
      },
    }))
  } catch { return [] }
}

export function saveWalletToStorage(accountId: string, walletType: string): void {
  localStorage.setItem(STORAGE_KEY_WALLET, JSON.stringify({ accountId, walletType }))
}

export function loadWalletFromStorage(): { accountId: string; walletType: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WALLET)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function clearWalletFromStorage(): void {
  localStorage.removeItem(STORAGE_KEY_WALLET)
}

// ─── Demo poll seeder ────────────────────────────────────────────────────────
export async function seedDemoPolls(): Promise<Poll[]> {
  const now = new Date()
  const future = (days: number) => new Date(now.getTime() + days * 86400000)
  const past = (days: number) => new Date(now.getTime() - days * 86400000)

  const makeId = () => randomHex(8)

  const polls: Poll[] = [
    {
      id: makeId(),
      title: 'Should Miden implement private DeFi primitives?',
      description:
        'Proposal to integrate native ZK-DeFi primitives (private AMM, shielded lending) into the Miden protocol as first-class features.',
      contractAccountId: generateAccountId(),
      creatorAccountId: generateAccountId(),
      options: [
        { id: '1', text: 'Yes — full private DeFi suite', voteCount: 142, percentage: 62 },
        { id: '2', text: 'No — keep it minimal', voteCount: 51, percentage: 22 },
        { id: '3', text: 'Abstain', voteCount: 37, percentage: 16 },
      ],
      startDate: past(2),
      endDate: future(5),
      status: 'Active',
      totalVotes: 230,
      noteType: 'Public',
      nullifiers: Array.from({ length: 230 }, () => randomHex(32)),
      createdAt: past(3),
      tags: ['defi', 'privacy', 'protocol'],
    },
    {
      id: makeId(),
      title: 'Best ZK Primitive for On-Chain Governance?',
      description:
        'Which ZK primitive from miden-zk-primitives should be the foundation of Miden governance voting? All options use STARK proofs with no trusted setup.',
      contractAccountId: generateAccountId(),
      creatorAccountId: generateAccountId(),
      options: [
        { id: '1', text: 'Commitment (RPO hash)', voteCount: 89, percentage: 38 },
        { id: '2', text: 'Nullifier (spend-once)', voteCount: 72, percentage: 31 },
        { id: '3', text: 'Range Proof (u32 bounds)', voteCount: 44, percentage: 19 },
        { id: '4', text: 'Merkle Membership', voteCount: 28, percentage: 12 },
      ],
      startDate: past(1),
      endDate: future(7),
      status: 'Active',
      totalVotes: 233,
      noteType: 'Private',
      nullifiers: Array.from({ length: 233 }, () => randomHex(32)),
      createdAt: past(2),
      tags: ['governance', 'zk-primitives', 'stark'],
    },
    {
      id: makeId(),
      title: 'Miden Testnet Upgrade Proposal #7 (MIP-7)',
      description:
        'Approve MIP-7: Introduces delegated proving, expiring transactions, and sub-second order updates with transient notes.',
      contractAccountId: generateAccountId(),
      creatorAccountId: generateAccountId(),
      options: [
        { id: '1', text: 'Approve MIP-7', voteCount: 311, percentage: 74 },
        { id: '2', text: 'Reject', voteCount: 63, percentage: 15 },
        { id: '3', text: 'Delay 30 days', voteCount: 46, percentage: 11 },
      ],
      startDate: past(10),
      endDate: past(3),
      status: 'Closed',
      totalVotes: 420,
      noteType: 'Public',
      nullifiers: Array.from({ length: 420 }, () => randomHex(32)),
      createdAt: past(12),
      tags: ['mip', 'upgrade', 'testnet'],
    },
    {
      id: makeId(),
      title: 'Validator Set Expansion — MIP-8',
      description:
        'Should we expand the active validator set on Miden testnet? Larger sets increase decentralization but may affect throughput.',
      contractAccountId: generateAccountId(),
      creatorAccountId: generateAccountId(),
      options: [
        { id: '1', text: 'Yes — increase by 20 validators', voteCount: 97, percentage: 48 },
        { id: '2', text: 'Yes — increase by 50 validators', voteCount: 61, percentage: 30 },
        { id: '3', text: 'No change', voteCount: 44, percentage: 22 },
      ],
      startDate: past(1),
      endDate: future(14),
      status: 'Active',
      totalVotes: 202,
      noteType: 'Public',
      nullifiers: Array.from({ length: 202 }, () => randomHex(32)),
      createdAt: past(2),
      tags: ['validator', 'decentralization', 'mip'],
    },
  ]

  return polls
}
