import { useState } from 'react'
import {
  DIRECTIONS,
  DURATIONS,
  STYLES,
  blurbOf,
  completeToStep,
  extractFromScript,
  fillFromIdea,
  fillFromScript,
  makePlots,
  recommendDirection,
  recommendDuration,
  recommendStyle,
} from '../model'
import { useApp } from '../store'
import type { Project } from '../types'

export function ScriptStep({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const up = (recipe: (draft: Project) => void) => updateProject(project.id, recipe)

  if (!project.scriptReady && project.source === 'idea') {
    if (!project.directionConfirmed) return <Requirements project={project} />
    if (!project.plotId) return <Plots project={project} />
    if (!project.visualStyle) {
      return (
        <StylePick
          project={project}
          intro="选择视觉风格"
          action="生成剧本"
          onPick={(style) =>
            up((draft) => {
              draft.visualStyle = style
              draft.globalStyle = blurbOf(style)
              fillFromIdea(draft)
            })
          }
        />
      )
    }
    return <Plots project={project} />
  }

  if (!project.scriptReady && project.source === 'script') {
    return <ScriptParams project={project} />
  }

  return <Editor project={project} />
}

function Requirements({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const recDir = recommendDirection(project.inputText)
  const recDur = recommendDuration(project.inputText)
  const recStyle = recommendStyle(project.inputText, project.direction)
  const [direction, setDirection] = useState(project.direction ?? recDir)
  const [duration, setDuration] = useState(project.duration ?? recDur)
  const [style, setStyle] = useState(project.visualStyle ?? recStyle)

  return (
    <div className="stage-narrow">
      <h2>完善创作方案</h2>
      <p className="hint">你的需求：</p>
      <blockquote>{project.inputText}</blockquote>
      <OptionBlock
        index="1"
        title="选择故事方向"
        options={DIRECTIONS}
        recommended={recDir}
        value={direction}
        onChange={setDirection}
      />
      <OptionBlock
        index="2"
        title="确定单集成片时长"
        options={DURATIONS}
        recommended={recDur}
        value={duration}
        onChange={setDuration}
      />
      <OptionBlock
        index="3"
        title="选择视觉风格"
        options={STYLES}
        recommended={recommendStyle(project.inputText, direction)}
        value={style}
        onChange={setStyle}
      />
      <div className="footer-actions">
        <button
          className="primary"
          type="button"
          disabled={!direction || !duration || !style}
          onClick={() =>
            updateProject(project.id, (draft) => {
              draft.direction = direction
              draft.duration = duration
              draft.visualStyle = style
              draft.globalStyle = blurbOf(style)
              draft.directionConfirmed = true
              draft.plots = makePlots(draft.inputText, direction, duration)
            })
          }
        >
          确认需求
        </button>
      </div>
    </div>
  )
}

function Plots({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const [picked, setPicked] = useState(project.plotId ?? project.plots[0]?.id ?? '')
  return (
    <div className="stage-narrow">
      <h2>选择剧情走向</h2>
      <p className="hint">故事方向、单集时长和视觉风格已经定了。这里给出三个具体走向，选一个直接生成剧本。</p>
      <div className="plot-grid">
        {project.plots.map((plot) => (
          <button key={plot.id} type="button" className={picked === plot.id ? 'plot on' : 'plot'} onClick={() => setPicked(plot.id)}>
            <strong>{plot.title}</strong>
            <span>{plot.summary}</span>
          </button>
        ))}
      </div>
      <div className="footer-actions">
        <button
          className="ghost"
          type="button"
          onClick={() =>
            updateProject(project.id, (draft) => {
              draft.directionConfirmed = false
              draft.plotId = undefined
            })
          }
        >
          返回修改需求
        </button>
        <button
          className="primary"
          type="button"
          disabled={!picked}
          onClick={() =>
            updateProject(project.id, (draft) => {
              draft.plotId = picked
              fillFromIdea(draft)
            })
          }
        >
          生成剧本
        </button>
      </div>
    </div>
  )
}

function ScriptParams({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const recDur = recommendDuration(project.inputText)
  const recStyle = recommendStyle(project.inputText)
  const [duration, setDuration] = useState(recDur)
  const [style, setStyle] = useState(recStyle)
  return (
    <div className="stage-narrow">
      <h2>设定剧本参数</h2>
      <p className="hint">出剧本前确认单集成片时长，以及视觉风格。带「推荐」的是模型给出的选项。</p>
      <blockquote>{project.inputText.slice(0, 180)}</blockquote>
      <OptionBlock index="1" title="确定单集成片时长" options={DURATIONS} recommended={recDur} value={duration} onChange={setDuration} />
      <OptionBlock index="2" title="选择视觉风格" options={STYLES} recommended={recStyle} value={style} onChange={setStyle} />
      <div className="footer-actions">
        <button
          className="primary"
          type="button"
          onClick={() =>
            updateProject(project.id, (draft) => {
              draft.duration = duration
              draft.visualStyle = style
              draft.globalStyle = blurbOf(style)
              fillFromScript(draft)
            })
          }
        >
          生成剧本
        </button>
      </div>
    </div>
  )
}

function StylePick({
  project,
  intro,
  action,
  onPick,
}: {
  project: Project
  intro: string
  action: string
  onPick: (style: string) => void
}) {
  const rec = recommendStyle(project.inputText, project.direction)
  const [style, setStyle] = useState(rec)
  return (
    <div className="stage-narrow">
      <h2>{intro}</h2>
      <p className="hint">模型推荐了一项。预设不用一次看完，也可以自定义。</p>
      <OptionBlock index="1" title="视觉风格" options={STYLES} recommended={rec} value={style} onChange={setStyle} />
      <div className="footer-actions">
        <button className="primary" type="button" onClick={() => onPick(style)}>
          {action}
        </button>
      </div>
    </div>
  )
}

function OptionBlock({
  index,
  title,
  options,
  recommended,
  value,
  onChange,
}: {
  index: string
  title: string
  options: { id: string; hint: string }[]
  recommended: string
  value: string
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')
  const ordered = [...options].sort((a, b) => (a.id === recommended ? -1 : b.id === recommended ? 1 : 0))
  const visible = open || ordered.length <= 4 ? ordered : ordered.slice(0, 4)
  const customOn = value !== '' && !options.some((item) => item.id === value)

  return (
    <section className="option-block">
      <header>
        <h3>
          {index}. {title}
        </h3>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const next = custom.trim()
            if (!next) return
            onChange(next)
            setCustom('')
          }}
        >
          <input value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="自定义" aria-label={`${title}自定义`} />
          <button className="text-btn" type="submit">
            使用
          </button>
        </form>
      </header>
      <div className="choice-grid">
        {customOn && (
          <button type="button" className="choice on" onClick={() => onChange(value)}>
            <strong>{value}</strong>
            <span>自定义</span>
          </button>
        )}
        {visible.map((option) => (
          <button key={option.id} type="button" className={value === option.id ? 'choice on' : 'choice'} onClick={() => onChange(option.id)}>
            <strong>
              {option.id}
              {option.id === recommended && <em>推荐</em>}
            </strong>
            <span>{option.hint}</span>
          </button>
        ))}
      </div>
      {ordered.length > 4 && (
        <button className="text-btn" type="button" onClick={() => setOpen((v) => !v)}>
          {open ? '收起' : '展开更多'}
        </button>
      )}
    </section>
  )
}

function locateScene(project: Project, sceneId: string) {
  for (const episode of project.episodes) {
    const scene = episode.scenes.find((item) => item.id === sceneId)
    if (scene) return { episode, scene }
  }
  return null
}

function Editor({ project }: { project: Project }) {
  const { updateProject } = useApp()
  const [focusSceneId, setFocusSceneId] = useState<string | undefined>()
  const located = focusSceneId ? locateScene(project, focusSceneId) : null

  function up(recipe: (draft: Project) => void) {
    updateProject(project.id, recipe)
  }

  return (
    <div className="script-layout">
      {project.source === 'video' && (
        <p className="banner">已按场景和景别拆成剧本，并提取视觉风格：{project.visualStyle}。这一步可以直接改正文。</p>
      )}
      <div className="script-columns">
        <aside className="catalog">
          <header>
            <strong>剧本目录</strong>
            <button
              className="text-btn"
              type="button"
              onClick={() =>
                up((draft) => {
                  draft.episodes.push({ id: crypto.randomUUID(), title: `第${draft.episodes.length + 1}集`, scenes: [] })
                })
              }
            >
              新建剧集
            </button>
          </header>
          <div className="cat-row">
            <button type="button" className={!focusSceneId ? 'cat on' : 'cat'} onClick={() => setFocusSceneId(undefined)}>
              故事总览
            </button>
          </div>
          {project.episodes.map((ep) => (
            <div key={ep.id} className="cat-group">
              <div className="cat-row cat-row-episode">
                <span className="cat-label">{ep.title}</span>
                <button
                  className="text-btn cat-action"
                  type="button"
                  onClick={() =>
                    up((draft) => {
                      const target = draft.episodes.find((row) => row.id === ep.id)
                      if (!target) return
                      target.scenes.push({ id: crypto.randomUUID(), title: `场次${target.scenes.length + 1}`, body: '' })
                    })
                  }
                >
                  新建场次
                </button>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={`删除${ep.title}`}
                  disabled={project.episodes.length <= 1}
                  title={project.episodes.length <= 1 ? '至少保留一集' : undefined}
                  onClick={() => {
                    if (project.episodes.length <= 1) return
                    const clearFocus = ep.scenes.some((scene) => scene.id === focusSceneId)
                    up((draft) => {
                      const shotIds = new Set(draft.shots.filter((shot) => shot.episodeId === ep.id).map((shot) => shot.id))
                      draft.episodes = draft.episodes.filter((item) => item.id !== ep.id)
                      draft.shots = draft.shots.filter((shot) => shot.episodeId !== ep.id)
                      draft.clips = draft.clips.filter((clip) => !shotIds.has(clip.shotId))
                    })
                    if (clearFocus) setFocusSceneId(undefined)
                  }}
                >
                  删除
                </button>
              </div>
              {ep.scenes.map((item) => (
                <div key={item.id} className="cat-row sub">
                  <button
                    type="button"
                    className={focusSceneId === item.id ? 'cat on' : 'cat'}
                    onClick={() => setFocusSceneId(item.id)}
                  >
                    {item.title}
                  </button>
                  <button
                    className="icon-btn"
                    type="button"
                    aria-label={`删除${item.title}`}
                    onClick={() =>
                      up((draft) => {
                        const target = draft.episodes.find((row) => row.id === ep.id)
                        if (!target) return
                        target.scenes = target.scenes.filter((row) => row.id !== item.id)
                        const shotIds = new Set(draft.shots.filter((shot) => shot.sceneId === item.id).map((shot) => shot.id))
                        draft.shots = draft.shots.filter((shot) => shot.sceneId !== item.id)
                        draft.clips = draft.clips.filter((clip) => !shotIds.has(clip.shotId))
                        if (focusSceneId === item.id) setFocusSceneId(undefined)
                      })
                    }
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>
          ))}
        </aside>
        <section className="script-detail">
          <div className="script-detail-main">
            {!focusSceneId && <Overview project={project} />}
            {located && (
              <div className="stack-form">
                <textarea
                  className="script-body"
                  value={sceneEditorText(located.scene)}
                  onChange={(event) =>
                    up((draft) => {
                      const target = draft.episodes
                        .find((item) => item.id === located.episode.id)
                        ?.scenes.find((item) => item.id === located.scene.id)
                      if (!target) return
                      const next = parseSceneEditorText(event.target.value, target.title)
                      target.title = next.title
                      target.body = next.body
                    })
                  }
                />
              </div>
            )}
          </div>
        </section>
      </div>
      <footer className="script-foot">
        <div>
          <button className="ghost" type="button" onClick={() => up((draft) => {
            draft.draftSavedAt = Date.now()
          })}>
            保存草稿
          </button>
          {project.extracted ? (
            <>
              <button className="ghost" type="button" onClick={() => {
                if (window.confirm('按当前剧本重新提取资产和分镜？这一步会替换已经提取的内容。')) {
                  up((draft) => {
                    extractFromScript(draft)
                    completeToStep(draft, 2)
                  })
                }
              }}>
                重新提取
              </button>
              <button className="primary" type="button" onClick={() => up((draft) => {
                completeToStep(draft, 2)
              })}>
                进入资产准备
              </button>
            </>
          ) : (
            <button className="primary" type="button" onClick={() => up((draft) => {
              extractFromScript(draft)
              completeToStep(draft, 2)
            })}>
              确认剧本，进入资产准备
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}

function sceneEditorText(scene: { title: string; body: string }) {
  const body = scene.body.trim()
  return body ? `${scene.title}\n\n${body}` : scene.title
}

function parseSceneEditorText(value: string, fallbackTitle: string) {
  const idx = value.indexOf('\n\n')
  if (idx === -1) {
    return { title: value.trim() || fallbackTitle, body: '' }
  }
  return {
    title: value.slice(0, idx).trim() || fallbackTitle,
    body: value.slice(idx + 2).trim(),
  }
}

function Overview({ project }: { project: Project }) {
  const plot = project.plots.find((item) => item.id === project.plotId)
  return (
    <div className="overview">
      <dl className="overview-facts">
        <div>
          <dt>单集时长</dt>
          <dd>{project.duration || '未定'}</dd>
        </div>
        <div>
          <dt>视觉风格</dt>
          <dd>{project.visualStyle || '未定'}</dd>
        </div>
        <div>
          <dt>故事方向</dt>
          <dd>{project.direction || '未定'}</dd>
        </div>
      </dl>
      {plot && (
        <section className="overview-block">
          <h3>选定走向</h3>
          <p>
            {plot.title}。{plot.summary}
          </p>
        </section>
      )}
      <section className="overview-block">
        <h3>故事设定 / 梗概</h3>
        <p>{project.synopsis || '未定'}</p>
      </section>
      <section className="overview-block">
        <h3>出场人物</h3>
        <p>{project.characters.length ? project.characters.join('、') : '未定'}</p>
      </section>
    </div>
  )
}
