import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { presetLibrary, uid } from './model'
import type { LibraryItem, Project, Route, Toast } from './types'

const KEY = 'dreamworks.v1'

type State = {
  route: Route
  projects: Project[]
  library: LibraryItem[]
  toasts: Toast[]
}

type Action =
  | { type: 'go'; route: Route }
  | { type: 'create'; project: Project }
  | { type: 'update'; id: string; recipe: (project: Project) => void }
  | { type: 'delete-project'; id: string }
  | { type: 'add-library'; item: LibraryItem }
  | { type: 'delete-library'; id: string }
  | { type: 'toast'; text: string }
  | { type: 'dismiss-toast'; id: string }

type Store = {
  state: State
  go: (route: Route) => void
  createProject: (project: Project) => void
  updateProject: (id: string, recipe: (project: Project) => void) => void
  deleteProject: (id: string) => void
  addLibrary: (item: LibraryItem) => void
  deleteLibrary: (id: string) => void
  toast: (text: string) => void
}

const Ctx = createContext<Store | null>(null)

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<State>
      if (Array.isArray(parsed.projects) && Array.isArray(parsed.library)) {
        return {
          route: parsed.route?.name ? parsed.route : { name: 'home' },
          projects: parsed.projects.map((project) => ({
            ...project,
            furthestUnlocked: project.furthestUnlocked ?? project.step ?? 1,
          })),
          library: parsed.library,
          toasts: [],
        }
      }
    }
  } catch {
    /* 使用空白状态 */
  }
  return { route: { name: 'home' }, projects: [], library: presetLibrary(), toasts: [] }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'go':
      return { ...state, route: action.route }
    case 'create':
      return { ...state, projects: [action.project, ...state.projects], route: { name: 'project', id: action.project.id } }
    case 'update':
      return {
        ...state,
        projects: state.projects.map((project) => {
          if (project.id !== action.id) return project
          const next = structuredClone(project)
          action.recipe(next)
          next.updatedAt = Date.now()
          return next
        }),
      }
    case 'delete-project': {
      const projects = state.projects.filter((project) => project.id !== action.id)
      const route = state.route.name === 'project' && state.route.id === action.id ? { name: 'projects' as const } : state.route
      return { ...state, projects, route }
    }
    case 'add-library':
      return { ...state, library: [action.item, ...state.library] }
    case 'delete-library':
      return { ...state, library: state.library.filter((item) => item.id !== action.id) }
    case 'toast':
      return { ...state, toasts: [...state.toasts, { id: uid(), text: action.text }] }
    case 'dismiss-toast':
      return { ...state, toasts: state.toasts.filter((item) => item.id !== action.id) }
    default:
      return state
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    const { toasts, ...rest } = state
    void toasts
    localStorage.setItem(KEY, JSON.stringify(rest))
  }, [state])

  useEffect(() => {
    const current = state.toasts[0]
    if (!current) return
    const timer = window.setTimeout(() => dispatch({ type: 'dismiss-toast', id: current.id }), 2600)
    return () => window.clearTimeout(timer)
  }, [state.toasts])

  const api = useMemo<Store>(
    () => ({
      state,
      go: (route) => dispatch({ type: 'go', route }),
      createProject: (project) => dispatch({ type: 'create', project }),
      updateProject: (id, recipe) => dispatch({ type: 'update', id, recipe }),
      deleteProject: (id) => dispatch({ type: 'delete-project', id }),
      addLibrary: (item) => dispatch({ type: 'add-library', item }),
      deleteLibrary: (id) => dispatch({ type: 'delete-library', id }),
      toast: (text) => dispatch({ type: 'toast', text }),
    }),
    [state],
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('store missing')
  return ctx
}
