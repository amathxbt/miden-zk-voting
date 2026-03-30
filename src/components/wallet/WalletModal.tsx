import { useWallet } from '../../contexts/WalletContext'
import { WALLET_OPTIONS } from '../../lib/wallet'
import type { WalletType } from '../../types'

interface Props {
  open: boolean
  onClose: () => void
}

export default function WalletModal({ open, onClose }: Props) {
  const { connect, connecting } = useWallet()

  if (!open) return null

  const handleConnect = async (walletType: WalletType) => {
    await connect(walletType)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md glass rounded-2xl border border-white/15 shadow-2xl shadow-black/60 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-white/8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Connect Wallet</h2>
              <p className="text-sm text-slate-500 mt-0.5">Choose your Miden wallet to continue</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors">
              ✕
            </button>
          </div>
        </div>

        {/* Wallet options */}
        <div className="p-4 flex flex-col gap-2">
          {WALLET_OPTIONS.map(wallet => (
            <button
              key={wallet.type}
              onClick={() => handleConnect(wallet.type)}
              disabled={connecting}
              className="flex items-center gap-4 p-4 rounded-xl bg-white/3 border border-white/8 hover:bg-white/8 hover:border-white/20 transition-all duration-200 text-left group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-white/10 flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-105 transition-transform">
                {wallet.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white text-sm">{wallet.name}</span>
                  {wallet.type === 'Demo' && (
                    <span className="badge bg-yellow-500/15 text-yellow-400 border border-yellow-500/20 text-xs">Testnet</span>
                  )}
                  {wallet.type === 'Para' && (
                    <span className="badge bg-green-500/15 text-green-400 border border-green-500/20 text-xs">No seed phrase</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{wallet.description}</p>
              </div>
              {connecting ? (
                <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin flex-shrink-0" />
              ) : (
                <svg className="w-4 h-4 text-slate-600 group-hover:text-slate-300 transition-colors flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </button>
          ))}
        </div>

        {/* Footer note */}
        <div className="px-6 pb-5">
          <p className="text-xs text-slate-600 text-center">
            By connecting, you agree to interact with the Miden Testnet.{' '}
            <a href="https://miden.xyz" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">
              Learn more about Miden
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
