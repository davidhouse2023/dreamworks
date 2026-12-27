import { useMemo } from 'react'
import { projectStatus, sourceLabel } from '../model'
import { useApp } from '../store'
import { Brand, TopNav } from './Home'

export function ProjectsPage() {
  const { state, deleteProject, go } = useApp()
  const projects = useMemo(
    () => [...state.projects].sort((a, b) => b.updatedAt - a.updatedAt),
    [state.projects],
  )

  return (
    <div className="home">
      <header className="topbar">
        <Brand />
        <TopNav current="projects" />
      </header>
      <main className="home-main">
        <p className="eyebrow">我的项目</p>
        <h1>从这里回到已经开始的工作台。</h1>
        <section className="recent">
          {projects.length === 0 ? (
            <p className="empty-line">还没有项目。在创作页发送剧本、想法或视频后，会留在这里。</p>
          ) : (
            <div className="project-grid">
              {projects.map((project) => (
                <article key={project.id} className="project-card">
                  <button className="project-open" type="button" onClick={() => go({ name: 'project', id: project.id })}>
                    <span className="pill">{sourceLabel(project.source)}</span>
                    <strong>{project.name}</strong>
                    <em>{projectStatus(project)}</em>
                  </button>
                  <button className="text-btn" type="button" onClick={() => deleteProject(project.id)}>
                    删除
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
