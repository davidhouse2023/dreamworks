import { forwardRef, useEffect, useRef, useState, type ForwardedRef } from 'react'
import { completeToStep, composePrompts, orderedShots, shotLabel, toneOf } from '../model'
import { useApp } from '../store'
import type { Project, Shot } from '../types'

const NEED_FRAME_HINT = '请先生成分镜图'

export function GenerateStep({ project }: { project: Project }) {
  const { updateProject, toast } = useApp()
  const [episodeId, setEpisodeId] = useState(project.episodes[0]?.id ?? '')
  const rows = orderedShots(project, episodeId)
  const [shotId, setShotId] = useState(rows[0]?.shot.id ?? '')
  const [mode, setMode] = useState<'frame' | 'video'>('frame')
  const current = rows.find((row) => row.shot.id === shotId) ?? rows[0]
  const tone = toneOf(project.visualStyle)

  function up(recipe: (draft: Project) => void) {
    updateProject(project.id, recipe)
  }

  if (!project.episodes.length) return <p className="empty-line">还没有剧集。</p>

  return (
    <div className="gen-page">
      <aside>
        <label className="gen-episode-pick">
          <select
            className="gen-episode-select"
            value={episodeId}
            aria-label="选择集"
            onChange={(event) => {
              setEpisodeId(event.target.value)
              const first = orderedShots(project, event.target.value)[0]
              setShotId(first?.shot.id ?? '')
            }}
          >
            {project.episodes.map((ep) => (
              <option key={ep.id} value={ep.id}>{ep.title}</option>
            ))}
          </select>
        </label>
        <div className="shot-list">
          {rows.map((row) => (
            <button key={row.shot.id} type="button" className={current?.shot.id === row.shot.id ? 'shot-item on' : 'shot-item'} onClick={() => setShotId(row.shot.id)}>
              <strong>{shotLabel(row.sceneNo, row.shotNo)}</strong>
              <span>{row.shot.duration}s · {row.shot.size}</span>
              <em>{row.shot.frameReady ? '分镜图已生成' : '分镜图未生成'} · {row.shot.videoReady ? '视频已生成' : '视频未生成'}</em>
            </button>
          ))}
          {rows.length === 0 && <p className="empty-line">这一集还没有分镜。</p>}
        </div>
      </aside>
      <section className="gen-main">
        {current ? (
          <GenPreviewBlock
            mode={mode}
            shot={current.shot}
            tone={tone}
            project={project}
            up={up}
            onModeChange={setMode}
          />
        ) : (
          <p className="empty-line">先在分镜设计里添加分镜。</p>
        )}
      </section>
      <div className="gen-page-foot">
        <BatchGenerateMenu
          episodeId={episodeId}
          episodeTitle={project.episodes.find((ep) => ep.id === episodeId)?.title ?? '本集'}
          up={up}
          toast={toast}
        />
        <button
          className="primary"
          type="button"
          onClick={() => up((draft) => {
            completeToStep(draft, 5)
          })}
        >
          下一步：成片交付
        </button>
      </div>
    </div>
  )
}

function BatchGenerateMenu({
  episodeId,
  episodeTitle,
  up,
  toast,
}: {
  episodeId: string
  episodeTitle: string
  up: (recipe: (draft: Project) => void) => void
  toast: (message: string) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  function batchFrames() {
    up((draft) => {
      let count = 0
      for (const shot of draft.shots) {
        if (shot.episodeId === episodeId) {
          shot.frameReady = true
          count++
        }
      }
      if (count > 0) toast(`已为${episodeTitle}标记 ${count} 个分镜图`)
    })
    setOpen(false)
  }

  function batchVideos() {
    up((draft) => {
      let count = 0
      for (const shot of draft.shots) {
        if (shot.episodeId === episodeId && shot.frameReady) {
          shot.videoReady = true
          count++
        }
      }
      if (count > 0) toast(`已为${episodeTitle}标记 ${count} 个视频`)
      else toast('请先生成该集的分镜图')
    })
    setOpen(false)
  }

  return (
    <div className="gen-batch" ref={rootRef}>
      <button
        className="ghost"
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        批量生成
      </button>
      {open && (
        <div className="gen-batch-menu" role="menu">
          <button type="button" role="menuitem" onClick={batchFrames}>批量生成分镜图</button>
          <button type="button" role="menuitem" onClick={batchVideos}>批量生成视频</button>
        </div>
      )}
    </div>
  )
}

function GenModeFlow({
  mode,
  frameReady,
  onModeChange,
  className,
}: {
  mode: 'frame' | 'video'
  frameReady: boolean
  onModeChange: (mode: 'frame' | 'video') => void
  className?: string
}) {
  return (
    <div className={['gen-mode-flow', className].filter(Boolean).join(' ')} role="tablist" aria-label="生成类型">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'frame'}
        className={mode === 'frame' ? 'gen-mode-btn on' : 'gen-mode-btn'}
        onClick={() => onModeChange('frame')}
      >
        分镜图
      </button>
      <span className="gen-mode-dots" aria-hidden data-ready={frameReady || undefined}>
        <i /><i /><i />
      </span>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'video'}
        className={mode === 'video' ? 'gen-mode-btn on' : 'gen-mode-btn'}
        onClick={() => onModeChange('video')}
      >
        视频
      </button>
    </div>
  )
}

function GenPreviewBlock({
  mode,
  shot,
  tone,
  project,
  up,
  onModeChange,
}: {
  mode: 'frame' | 'video'
  shot: Shot
  tone: ReturnType<typeof toneOf>
  project: Project
  up: (recipe: (draft: Project) => void) => void
  onModeChange: (mode: 'frame' | 'video') => void
}) {
  const slotRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLButtonElement>(null)
  const [promptAlign, setPromptAlign] = useState<{ width: number; marginLeft: number } | null>(null)

  useEffect(() => {
    const slot = slotRef.current
    const preview = previewRef.current
    if (!slot || !preview) return

    const sync = () => {
      const slotRect = slot.getBoundingClientRect()
      const previewRect = preview.getBoundingClientRect()
      setPromptAlign({
        width: Math.round(previewRect.width),
        marginLeft: Math.round(previewRect.left - slotRect.left),
      })
    }

    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(slot)
    observer.observe(preview)
    const top = slot.querySelector('.gen-preview-top')
    if (top) observer.observe(top)
    window.addEventListener('resize', sync)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', sync)
    }
  }, [mode, shot.id, shot.frameReady, shot.videoReady])

  return (
    <div className="gen-preview-slot" ref={slotRef}>
      <div
        className="gen-preview-top"
        style={promptAlign ? { width: promptAlign.width, marginLeft: promptAlign.marginLeft } : undefined}
      >
        <div className="gen-preview-tab-row">
          <GenModeFlow
            className="gen-preview-mode-bar"
            mode={mode}
            frameReady={shot.frameReady}
            onModeChange={onModeChange}
          />
        </div>
      </div>
      <div className="gen-monitor-shell">
        <PreviewGenerate
          ref={previewRef}
          mode={mode}
          shot={shot}
          tone={tone}
          onGenerate={() => {
            if (mode === 'frame') {
              patchPrompt(up, shot.id, { frameReady: true })
              return
            }
            if (shot.frameReady) patchPrompt(up, shot.id, { videoReady: true })
          }}
        />
      </div>
      <div
        className="gen-prompt-slot"
        style={promptAlign ? { width: promptAlign.width, marginLeft: promptAlign.marginLeft } : undefined}
      >
        {mode === 'frame' && (
          <Prompt
            label="首帧提示词"
            value={shot.firstPrompt}
            onChange={(value) => patchPrompt(up, shot.id, { firstPrompt: value })}
            onRewrite={() => {
              const next = composePrompts(shot, project.globalStyle, project.characters)
              patchPrompt(up, shot.id, { firstPrompt: next.first })
            }}
          />
        )}
        {mode === 'video' && (
          <Prompt
            label="视频运动提示词"
            value={shot.motionPrompt}
            onChange={(value) => patchPrompt(up, shot.id, { motionPrompt: value })}
            onRewrite={() => {
              const next = composePrompts(shot, project.globalStyle, project.characters)
              patchPrompt(up, shot.id, { motionPrompt: next.motion })
            }}
          />
        )}
      </div>
    </div>
  )
}

const PreviewGenerate = forwardRef(function PreviewGenerate(
  {
    mode,
    shot,
    tone,
    onGenerate,
  }: {
    mode: 'frame' | 'video'
    shot: Shot
    tone: ReturnType<typeof toneOf>
    onGenerate: () => void
  },
  ref: ForwardedRef<HTMLButtonElement>,
) {
  const ready = mode === 'frame' ? shot.frameReady : shot.videoReady
  const blocked = mode === 'video' && !shot.frameReady
  const actionLabel = mode === 'frame' ? '生成分镜图' : '生成视频'

  return (
    <button
      ref={ref}
      type="button"
      className={['monitor', 'gen-monitor', 'gen-preview-hit', blocked ? 'blocked' : ''].filter(Boolean).join(' ')}
      style={{ background: tone.bg, color: tone.fg }}
      disabled={blocked}
      title={blocked ? NEED_FRAME_HINT : actionLabel}
      aria-label={blocked ? NEED_FRAME_HINT : ready ? `点击重新${actionLabel}` : `点击${actionLabel}`}
      onClick={onGenerate}
    >
      {ready ? (
        <div className="frame-card">
          <span style={{ color: tone.accent }}>{shot.size} · {shot.camera}</span>
          <p>{shot.description || '没有画面描写'}</p>
          {mode === 'video' && <small>运动：{shot.action || shot.camera}</small>}
          <span className="gen-preview-cta">点击重新生成</span>
        </div>
      ) : (
        <div className="frame-empty">
          <strong>{mode === 'frame' ? '分镜图尚未生成' : '视频尚未生成'}</strong>
          <span>{blocked ? NEED_FRAME_HINT : `点击画面${actionLabel}`}</span>
        </div>
      )}
    </button>
  )
})

function Prompt({
  label,
  value,
  className,
  onChange,
  onRewrite,
}: {
  label: string
  value: string
  className?: string
  onChange: (value: string) => void
  onRewrite: () => void
}) {
  return (
    <label className={className ? `prompt ${className}` : 'prompt'}>
      <span>
        {label}
        <button className="text-btn" type="button" onClick={onRewrite}></button>
      </span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function patchPrompt(up: (recipe: (draft: Project) => void) => void, id: string, fields: Partial<Shot>) {
  up((draft) => {
    const shot = draft.shots.find((item) => item.id === id)
    if (!shot) return
    if (fields.videoReady && !shot.frameReady) return
    Object.assign(shot, fields)
  })
}