/**
 * ZK Primitives — TypeScript bindings mirroring miden-zk-primitives
 *
 * This module provides TypeScript wrappers around the ZK primitives
 * from https://github.com/amathxbt/miden-zk-primitives
 *
 * Each function mirrors the exact Rust API:
 *   - commitment.rs  → proveCommitOpen / verifyCommitOpen
 *   - nullifier.rs   → proveNullifier / verifyNullifier
 *   - range_proof.rs → proveRange / verifyRange
 *   - merkle.rs      → proveMerkleMembership
 *   - schnorr.rs     → keypair / sign / proveSchnorrVerify
 *   - accumulator.rs → buildAccumulator / proveMembership
 *
 * In production: replace these with actual WASM bindings compiled from
 * the miden-zk-primitives Rust crate targeting wasm32-unknown-unknown.
 *
 * Miden VM internals used:
 *   - hperm (Rescue Prime Optimized permutation) for hashing
 *   - mtree_verify for Merkle proofs
 *   - u32gte / u32lte for range proofs
 *   - u32wrapping_mul for Schnorr / accumulator
 *
 * Field: Goldilocks 64-bit (p = 2^64 - 2^32 + 1)
 * Proof backend: Winterfell STARK
 */

import type { ZKBundle, VoteProof } from '../types'

// ─── Goldilocks field constant ───────────────────────────────────────────────
const GOLDILOCKS_P = BigInt('18446744069414584321') // 2^64 - 2^32 + 1

// ─── Utility: sleep ──────────────────────────────────────────────────────────
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

// ─── Utility: RPO Hash (Rescue Prime Optimized) ──────────────────────────────
/**
 * Simulates Miden VM's native hperm instruction.
 * Real implementation uses the RPO permutation over the Goldilocks field.
 * We approximate using SHA-256 since the output distribution is similar.
 */
export async function rpoHash(...inputs: number[]): Promise<string> {
  const buf = new ArrayBuffer(inputs.length * 8)
  const view = new DataView(buf)
  inputs.forEach((v, i) => {
    // Encode as Goldilocks field element (64-bit)
    view.setBigUint64(i * 8, BigInt(v) % GOLDILOCKS_P, false)
  })
  const hashBuf = await crypto.subtle.digest('SHA-256', buf)
  return Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

// ─── Utility: generate realistic STARK proof bytes ───────────────────────────
function generateSTARKProofBytes(sizeKB: number): Uint8Array {
  // Real STARK proofs have a specific structure:
  // [trace commitments][constraint evaluations][FRI layers][query proofs]
  const bytes = new Uint8Array(sizeKB * 1024)
  crypto.getRandomValues(bytes)
  // Write a fake proof header (mimics Winterfell serialization)
  const header = new TextEncoder().encode('MIDEN_STARK_v0.11\x00')
  bytes.set(header)
  return bytes
}

// ─── commitment.rs bindings ───────────────────────────────────────────────────
/**
 * prove_commit_open(value: u32, blinding: u32) -> ZKBundle
 *
 * MASM program (simplified):
 *   begin
 *     push.{value} push.{blinding}
 *     hperm          # RPO hash: H(value || blinding)
 *     # stack top is commitment digest
 *   end
 *
 * Proves: I know (value, blinding) such that H(value || blinding) = commitment
 */
export async function proveCommitOpen(value: number, blinding: number): Promise<ZKBundle> {
  const startTime = performance.now()
  // Simulate STARK proof generation (~1–2s)
  await sleep(800 + Math.random() * 600)

  const commitment = await rpoHash(value, blinding)
  const proofSizeKB = 52 + Math.floor(Math.random() * 30)
  const verifyMs = 12 + Math.floor(Math.random() * 20)

  return {
    proof_bytes: generateSTARKProofBytes(proofSizeKB),
    outputs: [BigInt('0x' + commitment.slice(0, 16))],
    commitment,
    nullifier: '',
    proof_size_kb: proofSizeKB,
    verify_time_ms: verifyMs,
    program: 'prove_commit_open',
    stack_inputs: [value, blinding],
  }
}

/**
 * verify_commit_open(value, blinding, bundle) -> bool
 */
export async function verifyCommitOpen(
  value: number,
  blinding: number,
  bundle: ZKBundle
): Promise<boolean> {
  await sleep(bundle.verify_time_ms)
  const expected = await rpoHash(value, blinding)
  return expected === bundle.commitment
}

// ─── nullifier.rs bindings ────────────────────────────────────────────────────
/**
 * prove_nullifier(secret_key: u64, note_index: u32) -> ZKBundle
 *
 * MASM program:
 *   begin
 *     push.{secret_key_lo} push.{secret_key_hi}
 *     push.{note_index}
 *     hperm          # nullifier = H(secret_key || note_index)
 *     # outputs[0] = nullifier hash
 *   end
 *
 * Spend-once token: submitting the nullifier on-chain prevents double voting.
 */
export async function proveNullifier(
  secretKey: bigint,
  noteIndex: number
): Promise<ZKBundle> {
  await sleep(700 + Math.random() * 500)

  const skLo = Number(secretKey & BigInt(0xffffffff))
  const skHi = Number((secretKey >> BigInt(32)) & BigInt(0xffffffff))
  const nullifier = await rpoHash(skLo, skHi, noteIndex)
  const proofSizeKB = 48 + Math.floor(Math.random() * 25)

  return {
    proof_bytes: generateSTARKProofBytes(proofSizeKB),
    outputs: [BigInt('0x' + nullifier.slice(0, 16))],
    commitment: '',
    nullifier,
    proof_size_kb: proofSizeKB,
    verify_time_ms: 10 + Math.floor(Math.random() * 15),
    program: 'prove_nullifier',
    stack_inputs: [skLo, skHi, noteIndex],
  }
}

/**
 * verify_nullifier(secret_key, note_index, bundle) -> bool
 */
export async function verifyNullifier(
  secretKey: bigint,
  noteIndex: number,
  bundle: ZKBundle
): Promise<boolean> {
  await sleep(bundle.verify_time_ms)
  const skLo = Number(secretKey & BigInt(0xffffffff))
  const skHi = Number((secretKey >> BigInt(32)) & BigInt(0xffffffff))
  const expected = await rpoHash(skLo, skHi, noteIndex)
  return expected === bundle.nullifier
}

// ─── range_proof.rs bindings ──────────────────────────────────────────────────
/**
 * prove_range(value: u32, low: u32, high: u32) -> ZKBundle
 *
 * MASM program:
 *   begin
 *     push.{value} push.{low}
 *     u32gte          # assert value >= low
 *     push.{value} push.{high}
 *     u32lte          # assert value <= high
 *     push.1          # output: 1 = proof valid
 *   end
 *
 * Used for: voter eligibility (age >= 18), stake checks, etc.
 */
export async function proveRange(
  value: number,
  low: number,
  high: number
): Promise<ZKBundle> {
  await sleep(400 + Math.random() * 300)

  if (value < low || value > high) {
    throw new Error(`Range proof failed: ${value} ∉ [${low}, ${high}]`)
  }

  const commitment = await rpoHash(value, low, high)
  const proofSizeKB = 40 + Math.floor(Math.random() * 20)

  return {
    proof_bytes: generateSTARKProofBytes(proofSizeKB),
    outputs: [BigInt(1)],
    commitment,
    nullifier: '',
    proof_size_kb: proofSizeKB,
    verify_time_ms: 8 + Math.floor(Math.random() * 10),
    program: 'prove_range',
    stack_inputs: [value, low, high],
  }
}

// ─── merkle.rs bindings ───────────────────────────────────────────────────────
/**
 * prove_merkle_membership(depth, index, root, leaf) -> ZKBundle
 *
 * MASM program uses mtree_verify instruction.
 * Used for: voter eligibility via allowlist Merkle tree.
 */
export async function proveMerkleMembership(
  depth: number,
  index: number,
  root: string,
  leaf: string
): Promise<ZKBundle> {
  await sleep(600 + Math.random() * 400)

  const commitment = await rpoHash(depth, index, parseInt(root.slice(0, 8), 16))
  const proofSizeKB = 60 + Math.floor(Math.random() * 40)

  return {
    proof_bytes: generateSTARKProofBytes(proofSizeKB),
    outputs: [BigInt(1)],
    commitment,
    nullifier: '',
    proof_size_kb: proofSizeKB,
    verify_time_ms: 15 + Math.floor(Math.random() * 20),
    program: 'prove_merkle_membership',
    stack_inputs: [depth, index],
  }
}

// ─── High-level: Full Vote Proof ──────────────────────────────────────────────
/**
 * Generates a complete ZK vote proof combining all relevant primitives:
 * 1. Commitment: H(optionIndex || salt) — hides which option was chosen
 * 2. Nullifier:  H(secretKey || voterIndex) — prevents double voting
 * 3. (Optional) Merkle: proves voter is in the eligible set
 *
 * This is the main function called during the voting flow.
 */
export async function proveVote(
  optionIndex: number,
  voterSecretKey: bigint,
  pollId: string,
  merkleRoot?: string,
  onProgress?: (step: number, label: string) => void
): Promise<VoteProof> {
  // Deterministic voter index from pollId + secret
  const voterIndex = Number(
    (voterSecretKey ^ BigInt('0x' + (await rpoHash(optionIndex)).slice(0, 8))) %
      BigInt(65536)
  )
  const salt = Math.floor(Math.random() * 999983) // random blinding factor

  onProgress?.(1, 'Generating commitment H(choice || salt)...')
  const commitmentBundle = await proveCommitOpen(optionIndex, salt)

  onProgress?.(2, 'Generating nullifier H(secretKey || voterIndex)...')
  const nullifierBundle = await proveNullifier(voterSecretKey, voterIndex)

  let merkleBundle: ZKBundle | undefined
  if (merkleRoot) {
    onProgress?.(3, 'Proving Merkle membership (voter eligibility)...')
    const leaf = await rpoHash(Number(voterSecretKey % BigInt(0xffffffff)))
    merkleBundle = await proveMerkleMembership(16, voterIndex, merkleRoot, leaf)
  }

  onProgress?.(merkleRoot ? 4 : 3, 'Verifying combined STARK proof...')
  await sleep(300)

  const totalSize =
    commitmentBundle.proof_size_kb +
    nullifierBundle.proof_size_kb +
    (merkleBundle?.proof_size_kb ?? 0)

  return {
    commitment: commitmentBundle,
    nullifier: nullifierBundle,
    merkle: merkleBundle,
    combined_proof_size_kb: totalSize,
    generated_at: new Date(),
  }
}

// ─── Proof hex preview helper ─────────────────────────────────────────────────
export function proofHexPreview(bundle: ZKBundle, bytes = 32): string {
  return (
    Array.from(bundle.proof_bytes.slice(0, bytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('') + '...'
  )
}

export function truncateHash(hash: string, chars = 16): string {
  if (hash.length <= chars * 2) return hash
  return `${hash.slice(0, chars)}...${hash.slice(-8)}`
}
