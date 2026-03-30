import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useWallet } from '../../contexts/WalletContext'
import WalletModal from '../wallet/WalletModal'
import { truncateAddress } from '../../lib/wallet'

export default function Header() {
  const { connected, account, disconnect } = useWallet()
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const location = useLocation()

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/polls', label: 'Polls' },
    { to: '/create', label: 'Create Poll' },
    { to: '/my-votes', label: 'My Votes' },
  ]

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/8 bg-[#0a0a0f]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-lg shadow-lg shadow-purple-900/40 group-hover:scale-105 transition-transform">
                🗳️
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-white text-base tracking-tight">MidenVote</span>
                <span className="text-xs text-slate-500 font-mono">zkVM · STARK</span>
              </div>
            </Link>

            {/* Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive(link.to)
                      ? 'bg-purple-500/15 text-purple-300 border border-purple-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-3">
              {/* Network badge */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs text-cyan-400 font-mono font-medium">Miden Testnet</span>
              </div>

              {/* Wallet button */}
              {connected && account ? (
                <div className="relative">
                  <button
                    onClick={() => setShowAccountMenu(!showAccountMenu)}
                    className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 hover:border-purple-500/50 transition-all duration-200"
                  >
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-xs font-bold">
                      {account.id.slice(2, 4).toUpperCase()}
                    </div>
                    <span className="text-sm font-mono text-purple-200">
                      {truncateAddress(account.id)}
                    </span>
                    <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showAccountMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {showAccountMenu && (
                    <div className="absolute right-0 mt-2 w-64 glass rounded-xl border border-white/10 shadow-2xl shadow-black/50 overflow-hidden">
                      <div className="p-4 border-b border-white/8">
                        <p className="text-xs text-slate-500 mb-1">Connected Account</p>
                        <p className="font-mono text-sm text-slate-200 break-all">{account.id}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="badge-network">Miden Testnet</span>
                          <span className="badge bg-yellow-500/15 text-yellow-400 border border-yellow-500/20">
                            ◈ {account.balance.toLocaleString()} MIDEN
                          </span>
                        </div>
                      </div>
                      <div className="p-2">
                        <Link
                          to="/my-votes"
                          onClick={() => setShowAccountMenu(false)}
                          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/8 transition-colors"
                        >
                          <span>📋</span> My Votes
                        </Link>
                        <a
                          href={`https://testnet.midenscan.io/account/${account.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/8 transition-colors"
                          onClick={() => setShowAccountMenu(false)}
                        >
                          <span>🔍</span> View on Explorer
                        </a>
                        <button
                          onClick={() => { disconnect(); setShowAccountMenu(false) }}
                          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/8 transition-colors"
                        >
                          <span>🔌</span> Disconnect
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setShowWalletModal(true)}
                  className="btn-primary flex items-center gap-2"
                >
                  <span>🔗</span>
                  Connect Wallet
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Click outside to close account menu */}
        {showAccountMenu && (
          <div className="fixed inset-0 z-[-1]" onClick={() => setShowAccountMenu(false)} />
        )}
      </header>

      <WalletModal open={showWalletModal} onClose={() => setShowWalletModal(false)} />
    </>
  )
}
