export type SourceKind = 'script' | 'idea' | 'video'
export type Step = 1 | 2 | 3 | 4 | 5
export type AssetKind = 'character' | 'scene' | 'tool'
export type VariantOrigin = 'extract' | 'local' | 'ai' | 'library'

export type Variant = {
  id: string
  name: string
  note: string
  origin: VariantOrigin
  fileName?: string
  preview?: string
}

export type Voice = {
  name: string
  origin: 'preset' | 'import' | 'ai'
  fileName?: string
}

export type Asset = {
  id: string
  kind: AssetKind
  name: string
  summary: string
  variants: Variant[]
  voice?: Voice
}

export type Scene = {
  id: string
  title: string
  body: string
}

export type Episode = {
  id: string
  title: string
  scenes: Scene[]
}

export type Shot = {
  id: string
  episodeId: string
  sceneId: string
  order: number
  duration: number
  description: string
  action: string
  size: string
  camera: string
  dialogue: string
  firstPrompt: string
  motionPrompt: string
  frameReady: boolean
  videoReady: boolean
}

export type Clip = {
  id: string
  shotId: string
  episodeId: string
  trimIn: number
  trimOut: number
  subtitle: string
  sticker: string
}

export type Plot = {
  id: string
  title: string
  summary: string
}

export type Project = {
  id: string
  name: string
  source: SourceKind
  inputText: string
  videoName?: string
  createdAt: number
  updatedAt: number
  draftSavedAt?: number
  step: Step
  /** Highest step tab the user may open (1 always; advances when finishing each leg). */
  furthestUnlocked?: Step
  direction?: string
  duration?: string
  directionConfirmed: boolean
  plotId?: string
  plots: Plot[]
  visualStyle?: string
  globalStyle: string
  scriptReady: boolean
  extracted: boolean
  synopsis: string
  characters: string[]
  episodes: Episode[]
  assets: Asset[]
  shots: Shot[]
  clips: Clip[]
}

export type LibraryKind = AssetKind | 'voice'

export type LibraryItem = {
  id: string
  kind: LibraryKind
  name: string
  summary: string
  origin: 'preset' | 'project'
  projectName?: string
  voiceName?: string
  savedAt: number
}

export type Route =
  | { name: 'home' }
  | { name: 'library' }
  | { name: 'projects' }
  | { name: 'project'; id: string }

export type Toast = { id: string; text: string }
