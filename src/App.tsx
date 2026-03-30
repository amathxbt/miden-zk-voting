import { Routes, Route } from 'react-router-dom'
import { WalletProvider } from './contexts/WalletContext'
import { PollProvider } from './contexts/PollContext'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './pages/HomePage'
import PollsPage from './pages/PollsPage'
import PollDetailPage from './pages/PollDetailPage'
import CreatePollPage from './pages/CreatePollPage'
import MyVotesPage from './pages/MyVotesPage'

export default function App() {
  return (
    <WalletProvider>
      <PollProvider>
        <div className="min-h-screen flex flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/polls" element={<PollsPage />} />
              <Route path="/polls/:id" element={<PollDetailPage />} />
              <Route path="/create" element={<CreatePollPage />} />
              <Route path="/my-votes" element={<MyVotesPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </PollProvider>
    </WalletProvider>
  )
}
