import { HomePage } from './pages/Home'
import { LibraryPage } from './pages/Library'
import { ProjectsPage } from './pages/Projects'
import { Workspace } from './pages/Workspace'
import { useApp } from './store'

export function App() {
  const { state } = useApp()
  return (
    <>
      {state.route.name === 'home' && <HomePage />}
      {state.route.name === 'library' && <LibraryPage />}
      {state.route.name === 'projects' && <ProjectsPage />}
      {state.route.name === 'project' && <Workspace projectId={state.route.id} />}
      <div className="toasts" aria-live="polite">
        {state.toasts.map((item) => (
          <div key={item.id} className="toast">{item.text}</div>
        ))}
      </div>
    </>
  )
}
