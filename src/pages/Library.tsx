import { useState } from 'react'
import { useApp } from '../store'
import { Brand, TopNav } from './Home'
import type { LibraryKind } from '../types'

const FILTERS: { id: 'all' | LibraryKind; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'character', label: '角色' },
  { id: 'scene', label: '场景' },
  { id: 'tool', label: '道具' },
  { id: 'voice', label: '音色' },
]

const KIND_LABEL: Record<LibraryKind, string> = {
  character: '角色',
  scene: '场景',
  tool: '道具',
  voice: '音色',
}

export function LibraryPage() {
  const { state, deleteLibrary } = useApp()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const items = state.library.filter((item) => filter === 'all' || item.kind === filter)

  return (
    <div className="home">
      <header className="topbar">
        <Brand />
        <TopNav current="library" />
      </header>
      <main className="home-main library-main">
        <p className="eyebrow">资产库</p>
        <h1>生成的角色、场景、道具和音色可以留在这里。</h1>
        <p className="lede">项目里导入资产时，会从这份库里选。预设条目可以一直留着，从项目保存进来的可以删除。</p>
        <div className="filters">
          {FILTERS.map((item) => (
            <button key={item.id} className={filter === item.id ? 'chip on' : 'chip'} type="button" onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="empty-line">这一类还是空的。在项目的资产准备里生成后，保存到资产库。</p>
        ) : (
          <div className="library-grid">
            {items.map((item) => (
              <article key={item.id} className="library-card">
                <header>
                  <span className="pill">{KIND_LABEL[item.kind]}</span>
                  <span className="pill quiet">{item.origin === 'preset' ? '预设' : '来自项目'}</span>
                </header>
                <strong>{item.name}</strong>
                <p>{item.summary}</p>
                {item.voiceName && <p className="meta">音色 {item.voiceName}</p>}
                {item.projectName && <p className="meta">{item.projectName}</p>}
                {item.origin === 'project' && (
                  <button className="text-btn" type="button" onClick={() => deleteLibrary(item.id)}>
                    删除
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
