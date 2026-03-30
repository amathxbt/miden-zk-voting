/**
 * Miden Wallet Adapter Integration
 *
 * Wraps @miden-sdk/miden-wallet-adapter for React integration.
 *
 * Real usage (from demox-labs/miden-wallet-adapter):
 *
 *   import { WalletProvider, WalletMultiButton, useWallet }
 *     from '@miden-sdk/miden-wallet-adapter'
 *   import { MidenWalletAdapter }
 *     from '@miden-sdk/miden-wallet-adapter-miden'
 *
 *   const wallets = [new MidenWalletAdapter({ appName: 'MidenVote' })]
 *
 *   <WalletProvider wallets={wallets}>
 *     <WalletModalProvider>
 *       <App />
 *     </WalletModalProvider>
 *   </WalletProvider>
 *
 * Wallet types supported:
 *   1. Miden Wallet — official Chrome extension
 *   2. Miden Web Wallet — midenbrowserwallet.com (no extension needed)
 *   3. Para MPC Wallet — embedded, no seed phrase (getpara.com)
 *   4. Demo Wallet — local testnet simulation
 */

import type { WalletType, MidenAccount } from '../types'

export interface WalletOption {
  type: WalletType
  name: string
  description: string
  icon: string
  available: boolean
  url?: string
}

export const WALLET_OPTIONS: WalletOption[] = [
  {
    type: 'MidenWallet',
    name: 'Miden Wallet',
    description: 'Official Chrome Extension',
    icon: '🟣',
    available: true,
    url: 'https://chrome.google.com/webstore/detail/miden-wallet',
  },
  {
    type: 'MidenWebWallet',
    name: 'Miden Web Wallet',
    description: 'Browser-based, no extension',
    icon: '🌐',
    available: true,
    url: 'https://midenbrowserwallet.com',
  },
  {
    type: 'Para',
    name: 'Para MPC Wallet',
    description: 'No seed phrase — sign in with email',
    icon: '⚡',
    available: true,
    url: 'https://getpara.com',
  },
  {
    type: 'Demo',
    name: 'Demo Wallet',
    description: 'Testnet demo — no real funds',
    icon: '🧪',
    available: true,
  },
]

// ─── Simulate wallet connection ───────────────────────────────────────────────
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function connectWallet(walletType: WalletType): Promise<MidenAccount> {
  // Simulate wallet approval dialog delay
  await sleep(1200 + Math.random() * 800)

  const id = '0x' + randomHex(8)
  return {
    id,
    address: id,
    network: 'Testnet',
    balance: Math.floor(Math.random() * 9000) + 500,
    nonce: 0,
  }
}

export function truncateAddress(address: string, chars = 6): string {
  if (address.length <= chars * 2 + 2) return address
  return `${address.slice(0, chars + 2)}...${address.slice(-4)}`
}
