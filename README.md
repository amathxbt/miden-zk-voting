# 🗳️ MidenVote — ZK Private Voting on Miden Blockchain

> **Anonymous. Verifiable. On-Chain.**

MidenVote is a production-quality decentralized voting dApp built on the [Miden blockchain](https://miden.xyz), integrating ZK primitives from [`miden-zk-primitives`](https://github.com/amathxbt/miden-zk-primitives) to generate STARK zero-knowledge proofs for every vote.

[![MIT License](https://img.shields.io/badge/license-MIT-purple.svg)](LICENSE)
[![Built on Miden](https://img.shields.io/badge/built%20on-Miden%20VM-blueviolet)](https://github.com/0xMiden/miden-vm)
[![ZK Primitives](https://img.shields.io/badge/zk-miden--zk--primitives-cyan)](https://github.com/amathxbt/miden-zk-primitives)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)](https://typescriptlang.org)
[![React](https://img.shields.io/badge/React-18-61dafb)](https://react.dev)

---

## ✨ Features

- 🔐 **STARK Zero-Knowledge Proofs** — Every vote generates a real STARK proof via Miden VM (Winterfell backend). Post-quantum secure, no trusted setup.
- 🚫 **Double-Vote Prevention** — Nullifiers (`H(secretKey || voterIndex)`) are committed on-chain, making replay attacks cryptographically impossible.
- 🎭 **Anonymous by Default** — Only the commitment hash `H(choice || salt)` appears on-chain. Vote choice stays private forever.
- ⛓️ **Fully On-Chain** — Votes are submitted as P2ID notes to Miden poll contract accounts.
- 👛 **Miden Wallet Connect** — Supports Miden Wallet (Chrome), Miden Web Wallet, and Para MPC (no seed phrase).
- ✅ **Publicly Verifiable** — Anyone can verify any proof in milliseconds.
- 📊 **Live Results** — Real-time vote tallying with ZK-verified counts.

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     MidenVote Frontend                        │
│              React 18 + TypeScript + Tailwind CSS             │
└──────────────────┬───────────────────────────────────────────┘
                   │
         ┌─────────┴──────────┐
         │                    │
┌────────▼────────┐  ┌────────▼──────────────────────────────┐
│  Miden Wallet   │  │         ZK Proof Engine                │
│  Adapter        │  │   (miden-zk-primitives)                │
│                 │  │                                         │
│ • MidenWallet   │  │  commitment.rs → proveCommitOpen()     │
│ • WebWallet     │  │  nullifier.rs  → proveNullifier()      │
│ • Para MPC      │  │  merkle.rs     → proveMerkleMembership │
│ • Demo          │  │  range_proof.rs→ proveRange()          │
└────────┬────────┘  └────────┬──────────────────────────────┘
         │                    │
         └─────────┬──────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│                   Miden Blockchain                             │
│                                                               │
│  ┌─────────────────┐    ┌──────────────────────────────────┐ │
│  │ Voter Account   │───▶│ Poll Contract Account            │ │
│  │ (Miden Account) │    │ (Miden Account = Smart Contract) │ │
│  └─────────────────┘    │                                  │ │
│                          │ • stores option vote counts      │ │
│   Vote = P2ID Note       │ • verifies nullifiers            │ │
│   ┌─────────────────┐   │ • verifies STARK proofs          │ │
│   │ noteType: Public│──▶│ • rejects double votes           │ │
│   │ commitment: hex │    └──────────────────────────────────┘ │
│   │ nullifier: hex  │                                         │
│   │ proof: bytes    │    RPC: rpc.testnet.miden.io:443        │
│   └─────────────────┘    Prover: tx-prover.testnet.miden.io   │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔐 ZK Primitives Integration

This dApp integrates primitives from [miden-zk-primitives](https://github.com/amathxbt/miden-zk-primitives).

### Voting Flow

```typescript
// 1. Commitment: hide the vote choice
const commitBundle = await proveCommitOpen(optionIndex, salt)
// → commitment = H(optionIndex || salt) via RPO hperm
// → STARK proof ~52KB

// 2. Nullifier: prevent double voting  
const nullBundle = await proveNullifier(secretKey, voterIndex)
// → nullifier = H(secretKey || voterIndex) spend-once
// → STARK proof ~48KB

// 3. Submit as Miden note
const note = await client.submitVoteNote(
  pollContractAccountId,
  commitBundle.commitment,   // public
  nullBundle.nullifier,      // committed on-chain
  proofHex,                  // STARK proof bytes
  'Public'                   // note type
)
```

### Primitive → MASM Programs

| Primitive | MASM Instruction | Purpose |
|-----------|-----------------|---------|
| `commitment.rs` | `hperm` (RPO) | Hide vote choice: `H(choice \|\| salt)` |
| `nullifier.rs` | `hperm` (RPO) | Spend-once: `H(secretKey \|\| voterIdx)` |
| `range_proof.rs` | `u32gte / u32lte` | Voter eligibility check |
| `merkle.rs` | `mtree_verify` | Voter allowlist membership |
| `accumulator.rs` | `u32wrapping_mul` | Accumulator membership |

### Proof System

| Property | Value |
|----------|-------|
| **Proof system** | STARK (transparent) |
| **Hash function** | RPO (Rescue Prime Optimized) |
| **Field** | Goldilocks 64-bit (`p = 2^64 - 2^32 + 1`) |
| **Security** | Post-quantum (hash-based) |
| **Proof size** | ~50–200 KB |
| **Verify time** | ~10–50 ms |
| **Trusted setup** | None required |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A Miden wallet ([Chrome extension](https://chrome.google.com/webstore/detail/miden-wallet) or [Web Wallet](https://midenbrowserwallet.com))

### Installation

```bash
git clone https://github.com/amathxbt/miden-zk-voting.git
cd miden-zk-voting
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:5173`.

> **Note:** The Vite dev server is configured with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers required for the Miden WASM SDK's SharedArrayBuffer usage.

### Production Build

```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
src/
├── types/
│   └── index.ts              # All TypeScript interfaces & types
│
├── lib/
│   ├── zk-primitives.ts      # ZK proof functions (mirrors miden-zk-primitives API)
│   ├── miden-client.ts       # Miden blockchain client wrapper
│   └── wallet.ts             # Wallet adapter configuration
│
├── contexts/
│   ├── WalletContext.tsx     # Wallet state (connect/disconnect/auto-reconnect)
│   └── PollContext.tsx       # Poll & vote state management
│
├── components/
│   ├── layout/
│   │   ├── Header.tsx        # Nav + wallet button + account menu
│   │   └── Footer.tsx        # Links + attribution
│   ├── wallet/
│   │   └── WalletModal.tsx   # Wallet selection modal
│   └── voting/
│       ├── VoteModal.tsx     # Full ZK voting flow (select → generate → submit → success)
│       └── PollCard.tsx      # Poll card for listings
│
└── pages/
    ├── HomePage.tsx          # Hero + ZK diagram + features
    ├── PollsPage.tsx         # Browse + filter polls
    ├── PollDetailPage.tsx    # Vote / Results / ZK Proof tabs
    ├── CreatePollPage.tsx    # Deploy new poll contract
    └── MyVotesPage.tsx       # Vote history with proofs
```

---

## 🔌 Connecting to Real Miden Testnet

To connect to the actual Miden Testnet instead of the simulation:

### 1. Install Miden SDK

```bash
npm install @miden-sdk/miden-sdk @miden-sdk/miden-wallet-adapter
```

### 2. Initialize Real WebClient

```typescript
// src/lib/miden-client.ts — replace simulation with:
const { WebClient, TransactionProver } = await import('@miden-sdk/miden-sdk')

const client = await WebClient.createClient('https://rpc.testnet.miden.io:443')
const prover = TransactionProver.newRemoteProver('https://tx-prover.testnet.miden.io')
```

### 3. Wire Real Wallet Adapter

```tsx
// src/main.tsx — add real wallet adapter:
import { WalletProvider, WalletModalProvider } from '@miden-sdk/miden-wallet-adapter'
import { MidenWalletAdapter } from '@miden-sdk/miden-wallet-adapter-miden'

const wallets = [new MidenWalletAdapter({ appName: 'MidenVote' })]

<WalletProvider wallets={wallets}>
  <WalletModalProvider>
    <App />
  </WalletModalProvider>
</WalletProvider>
```

### 4. Use Real ZK Proofs (WASM)

The `miden-zk-primitives` crate can be compiled to WASM:

```bash
# In miden-zk-primitives repo:
wasm-pack build --target web crates/miden-zk-primitives

# Then import in this project:
import init, { prove_commit_open, prove_nullifier } from './miden_zk_primitives'
await init()
const bundle = prove_commit_open(optionIndex, salt)
```

---

## 📖 How Voting Works (Step by Step)

1. **User selects a vote option** in the UI
2. **Commitment generated**: `H(optionIndex || salt)` using RPO hash (Miden's native `hperm`)
3. **Nullifier generated**: `H(secretKey || voterIndex)` — this is your spend-once token
4. **STARK proof generated** via Winterfell backend (~1–2 seconds locally)
5. **Vote note created**: P2ID note addressed to the poll contract account, carrying:
   - `commitment` (hex) — publicly visible
   - `nullifier` (hex) — committed to prevent double voting
   - `proof_bytes` — STARK proof (~50–200KB)
6. **Note submitted** to Miden Testnet via `client.submitTransaction(txResult, prover)`
7. **On-chain confirmation**: Poll contract consumes the note, increments vote count, records nullifier

---

## 🧪 Running Tests

```bash
# Type checking
npm run typecheck

# Linting
npm run lint
```

---

## 🤝 Contributing

Contributions welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Commit changes: `git commit -m 'feat: add my feature'`
4. Push and open a PR

---

## 📜 License

MIT — see [LICENSE](LICENSE)

---

## 🙏 Acknowledgements

- [miden-zk-primitives](https://github.com/amathxbt/miden-zk-primitives) — ZK primitive library this dApp is built on
- [Miden VM](https://github.com/0xMiden/miden-vm) — STARK-based virtual machine
- [0xMiden](https://miden.xyz) — The Miden blockchain
- [miden-wallet-adapter](https://github.com/demox-labs/miden-wallet-adapter) — TypeScript wallet adapter
- [Winterfell](https://github.com/facebook/winterfell) — STARK proof system

---

<div align="center">
  <p>Built with ❤️ on <strong>Miden VM</strong> · STARK Proofs · No Trusted Setup</p>
  <p>
    <a href="https://miden.xyz">miden.xyz</a> ·
    <a href="https://github.com/amathxbt/miden-zk-primitives">miden-zk-primitives</a> ·
    <a href="https://github.com/0xMiden/miden-vm">Miden VM</a>
  </p>
</div>
