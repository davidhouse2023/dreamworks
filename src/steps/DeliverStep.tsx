import { useEffect, useRef, useState } from 'react'
import { buildExportHtml, clipSpan, downloadText, locateShot, shotLabel, toneOf } from '../model'
import { useApp } from '../store'
import type { Clip, Project } from '../types'

export function DeliverStep({ project }: { project: Project }) {
  const { toast } = useApp()
  const [episodeId, setEpisodeId] = useState(project.episodes[0]?.id ?? '')
  const episode = project.episodes.find((item) => item.id === episodeId) ?? project.episodes[0]
  const clips = project.clips.filter((clip) => clip.episodeId === episode?.id)
  const [selected, setSelected] = useState(clips[0]?.id ?? '')
  const [playing, setPlaying] = useState<number | null>(null)
  const [clock, setClock] = useState(0)
  const tone = toneOf(project.visualStyle)
  const active = clips.find((clip) => clip.id === selected) ?? clips[0]
  const viewIndex = playing ?? Math.max(0, clips.findIndex((clip) => clip.id === active?.id))
  const view = clips[viewIndex] ?? active
  const clipsRef = useRef(clips)
  const projectRef = useRef(project)
  clipsRef.current = clips
  projectRef.current = project

  useEffect(() => {
    if (playing === null) return
    let frame = 0
    const started = performance.now()
    const tick = (now: number) => {
      const list = clipsRef.current
      const clip = list[playing]
      if (!clip) {
        setPlaying(null)
        return
      }
      const located = locateShot(projectRef.current, clip.shotId)
      const span = clipSpan(clip, located?.shot)
      const elapsed = (now - started) / 1000
      if (elapsed >= span.length) {
        setPlaying(playing + 1 >= list.length ? null : playing + 1)
        setClock(0)
        return
      }
      setClock(elapsed)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  if (!episode) return <p className="empty-line">还没有可以导出的集。</p>

  function exportFilm() {
    const html = buildExportHtml(project, episode.id)
    downloadText(`${project.name}-${episode.title}.html`, html)
    toast(`已导出${episode.title}`)
  }

  return (
    <div className="deliver">
      <header className="deliver-head">
        <label className="gen-episode-pick">
          <select
            className="gen-episode-select"
            value={episode.id}
            aria-label="选择集"
            onChange={(event) => { setEpisodeId(event.target.value); setSelected(''); setPlaying(null) }}
          >
            {project.episodes.map((item) => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </label>
        <span className="spacer" />
        <button className="primary" type="button" onClick={exportFilm}>导出本集成片</button>
      </header>
      <div className="deliver-preview">
        <div className="monitor large deliver-monitor" style={{ background: tone.bg, color: tone.fg }}>
          {view ? <Preview project={project} clip={view} tone={tone} clock={playing === null ? 0 : clock} playing={playing !== null} /> : <div className="frame-empty"><strong>轨道是空的</strong></div>}
        </div>
      </div>
      <footer className="deliver-dock">
        <div className="transport">
          {/* <button className="ghost" type="button" onClick={() => setPlaying(playing === null ? Math.max(0, viewIndex) : null)}>
            {playing === null ? '预览整集' : '停止'}
          </button> */}
          {/* <AddClip project={project} episodeId={episode.id} /> */}
          剪辑轨道：
        </div>
        <div className="track" role="list">
          {clips.map((clip, index) => {
            const located = locateShot(project, clip.shotId)
            const span = clipSpan(clip, located?.shot)
            const label = located ? shotLabel(located.sceneNo, located.shotNo) : '镜头已删除'
            return (
              <button
                key={clip.id}
                type="button"
                role="listitem"
                className={clip.id === (view?.id ?? '') ? 'clip on' : 'clip'}
                onClick={() => { setSelected(clip.id); setPlaying(null) }}
              >
                <b>{label}</b>
                <small>{span.length.toFixed(1)}s</small>
                {playing === index && <i style={{ width: `${Math.min(100, (clock / span.length) * 100)}%` }} />}
              </button>
            )
          })}
        </div>
      </footer>
      {/* {active && <ClipEditor project={project} clip={active} onChange={(recipe) => up(recipe)} />} */}
    </div>
  )
}

function Preview({
  project,
  clip,
  tone,
  clock,
  playing,
}: {
  project: Project
  clip: Clip
  tone: { bg: string; fg: string; accent: string }
  clock: number
  playing: boolean
}) {
  const located = locateShot(project, clip.shotId)
  const shot = located?.shot
  const label = located ? shotLabel(located.sceneNo, located.shotNo) : '镜头已删除'
  return (
    <div className="frame-card">
      <span style={{ color: tone.accent }}>{label}{playing ? ` · ${clock.toFixed(1)}s` : ''}</span>
      <p>{shot?.description || '这个镜头没有画面'}</p>
      {shot && !shot.videoReady && <small>视频还没生成，轨道上先放着这一镜。</small>}
      {clip.sticker && <em className="sticker">{clip.sticker}</em>}
      {clip.subtitle && <strong className="subtitle">{clip.subtitle}</strong>}
    </div>
  )
}


