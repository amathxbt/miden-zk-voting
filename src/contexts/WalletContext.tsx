import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { WalletState, WalletType, MidenAccount } from '../types'
import { connectWallet } from '../lib/wallet'
import { midenClient } from '../lib/miden-client'
import { saveWalletToStorage, loadWalletFromStorage, clearWalletFromStorage } from '../lib/miden-client'
import toast from 'react-hot-toast'

interface WalletContextValue extends WalletState {
  connect: (walletType: WalletType) => Promise<void>
  disconnect: () => void
}

const WalletContext = createContext<WalletContextValue | null>(null)

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>({
    connected: false,
    connecting: false,
    account: null,
    walletType: null,
    error: null,
  })

  // Auto-reconnect from localStorage
  useEffect(() => {
    const saved = loadWalletFromStorage()
    if (saved) {
      const { accountId, walletType } = saved
      midenClient.connect(accountId).then(account => {
        setState({ connected: true, connecting: false, account, walletType: walletType as WalletType, error: null })
      }).catch(() => clearWalletFromStorage())
    }
  }, [])

  const connect = useCallback(async (walletType: WalletType) => {
    setState(s => ({ ...s, connecting: true, error: null }))
    try {
      const account: MidenAccount = await connectWallet(walletType)
      await midenClient.connect(account.id)
      saveWalletToStorage(account.id, walletType)
      setState({ connected: true, connecting: false, account, walletType, error: null })
      toast.success(`Connected: ${account.id.slice(0, 10)}...`, { icon: '🟣' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed'
      setState(s => ({ ...s, connecting: false, error: msg }))
      toast.error(`Wallet connection failed: ${msg}`)
    }
  }, [])

  const disconnect = useCallback(() => {
    midenClient.disconnect()
    clearWalletFromStorage()
    setState({ connected: false, connecting: false, account: null, walletType: null, error: null })
    toast('Wallet disconnected', { icon: '👋' })
  }, [])

  return (
    <WalletContext.Provider value={{ ...state, connect, disconnect }}>
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used within WalletProvider')
  return ctx
}
