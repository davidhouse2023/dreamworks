import { useEffect, useRef, useState } from 'react'
import { PRESET_VOICES, completeToStep, extractFromScript, newVariant, toneOf, uid } from '../model'
import { useApp } from '../store'
import { Drawer, Modal } from '../ui'
import type { Asset, AssetKind, LibraryItem, Project, Variant, VariantOrigin } from '../types'

const KIND_LABEL: Record<AssetKind, string> = {
  character: '角色',
  scene: '场景',
  tool: '道具',
}

const CREATE_HINTS: Record<AssetKind, { name: string; summary: string }> = {
  character: { name: '角色名称', summary: '外貌、服装、气质等' },
  scene: { name: '场景名称', summary: '时间、地点、光线、氛围等' },
  tool: { name: '道具名称', summary: '材质、颜色、用途等' },
}

function visibleAssetSummary(summary: string) {
  const text = summary.trim()
  if (!text) return null
  if (text === '手动添加' || text === '从场次提取' || text === '基础形象' || text === '新建变体' || text === '待补充') return null
  if (text.includes('从剧本') && text.includes('提取')) return null
  if (text.includes('剧本中出现')) return null
  if (text.includes('用具提取')) return null
  return text
}

function assetDescriptionForAi(asset: Asset) {
  const visible = visibleAssetSummary(asset.summary)
  if (visible) return visible
  const raw = asset.summary.trim()
  if (!raw || raw === '待补充' || raw === '手动添加') return ''
  return raw
}

function nextVariantName(asset: Asset) {
  const base = asset.name.trim() || '资产'
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${escaped}变体(\\d+)$`)
  let max = 0
  for (const variant of asset.variants) {
    const match = variant.name.match(pattern)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `${base}变体${max + 1}`
}

export function AssetStep({ project }: { project: Project }) {
  const { updateProject, state, addLibrary, toast } = useApp()
  const [picker, setPicker] = useState<{ kind: AssetKind; assetId: string; variantId: string } | null>(null)
  const [ai, setAi] = useState<{ assetId: string; variantId: string } | null>(null)
  const [voiceFor, setVoiceFor] = useState<string | null>(null)
  const [newAssetKind, setNewAssetKind] = useState<AssetKind | null>(null)
  const tone = toneOf(project.visualStyle)

  function up(recipe: (draft: Project) => void) {
    updateProject(project.id, recipe)
  }

  if (!project.extracted) {
    return (
      <div className="locked">
        <h2>从剧本提取资产</h2>
        <p>会抽出出场人物、场次里的场景、正文里提到的道具，并按场次生成分镜。</p>
        <button className="primary" type="button" onClick={() => up((draft) => extractFromScript(draft))}>
          提取资产和分镜
        </button>
      </div>
    )
  }

  function saveVariant(asset: Asset, variant: Variant) {
    const summary = `${variant.note || variant.name}${asset.voice ? `。音色：${asset.voice.name}` : ''}`
    const exists = state.library.some((item) => item.kind === asset.kind && item.name === variant.name && item.summary === summary)
    if (exists) {
      toast('资产库里已经有这一条')
      return
    }
    addLibrary({
      id: uid(),
      kind: asset.kind,
      name: variant.name,
      summary,
      origin: 'project',
      projectName: project.name,
      voiceName: asset.voice?.name,
      savedAt: Date.now(),
    })
    toast(`已保存到资产库：${variant.name}`)
  }

  function saveVoice(asset: Asset) {
    if (!asset.voice) return
    addLibrary({
      id: uid(),
      kind: 'voice',
      name: asset.voice.name,
      summary: `由${asset.name}保存的音色`,
      origin: 'project',
      projectName: project.name,
      savedAt: Date.now(),
    })
    toast(`音色已保存：${asset.voice.name}`)
  }

  return (
    <div className="asset-page">
      <section className="style-anchor">
        <span className="eyebrow">全局风格</span>
        <textarea
          className="style-anchor-input"
          value={project.globalStyle}
          onChange={(event) => up((draft) => {
            draft.globalStyle = event.target.value
          })}
        />
      </section>
      {(['character', 'scene', 'tool'] as AssetKind[]).map((kind) => (
        <section key={kind} className="asset-section">
          <header>
            <h2>{KIND_LABEL[kind]}</h2>
            <div>
              <button
                className="ghost"
                type="button"
                onClick={() => setNewAssetKind(kind)}
              >
                新增{KIND_LABEL[kind]}
              </button>
            </div>
          </header>
          {project.assets.filter((asset) => asset.kind === kind).length === 0 && (
            <p className="empty-line">还没有{KIND_LABEL[kind]}。可以新增。</p>
          )}
          {project.assets.filter((asset) => asset.kind === kind).map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              tone={tone}
              onChange={(recipe) => up((draft) => {
                const target = draft.assets.find((item) => item.id === asset.id)
                if (target) recipe(target)
              })}
              onDelete={() => up((draft) => {
                draft.assets = draft.assets.filter((item) => item.id !== asset.id)
              })}
              onImport={(variantId) => setPicker({ kind, assetId: asset.id, variantId })}
              onAi={(variantId) => setAi({ assetId: asset.id, variantId })}
              onSave={saveVariant}
              onVoice={() => setVoiceFor(asset.id)}
            />
          ))}
        </section>
      ))}
      <div className="footer-actions">
        <span className="hint">
          角色 {project.assets.filter((item) => item.kind === 'character').length} · 场景 {project.assets.filter((item) => item.kind === 'scene').length} · 道具 {project.assets.filter((item) => item.kind === 'tool').length}
        </span>
        <button className="primary" type="button" onClick={() => up((draft) => {
          completeToStep(draft, 3)
        })}>
          下一步：分镜设计
        </button>
      </div>
      {picker && (
        <LibraryPicker
          kind={picker.kind}
          items={state.library.filter((item) => item.kind === picker.kind)}
          onClose={() => setPicker(null)}
          onPick={(item) => {
            up((draft) => {
              const asset = draft.assets.find((row) => row.id === picker.assetId)
              if (!asset) return
              const variant = asset.variants.find((row) => row.id === picker.variantId)
              if (!variant) return
              const label = KIND_LABEL[asset.kind]
              variant.note = item.summary
              variant.origin = 'library'
              variant.preview = placeholderPreview(item.name, tone.bg, tone.fg, label[0])
              if (item.voiceName && asset.kind === 'character') asset.voice = { name: item.voiceName, origin: 'preset' }
            })
            toast(`已从资产库导入：${item.name}`)
            setPicker(null)
          }}
        />
      )}
      {ai && (() => {
        const asset = project.assets.find((item) => item.id === ai.assetId)
        const variant = asset?.variants.find((item) => item.id === ai.variantId)
        if (!asset || !variant) return null
        return (
          <AiDialog
            key={`${ai.assetId}-${ai.variantId}`}
            kind={asset.kind}
            initialName={variant.name}
            initialNote={assetDescriptionForAi(asset)}
            onClose={() => setAi(null)}
            onCreate={(name, note) => {
              up((draft) => {
                const row = draft.assets.find((item) => item.id === ai.assetId)
                if (!row) return
                const target = row.variants.find((item) => item.id === ai.variantId)
                if (!target) return
                const label = KIND_LABEL[row.kind]
                const nextName = name.trim() || target.name
                target.name = nextName
                target.note = note.trim() || '按当前全局风格生成'
                target.origin = 'ai'
                target.preview = placeholderPreview(nextName, tone.bg, tone.fg, label[0])
              })
              toast('已按全局风格生成一版，可以保存到资产库')
              setAi(null)
            }}
          />
        )
      })()}
      {newAssetKind && (
        <AssetCreateDrawer
          key={newAssetKind}
          kind={newAssetKind}
          library={state.library.filter((item) => item.kind === newAssetKind)}
          tone={tone}
          onClose={() => setNewAssetKind(null)}
          onCreate={({ name, summary, preview, fileName, origin, voiceName }) => {
            const kind = newAssetKind
            up((draft) => {
              const variant = newVariant(name, summary, origin)
              variant.preview = preview
              variant.fileName = fileName
              draft.assets.push({
                id: uid(),
                kind,
                name,
                summary,
                voice: kind === 'character' && voiceName ? { name: voiceName, origin: 'preset' } : undefined,
                variants: [variant],
              })
            })
            toast(`已添加${KIND_LABEL[kind]}：${name}`)
            setNewAssetKind(null)
          }}
        />
      )}
      {voiceFor && (
        <CharacterVoiceDialog
          voices={state.library.filter((item) => item.kind === 'voice')}
          canSaveLibrary={Boolean(project.assets.find((item) => item.id === voiceFor)?.voice)}
          onClose={() => setVoiceFor(null)}
          onPreset={(name, origin) => {
            up((draft) => {
              const asset = draft.assets.find((item) => item.id === voiceFor)
              if (asset) asset.voice = { name, origin }
            })
            toast(`已设置音色：${name}`)
            setVoiceFor(null)
          }}
          onImportFile={(file) => {
            up((draft) => {
              const asset = draft.assets.find((item) => item.id === voiceFor)
              if (asset) {
                asset.voice = {
                  name: file.name.replace(/\.[^.]+$/, ''),
                  origin: 'import',
                  fileName: file.name,
                }
              }
            })
            toast(`已导入音色：${file.name}`)
            setVoiceFor(null)
          }}
          onAi={(note) => {
            up((draft) => {
              const asset = draft.assets.find((item) => item.id === voiceFor)
              if (asset) asset.voice = { name: `生成·${note.slice(0, 12)}`, origin: 'ai' }
            })
            toast('已生成音色')
            setVoiceFor(null)
          }}
          onSaveLibrary={() => {
            const asset = project.assets.find((item) => item.id === voiceFor)
            if (asset) saveVoice(asset)
          }}
        />
      )}
    </div>
  )
}

function AssetCard({
  asset,
  tone,
  onChange,
  onDelete,
  onImport,
  onAi,
  onSave,
  onVoice,
}: {
  asset: Asset
  tone: { bg: string; fg: string; accent: string }
  onChange: (recipe: (asset: Asset) => void) => void
  onDelete: () => void
  onImport: (variantId: string) => void
  onAi: (variantId: string) => void
  onSave: (asset: Asset, variant: Variant) => void
  onVoice: () => void
}) {
  const kindLabel = KIND_LABEL[asset.kind]

  return (
    <article className="asset-card">
      <header>
        <div className="asset-title-row">
          {asset.kind === 'character' ? (
            <div className="asset-name-voice">
              <input
                className="name-input"
                value={asset.name}
                aria-label={`${kindLabel}名称`}
                size={Math.min(Math.max(asset.name.length, 2), 24)}
                onChange={(event) => onChange((draft) => {
                  draft.name = event.target.value
                })}
              />
              <button className="text-btn" type="button" onClick={onVoice}>
                音色
              </button>
              {asset.voice && <span className="voice-pill">{asset.voice.name}</span>}
            </div>
          ) : (
            <input
              className="name-input"
              value={asset.name}
              aria-label={`${kindLabel}名称`}
              onChange={(event) => onChange((draft) => {
                draft.name = event.target.value
              })}
            />
          )}
        </div>
      </header>
      <div className="asset-thumb-grid">
        {asset.variants.map((item) => (
          <AssetThumb
            key={item.id}
            variant={item}
            onLocalImport={(file) => {
              const reader = new FileReader()
              reader.onload = () => {
                const preview = String(reader.result ?? '')
                onChange((draft) => {
                  const target = draft.variants.find((row) => row.id === item.id)
                  if (!target) return
                  target.origin = 'local'
                  target.fileName = file.name
                  target.preview = preview.length < 180_000
                    ? preview
                    : placeholderPreview(asset.name, tone.bg, tone.fg, kindLabel[0])
                  target.note = file.name
                })
              }
              reader.readAsDataURL(file)
            }}
            onAi={() => onAi(item.id)}
            onLibraryImport={() => onImport(item.id)}
            onSave={() => onSave(asset, item)}
            onDelete={() => {
              if (asset.variants.length > 1) {
                onChange((draft) => {
                  draft.variants = draft.variants.filter((row) => row.id !== item.id)
                })
              } else {
                onDelete()
              }
            }}
          />
        ))}
        <button
          className="asset-variant-add"
          type="button"
          onClick={() => {
            onChange((draft) => {
              draft.variants.push(newVariant(nextVariantName(draft), '待补充', 'ai'))
            })
          }}
        >
          + 变体
        </button>
      </div>
    </article>
  )
}

function AssetThumb({
  variant,
  onLocalImport,
  onAi,
  onLibraryImport,
  onSave,
  onDelete,
}: {
  variant: Variant
  onLocalImport: (file: File) => void
  onAi: () => void
  onLibraryImport: () => void
  onSave: () => void
  onDelete: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', onPointer)
    return () => window.removeEventListener('mousedown', onPointer)
  }, [menuOpen])

  const hasPreview = Boolean(variant.preview)

  return (
    <div className={menuOpen ? 'asset-thumb menu-open' : 'asset-thumb'}>
      <div
        className={hasPreview ? 'asset-thumb-cover has-image' : 'asset-thumb-cover'}
        ref={menuRef}
      >
        {hasPreview ? (
          <img src={variant.preview} alt="" />
        ) : (
          <div className="asset-thumb-placeholder">
            <span>生成或导入资产图</span>
          </div>
        )}
        <button
          className="image-picker-more asset-thumb-more"
          type="button"
          aria-label="资产图操作"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          ⋯
        </button>
        {menuOpen && (
          <div className="asset-thumb-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                fileRef.current?.click()
              }}
            >
              本地导入
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onAi()
              }}
            >
              AI 生成
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onLibraryImport()
              }}
            >
              资产库导入
            </button>
            {hasPreview && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  onSave()
                }}
              >
                保存到资产库
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onDelete()
              }}
            >
              删除
            </button>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onLocalImport(file)
            event.target.value = ''
          }}
        />
      </div>
      <span className="asset-thumb-name" title={variant.name}>{variant.name}</span>
    </div>
  )
}

function LibraryPicker({
  kind,
  items,
  onClose,
  onPick,
}: {
  kind: AssetKind
  items: LibraryItem[]
  onClose: () => void
  onPick: (item: LibraryItem) => void
}) {
  return (
    <Modal title={`从资产库选择${KIND_LABEL[kind]}`} onClose={onClose}>
      {items.length === 0 ? (
        <p className="empty-line">库里还没有这一类。可以先在这里生成，再保存。</p>
      ) : (
        <div className="pick-list">
          {items.map((item) => (
            <button key={item.id} type="button" onClick={() => onPick(item)}>
              <strong>{item.name}</strong>
              <span>{item.summary}</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

function placeholderPreview(label: string, bg: string, fg: string, fallback = '图') {
  const text = (label.trim()[0] || fallback).replace(/[<>&]/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" fill="${fg}" font-size="160" text-anchor="middle" dominant-baseline="middle" font-family="PingFang SC, sans-serif">${text}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function AssetCreateDrawer({
  kind,
  library,
  tone,
  onClose,
  onCreate,
}: {
  kind: AssetKind
  library: LibraryItem[]
  tone: { bg: string; fg: string; accent: string }
  onClose: () => void
  onCreate: (payload: {
    name: string
    summary: string
    preview?: string
    fileName?: string
    origin: VariantOrigin
    voiceName?: string
  }) => void
}) {
  const label = KIND_LABEL[kind]
  const hints = CREATE_HINTS[kind]
  const fileRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [name, setName] = useState('')
  const [summary, setSummary] = useState('')
  const [preview, setPreview] = useState<string>()
  const [fileName, setFileName] = useState<string>()
  const [origin, setOrigin] = useState<VariantOrigin>('local')
  const [voiceName, setVoiceName] = useState<string>()
  const [menuOpen, setMenuOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [aiNote, setAiNote] = useState('')

  useEffect(() => {
    if (!menuOpen) return
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', onPointer)
    return () => window.removeEventListener('mousedown', onPointer)
  }, [menuOpen])

  function onImage(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    setOrigin('local')
    setVoiceName(undefined)
    const reader = new FileReader()
    reader.onload = () => {
      const value = String(reader.result ?? '')
      setPreview(value.length < 180_000 ? value : placeholderPreview(name || file.name, tone.bg, tone.fg, label[0]))
    }
    reader.readAsDataURL(file)
  }

  function generateImage() {
    const note = aiNote.trim() || summary.trim() || `按当前全局风格生成${label}形象`
    const nextName = name.trim() || `新${label}`
    setPreview(placeholderPreview(nextName, tone.bg, tone.fg, label[0]))
    setFileName(undefined)
    setOrigin('ai')
    setVoiceName(undefined)
    if (!name.trim()) setName(nextName)
    if (!summary.trim()) setSummary(note)
    setAiOpen(false)
    setAiNote('')
  }

  function pickLibrary(item: LibraryItem) {
    setName(item.name)
    setSummary(item.summary)
    setPreview(placeholderPreview(item.name, tone.bg, tone.fg, label[0]))
    setFileName(undefined)
    setOrigin('library')
    setVoiceName(item.voiceName)
    setLibraryOpen(false)
  }

  function closeDrawer() {
    if (aiOpen) {
      setAiOpen(false)
      return
    }
    if (libraryOpen) {
      setLibraryOpen(false)
      return
    }
    onClose()
  }

  return (
    <Drawer title={`新增${label}`} onClose={closeDrawer}>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault()
          const trimmedName = name.trim()
          const trimmedSummary = summary.trim()
          if (!trimmedName || !trimmedSummary || !preview) return
          onCreate({ name: trimmedName, summary: trimmedSummary, preview, fileName, origin, voiceName })
        }}
      >
        <div className="stack">
          图片
          <div className={preview ? 'image-picker has-image' : 'image-picker'} ref={menuRef}>
            {preview ? (
              <img src={preview} alt="" />
            ) : (
              <div className="image-picker-empty">
                <strong>选择{label}图片</strong>
                <span>点右上角，可本地导入、AI 生成，或从资产库选择</span>
              </div>
            )}
            <button
              className="image-picker-more"
              type="button"
              aria-label="选择图片来源"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="image-picker-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    fileRef.current?.click()
                  }}
                >
                  本地导入
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setAiNote(summary)
                    setAiOpen(true)
                  }}
                >
                  AI 生成
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setLibraryOpen(true)
                  }}
                >
                  从资产库选择
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                onImage(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        </div>
        <label className="stack">
          名称
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={hints.name} />
        </label>
        <label className="stack">
          描述
          <textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder={hints.summary} />
        </label>
        <div className="drawer-actions">
          <button className="ghost" type="button" onClick={onClose}>取消</button>
          <button className="primary" type="submit" disabled={!name.trim() || !summary.trim() || !preview}>
            添加
          </button>
        </div>
      </form>
      {aiOpen && (
        <Modal title={`AI 生成${label}图`} onClose={() => setAiOpen(false)}>
          <form
            className="stack-form"
            onSubmit={(event) => {
              event.preventDefault()
              generateImage()
            }}
          >
            <label className="stack">
              描述
              <textarea
                value={aiNote}
                onChange={(event) => setAiNote(event.target.value)}
                placeholder={hints.summary}
              />
            </label>
            <button className="primary" type="submit">生成</button>
          </form>
        </Modal>
      )}
      {libraryOpen && (
        <Modal title={`从资产库选择${label}`} onClose={() => setLibraryOpen(false)}>
          {library.length === 0 ? (
            <p className="empty-line">库里还没有{label}。可以先在这里生成，再保存。</p>
          ) : (
            <div className="pick-list">
              {library.map((item) => (
                <button key={item.id} type="button" onClick={() => pickLibrary(item)}>
                  <strong>{item.name}</strong>
                  <span>{item.summary}</span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </Drawer>
  )
}

function AiDialog({
  kind,
  initialName = '新造型',
  initialNote = '',
  onClose,
  onCreate,
}: {
  kind: AssetKind
  initialName?: string
  initialNote?: string
  onClose: () => void
  onCreate: (name: string, note: string) => void
}) {
  const hints = CREATE_HINTS[kind]
  const [name, setName] = useState(initialName)
  const [note, setNote] = useState(initialNote)
  return (
    <Modal title="AI 生成变体" onClose={onClose}>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault()
          onCreate(name.trim() || initialName || '新造型', note.trim() || '按当前全局风格生成')
        }}
      >
        <label className="stack">
          变体名称
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="stack">
          描述
          <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder={hints.summary} />
        </label>
        <button className="primary" type="submit">生成</button>
      </form>
    </Modal>
  )
}

function CharacterVoiceDialog({
  voices,
  canSaveLibrary,
  onClose,
  onPreset,
  onImportFile,
  onAi,
  onSaveLibrary,
}: {
  voices: LibraryItem[]
  canSaveLibrary: boolean
  onClose: () => void
  onPreset: (name: string, origin: 'preset' | 'ai') => void
  onImportFile: (file: File) => void
  onAi: (note: string) => void
  onSaveLibrary: () => void
}) {
  const [importLabel, setImportLabel] = useState('未选择任何文件')
  const [aiNote, setAiNote] = useState('')
  const names = [...new Set([...PRESET_VOICES, ...voices.map((item) => item.name)])]

  return (
    <Modal title="音色" onClose={onClose}>
      <div className="voice-dialog">
        <section className="voice-dialog-section">
          <h4>预设音色</h4>
          <div className="pick-list">
            {names.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => onPreset(name, PRESET_VOICES.includes(name) ? 'preset' : 'ai')}
              >
                <strong>{name}</strong>
                <span>{PRESET_VOICES.includes(name) ? '预设' : '资产库'}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="voice-dialog-section">
          <h4>导入音色</h4>
          <div className="import-audio-row">
            <span className="hint import-audio-name">{importLabel}</span>
            <label className="ghost file-btn">
              选择文件
              <input
                type="file"
                accept="audio/*"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  setImportLabel(file.name)
                  onImportFile(file)
                }}
              />
            </label>
          </div>
        </section>
        <section className="voice-dialog-section">
          <h4>AI 生成音色</h4>
          <form
            className="stack-form"
            onSubmit={(event) => {
              event.preventDefault()
              const note = aiNote.trim()
              if (!note) return
              onAi(note)
            }}
          >
            <textarea
              value={aiNote}
              onChange={(event) => setAiNote(event.target.value)}
              placeholder="低声、偏冷、语速慢"
            />
            <button className="ghost" type="submit">
              AI 生成音色
            </button>
          </form>
        </section>
        {canSaveLibrary && (
          <button className="text-btn" type="button" onClick={onSaveLibrary}>
            保存音色到资产库
          </button>
        )}
      </div>
    </Modal>
  )
}
