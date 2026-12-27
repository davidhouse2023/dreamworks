import { useState } from 'react'
import { blankProject, fillFromVideo, safeName } from '../model'
import { useApp } from '../store'
import type { Route, SourceKind } from '../types'

const TABS: { id: SourceKind; label: string; note: string }[] = [
  {
    id: 'script',
    label: '有剧本',
    note: '上传或粘贴剧本。发送后确认单集成片时长和视觉风格，再拆成集和场。',
  },
  {
    id: 'idea',
    label: '有想法',
    note: '先只确认两件事：故事方向，以及每一集的成片时长。确认后再选走向和视觉风格。',
  },
  {
    id: 'video',
    label: '有视频',
    note: '一个视频默认一集。先按场景，再按景别拆开，并提取景别、运镜和视觉风格。',
  },
]

export function HomePage() {
  const { createProject } = useApp()
  const [source, setSource] = useState<SourceKind>('script')
  const [text, setText] = useState('')
  const [videoName, setVideoName] = useState('')
  const tab = TABS.find((item) => item.id === source) ?? TABS[0]

  function onFile(file: File | undefined) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const value = String(reader.result ?? '')
      if (value.includes('\u0000')) {
        window.alert('这个文件不是纯文本，请把剧本粘贴到输入框。')
        return
      }
      setText(value)
    }
    reader.readAsText(file)
  }

  function send() {
    if (source === 'video') {
      if (!videoName) return
      const project = blankProject('video', safeName(videoName.replace(/\.[^.]+$/, ''), '未命名视频'), '', videoName)
      fillFromVideo(project)
      createProject(project)
      return
    }
    const value = text.trim()
    if (!value) return
    const fallback = source === 'idea' ? '未命名想法' : '未命名剧本'
    createProject(blankProject(source, safeName(value, fallback), value))
  }

  const ready = source === 'video' ? Boolean(videoName) : Boolean(text.trim())

  return (
    <div className="home">
      <header className="topbar">
        <Brand />
        <TopNav current="home" />
      </header>
      <main className="home-main">
        <p className="eyebrow">影视剧生成</p>
        <h1>从一个剧本、一个想法，或一条视频开始。</h1>
        <section className="composer">
          <div className="tabs" role="tablist">
            {TABS.map((item) => (
              <button
                key={item.id}
                className={item.id === source ? 'tab on' : 'tab'}
                type="button"
                role="tab"
                aria-selected={item.id === source}
                onClick={() => setSource(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="composer-body">
            <p className="hint">{tab.note}</p>
            {source === 'video' ? (
              <label className="dropzone">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(event) => setVideoName(event.target.files?.[0]?.name ?? '')}
                />
                <strong>{videoName || '上传视频'}</strong>
                <span>{videoName ? '可以换一条，或直接发送' : '发送后进入剧本页，不再做需求收集'}</span>
              </label>
            ) : (
              <>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={source === 'idea' ? '写下想法。题材、人物、结局都可以先不确定。' : '把剧本粘贴在这里。'}
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') send()
                  }}
                />
                {source === 'script' && (
                  <label className="upload-link">
                    上传剧本
                    <input
                      type="file"
                      accept=".txt,.md,.fountain,.text,text/plain"
                      onChange={(event) => onFile(event.target.files?.[0])}
                    />
                  </label>
                )}
              </>
            )}
            <div className="send-row">
              <span>{source === 'script' ? '支持上传文本，或直接粘贴。' : '发送后进入项目。'}</span>
              <button className="primary" type="button" disabled={!ready} onClick={send}>
                发送
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export function Brand() {
  return (
    <div className="brand">
      <span className="mark" aria-hidden="true" />
      <span>梦工厂</span>
    </div>
  )
}

const NAV: { id: 'home' | 'library' | 'projects'; label: string; route: Route }[] = [
  { id: 'home', label: '创作', route: { name: 'home' } },
  { id: 'library', label: '资产库', route: { name: 'library' } },
  { id: 'projects', label: '我的项目', route: { name: 'projects' } },
]

export function TopNav({ current }: { current: (typeof NAV)[number]['id'] }) {
  const { go } = useApp()
  return (
    <nav className="top-nav">
      {NAV.map((item) => (
        <button
          key={item.id}
          className={item.id === current ? 'nav-link on' : 'nav-link'}
          type="button"
          onClick={() => {
            if (item.id !== current) go(item.route)
          }}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
