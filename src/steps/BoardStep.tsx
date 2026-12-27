import { useEffect, useState } from 'react'
import { CAMERAS, SIZES, completeToStep, uid } from '../model'
import { useApp } from '../store'
import type { Project, Shot } from '../types'

export function BoardStep({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const [episodeId, setEpisodeId] = useState(project.episodes[0]?.id ?? '')
  const [sceneId, setSceneId] = useState(project.episodes[0]?.scenes[0]?.id ?? '')
  const [openId, setOpenId] = useState<string | null>(null)
  const episode = project.episodes.find((item) => item.id === episodeId) ?? project.episodes[0]
  const sceneIndex = episode?.scenes.findIndex((item) => item.id === sceneId) ?? -1
  const scene = sceneIndex >= 0 ? episode!.scenes[sceneIndex] : episode?.scenes[0]

  useEffect(() => {
    if (!episode) return
    if (!episode.scenes.some((item) => item.id === sceneId)) {
      setSceneId(episode.scenes[0]?.id ?? '')
      setOpenId(null)
    }
  }, [episode, sceneId])

  function up(recipe: (draft: Project) => void) {
    updateProject(project.id, recipe)
  }

  if (!episode) return <p className="empty-line">剧本里还没有集。</p>

  const activeSceneIndex = scene ? episode.scenes.findIndex((item) => item.id === scene.id) : -1
  const shots = scene
    ? project.shots.filter((shot) => shot.sceneId === scene.id).sort((a, b) => a.order - b.order)
    : []

  return (
    <div className="board-page">
      <header className="board-head">
        <div className="board-toolbar">
          <label className="stack board-episode">

            <select
              value={episodeId}
              onChange={(event) => {
                const next = project.episodes.find((item) => item.id === event.target.value)
                setEpisodeId(event.target.value)
                setSceneId(next?.scenes[0]?.id ?? '')
                setOpenId(null)
              }}
            >
              {project.episodes.map((item) => (
                <option key={item.id} value={item.id}>{item.title}</option>
              ))}
            </select>
          </label>

        </div>
        {episode.scenes.length > 0 && (
          <div className="track scene-track" role="tablist" aria-label="场次">
            {episode.scenes.map((item, index) => {
              const shotCount = project.shots.filter((shot) => shot.sceneId === item.id).length
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={item.id === scene?.id}
                  className={item.id === scene?.id ? 'clip on' : 'clip'}
                  onClick={() => {
                    setSceneId(item.id)
                    setOpenId(null)
                  }}
                >
                  <b>第{index + 1}场</b>
                  <small>
                    {item.title}
                    {shotCount > 0 ? ` · ${shotCount} 镜` : ''}
                  </small>
                </button>
              )
            })}
          </div>
        )}
      </header>
      {!scene && <p className="empty-line">这一集还没有场次。</p>}
      {scene && (
          <section key={scene.id} className="scene-block">
            <header>
              <h2>第{activeSceneIndex + 1}场 · {scene.title}</h2>
              <button
                className="ghost"
                type="button"
                onClick={() => {
                  const id = uid()
                  up((draft) => {
                    const order = Math.max(0, ...draft.shots.filter((shot) => shot.sceneId === scene.id).map((shot) => shot.order)) + 1
                    const shot = emptyShot(id, episode.id, scene.id, order)
                    draft.shots.push(shot)
                    draft.clips.push({
                      id: uid(),
                      shotId: id,
                      episodeId: episode.id,
                      trimIn: 0,
                      trimOut: shot.duration,
                      subtitle: '',
                      sticker: '',
                    })
                  })
                  setOpenId(id)
                }}
              >
                添加分镜
              </button>
            </header>
            {shots.length === 0 && <p className="empty-line">这一场还没有分镜。</p>}
            {shots.map((shot, shotIndex) => (
              <article key={shot.id} className={openId === shot.id ? 'shot-row open' : 'shot-row'}>
                <button className="shot-summary" type="button" onClick={() => setOpenId(openId === shot.id ? null : shot.id)}>
                  <b>分镜{shotIndex + 1}</b>
                  <span>{shot.duration}s</span>
                  <span>{shot.size}</span>
                  <span>{shot.camera}</span>
                  <em>{shot.description || '还没有画面描写'}</em>
                </button>
                <div className="shot-ops">
                  <button className="icon-btn" type="button" onClick={() => move(up, shot, -1)}>上移</button>
                  <button className="icon-btn" type="button" onClick={() => move(up, shot, 1)}>下移</button>
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => up((draft) => {
                      draft.shots = draft.shots.filter((item) => item.id !== shot.id)
                      draft.clips = draft.clips.filter((item) => item.shotId !== shot.id)
                    })}
                  >
                    删除
                  </button>
                </div>
                {openId === shot.id && (
                  <div className="shot-form">
                    <label>时长（秒）
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={shot.duration}
                        onChange={(event) => patch(up, shot.id, { duration: Number(event.target.value) || 1 })}
                      />
                    </label>
                    <label>景别
                      <select value={shot.size} onChange={(event) => patch(up, shot.id, { size: event.target.value })}>
                        {SIZES.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label>运镜
                      <select value={shot.camera} onChange={(event) => patch(up, shot.id, { camera: event.target.value })}>
                        {CAMERAS.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label className="wide">画面描写
                      <textarea value={shot.description} onChange={(event) => patch(up, shot.id, { description: event.target.value })} />
                    </label>
                    <label className="wide">人物动作
                      <textarea value={shot.action} onChange={(event) => patch(up, shot.id, { action: event.target.value })} />
                    </label>
                    <label className="wide">对白
                      <textarea value={shot.dialogue} onChange={(event) => patch(up, shot.id, { dialogue: event.target.value })} />
                    </label>
                  </div>
                )}
              </article>
            ))}
          </section>
      )}
      <div className="footer-actions">
        <span />
        <button className="primary" type="button" onClick={() => up((draft) => {
          completeToStep(draft, 4)
        })}>
          下一步：逐镜生成
        </button>
      </div>
    </div>
  )
}

function emptyShot(id: string, episodeId: string, sceneId: string, order: number): Shot {
  return {
    id,
    episodeId,
    sceneId,
    order,
    duration: 5,
    description: '',
    action: '',
    size: '中景',
    camera: '固定',
    dialogue: '',
    firstPrompt: '',
    motionPrompt: '',
    frameReady: false,
    videoReady: false,
  }
}

function patch(up: (recipe: (draft: Project) => void) => void, id: string, fields: Partial<Shot>) {
  up((draft) => {
    const shot = draft.shots.find((item) => item.id === id)
    if (!shot) return
    Object.assign(shot, fields)
    if (fields.duration) {
      for (const clip of draft.clips) {
        if (clip.shotId === id && clip.trimOut > shot.duration) clip.trimOut = shot.duration
      }
    }
  })
}

function move(up: (recipe: (draft: Project) => void) => void, shot: Shot, dir: number) {
  up((draft) => {
    const siblings = draft.shots.filter((item) => item.sceneId === shot.sceneId).sort((a, b) => a.order - b.order)
    const index = siblings.findIndex((item) => item.id === shot.id)
    const next = index + dir
    if (next < 0 || next >= siblings.length) return
    const other = siblings[next]
    const order = shot.order
    const current = draft.shots.find((item) => item.id === shot.id)
    const target = draft.shots.find((item) => item.id === other.id)
    if (!current || !target) return
    current.order = target.order
    target.order = order
  })
}
