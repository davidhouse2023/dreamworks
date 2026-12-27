import { AssetStep } from '../steps/AssetStep'
import { BoardStep } from '../steps/BoardStep'
import { DeliverStep } from '../steps/DeliverStep'
import { GenerateStep } from '../steps/GenerateStep'
import { ScriptStep } from '../steps/ScriptStep'
import { canOpenStep, goToStep, sourceLabel, unlockedStep } from '../model'
import { useApp } from '../store'
import type { Project, Step } from '../types'

const STEPS: { id: Step; label: string; note: string }[] = [
  { id: 1, label: '剧本策划', note: '' },
  { id: 2, label: '资产准备', note: '' },
  { id: 3, label: '分镜设计', note: '' },
  { id: 4, label: '逐镜生成', note: '' },
  { id: 5, label: '成片交付', note: '' },
]

export function Workspace({ projectId }: { projectId: string }) {
  const { state, go, updateProject } = useApp()
  const project = state.projects.find((item) => item.id === projectId)
  if (!project) {
    return (
      <div className="home">
        <main className="home-main">
          <h1>这个项目不在了。</h1>
          <button className="primary" type="button" onClick={() => go({ name: 'home' })}>返回首页</button>
        </main>
      </div>
    )
  }
  const maxStep = unlockedStep(project)
  const viewStep = (project.step > maxStep ? maxStep : project.step) as Step
  const step = STEPS.find((item) => item.id === viewStep) ?? STEPS[0]

  return (
    <div className="shell">
      <header className="topbar">
        <button className="text-btn" type="button" onClick={() => go({ name: 'home' })}>返回</button>
        <input
          className="title-input"
          value={project.name}
          aria-label="项目名称"
          onChange={(event) => updateProject(project.id, (draft) => {
            draft.name = event.target.value
          })}
        />
        <span className="pill">{sourceLabel(project.source)}</span>
      </header>
      <nav className="step-nav" aria-label="项目步骤">
        {STEPS.map((item) => {
          const open = canOpenStep(project, item.id)
          return (
            <button
              key={item.id}
              type="button"
              className={viewStep === item.id ? 'step-tab on' : 'step-tab'}
              disabled={!open}
              title={open ? undefined : '请先完成上一步'}
              onClick={() => updateProject(project.id, (draft) => goToStep(draft, item.id))}
            >
              <i>{item.id}</i>
              {item.label}
            </button>
          )
        })}
      </nav>
      <p className="step-note">{step.note}</p>
      <main className="stage">
        <StepBody project={project} viewStep={viewStep} />
      </main>
    </div>
  )
}

function StepBody({ project, viewStep }: { project: Project; viewStep: Step }) {
  const { updateProject } = useApp()
  const jump = (step: Step) => updateProject(project.id, (draft) => goToStep(draft, step))
  if (viewStep === 1) return <ScriptStep project={project} />
  if (!project.scriptReady) {
    return (
      <div className="locked">
        <h2>先完成剧本策划</h2>
        <p>剧本还没生成。想法要先确认方向、时长、走向和风格；剧本来源要先确认时长和风格。</p>
        <button className="primary" type="button" onClick={() => jump(1)}>回到剧本策划</button>
      </div>
    )
  }
  if (viewStep !== 2 && !project.extracted) {
    return (
      <div className="locked">
        <h2>先提取资产和分镜</h2>
        <p>确认剧本后，才会有角色、场景、道具和每一场的分镜。</p>
        <button className="primary" type="button" onClick={() => jump(1)}>去确认剧本</button>
      </div>
    )
  }
  if (viewStep === 2) return <AssetStep project={project} />
  if (viewStep === 3) return <BoardStep project={project} />
  if (viewStep === 4) return <GenerateStep project={project} />
  return <DeliverStep project={project} />
}
