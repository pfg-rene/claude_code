import { useState } from 'react'
import './index.css'
import DataTapeAnalyzer from './components/DataTapeAnalyzer'
import HomeScreen from './components/HomeScreen'

function App() {
  const [screen, setScreen] = useState('home')

  if (screen === 'analyzer') {
    return <DataTapeAnalyzer onBack={() => setScreen('home')} />
  }

  return <HomeScreen onNavigate={setScreen} />
}

export default App
