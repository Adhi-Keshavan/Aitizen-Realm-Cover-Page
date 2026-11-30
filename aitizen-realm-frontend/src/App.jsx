import { useCallback, useState } from 'react'
import Hero from './components/hero/hero'
import Idea from './components/idea/Idea'
import HowItWorks from './components/howItWorks/HowItWorks'
import Agents from './components/agents/Agents'
import HumanWorld from './components/humanWorld/HumanWorld'
import AutonomousAction from './components/autonomousAction/AutonomousAction'
import Future from './components/future/Future'
import ProjectInfo from './components/projectInfo/ProjectInfo'
import LoadingScreen from './components/loadingScreen/LoadingScreen'
import './App.css'
import './sections-theme.css'

function App() {
  const [loading, setLoading] = useState(true)
  const [modelIntro, setModelIntro] = useState(false)
  const [hideOpeningModel, setHideOpeningModel] = useState(false)
  const [modelLeaving, setModelLeaving] = useState(false)
  const enterRealm = useCallback(() => {
    setLoading(false)
    setModelIntro(true)
  }, [])
  const beginModelExit = useCallback(() => setModelLeaving(true), [])
  const finishModelIntro = useCallback(() => {
    setModelIntro(false)
    setModelLeaving(false)
    setHideOpeningModel(true)
  }, [])

  return (
    <main className="app-shell">
      {loading && <LoadingScreen onEnter={enterRealm} />}
      {/* 1. Cinematic 3D Split-Face & Face-to-Face Hero Experience */}
      <Hero
        modelIntro={modelIntro}
        modelLeaving={modelLeaving}
        hideOpeningModel={hideOpeningModel}
        onModelExitStart={beginModelExit}
        onIntroComplete={finishModelIntro}
      />

      {/* 2. The Idea: From Intelligence to Action */}
      <Idea />

      {/* 3. How Aitizen Works: The 6-Stage Autonomous Cognitive Cycle */}
      <HowItWorks />

      {/* 4. AI Agents: Everyday Autonomous Activities */}
      <Agents />

      {/* 5. The Human World: Real-World Environments */}
      <HumanWorld />

      {/* 6. Autonomous Action: Situational Resilience & Stress-Testing */}
      <AutonomousAction />

      {/* 7. The Future: Vision Manifesto */}
      <Future />

      {/* 8. Project Information: Academic Final Year Documentation & Credentials */}
      <ProjectInfo />
    </main>
  )
}

export default App
