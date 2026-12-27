import type {
  Asset,
  Clip,
  Episode,
  LibraryItem,
  Plot,
  Project,
  Scene,
  Shot,
  SourceKind,
  Step,
  Variant,
} from './types'

export function uid(): string {
  return crypto.randomUUID()
}

export const DIRECTIONS = [
  { id: '神话正剧', hint: '史诗感与救世使命' },
  { id: '儿童寓言', hint: '简单易懂，带一点教育性' },
  { id: '现代奇幻', hint: '神话落到当代生活' },
  { id: '成长冒险', hint: '角色行动与成长' },
  { id: '都市情感', hint: '关系、选择与日常压力' },
  { id: '悬疑推理', hint: '信息差和一场反转' },
  { id: '古装传奇', hint: '朝代里的人物命运' },
  { id: '科幻寓言', hint: '未来设定里讲现在的事' },
]

export const DURATIONS = [
  { id: '短视频版', hint: '每一集约 30–60 秒' },
  { id: '标准短片', hint: '每一集约 1–3 分钟' },
  { id: '长篇短片', hint: '每一集约 3–8 分钟' },
  { id: '系列剧集', hint: '多集，每一集约 8–15 分钟' },
]

export const STYLES = [
  { id: '写实纪实', hint: '自然光，现场感' },
  { id: '电影胶片', hint: '颗粒、浅景深' },
  { id: '冷白职场', hint: '玻璃、金属、平光' },
  { id: '国风水墨', hint: '留白，墨色，衣纹' },
  { id: '动画绘本', hint: '造型单纯，色彩明确' },
  { id: '暖色生活', hint: '窗光，家居，肤色暖' },
  { id: '赛博霓虹', hint: '夜色、霓虹、反射' },
  { id: '悬疑低照度', hint: '暗部多，光源少' },
]

export const STYLE_BLURB: Record<string, string> = {
  写实纪实: '写实纪实。自然光，肤色真实，空间按现场保留，不额外美化。',
  电影胶片: '电影胶片。浅景深，轻微颗粒，运动放慢半拍，色彩偏旧。',
  冷白职场: '冷白职场。玻璃和金属桌面，光线平，人物距离近，节奏收着。',
  国风水墨: '国风水墨。留白多，墨色和布料纹理清楚，动作幅度克制。',
  动画绘本: '动画绘本。造型单纯，色块明确，轮廓干净，表情可读。',
  暖色生活: '暖色生活。窗边的暖光，家居材质，人物靠得很近。',
  赛博霓虹: '赛博霓虹。夜间城市，霓虹反射在湿地面和脸上。',
  悬疑低照度: '悬疑低照度。暗部留着，光源少而硬，脸只被照到一半。',
}

export const TONE: Record<string, { bg: string; fg: string; accent: string }> = {
  写实纪实: { bg: '#2a2926', fg: '#f3f1ec', accent: '#c7b299' },
  电影胶片: { bg: '#3a2a22', fg: '#f6efe6', accent: '#e0b15a' },
  冷白职场: { bg: '#1c2430', fg: '#e7eef6', accent: '#9bb4c8' },
  国风水墨: { bg: '#1a1c1a', fg: '#e6e2d6', accent: '#8ea08a' },
  动画绘本: { bg: '#2c2438', fg: '#f7f1ff', accent: '#e7a0c4' },
  暖色生活: { bg: '#3a2c24', fg: '#fff4ea', accent: '#e7a36a' },
  赛博霓虹: { bg: '#141828', fg: '#eef3ff', accent: '#7fd0ff' },
  悬疑低照度: { bg: '#141414', fg: '#eceae6', accent: '#d4684a' },
}

export const SIZES = ['远景', '全景', '中景', '近景', '特写']
export const CAMERAS = ['固定', '缓推', '缓拉', '横移', '跟拍', '手持', '升降']
export const STICKERS = ['', '地点条', '时间条', '强调框', '箭头']

export const PRESET_VOICES = ['沉稳男声', '清亮女声', '少年音', '老年叙述', '冷静旁白']

const TOOL_WORDS = ['手机', '钥匙', '信', '刀', '车', '电脑', '合同', '照片', '相机', '包', '药', '录音笔', '笔记本', '杯子', '雨伞', '灯', '枪']

export function recommendDirection(text: string): string {
  const rules: [RegExp, string][] = [
    [/神话|女娲|神仙|仙侠|封神|神谕/, '神话正剧'],
    [/儿童|童话|寓言|小孩|小朋友/, '儿童寓言'],
    [/奇幻|魔法|异能|穿越/, '现代奇幻'],
    [/悬疑|推理|凶案|犯罪|凶手/, '悬疑推理'],
    [/古装|宫廷|王爷|皇帝|朝代/, '古装传奇'],
    [/科幻|未来|机器人|星际|人工智能/, '科幻寓言'],
    [/成长|逆袭|梦想|少年/, '成长冒险'],
  ]
  for (const [re, name] of rules) if (re.test(text)) return name
  return '都市情感'
}

export function recommendDuration(text: string): string {
  if (/系列|多集|季播|长篇剧/.test(text)) return '系列剧集'
  if (/短视频|30秒|一分钟|60秒|抖音|快手/.test(text)) return '短视频版'
  if (/长片|电影|八分钟|十分钟/.test(text)) return '长篇短片'
  return '标准短片'
}

export function recommendStyle(text: string, direction?: string): string {
  const blob = `${text} ${direction ?? ''}`
  if (/儿童|童话|寓言/.test(blob)) return '动画绘本'
  if (/神话|古装|国风|水墨/.test(blob)) return '国风水墨'
  if (/职场|办公室|公司/.test(blob)) return '冷白职场'
  if (/科幻|赛博|未来|霓虹/.test(blob)) return '赛博霓虹'
  if (/悬疑|犯罪|夜|凶/.test(blob)) return '悬疑低照度'
  if (/胶片|电影感/.test(blob)) return '电影胶片'
  if (/家|生活|温暖|日常/.test(blob)) return '暖色生活'
  return '写实纪实'
}

export function blurbOf(style: string): string {
  return STYLE_BLURB[style] ?? style
}

export function toneOf(style?: string) {
  if (style && TONE[style]) return TONE[style]
  return { bg: '#242226', fg: '#f3f1ec', accent: '#e0b15a' }
}

export function blankProject(source: SourceKind, name: string, inputText: string, videoName?: string): Project {
  const now = Date.now()
  return {
    id: uid(),
    name,
    source,
    inputText,
    videoName,
    createdAt: now,
    updatedAt: now,
    step: 1,
    furthestUnlocked: 1,
    directionConfirmed: false,
    plots: [],
    globalStyle: '',
    scriptReady: false,
    extracted: false,
    synopsis: '',
    characters: [],
    episodes: [],
    assets: [],
    shots: [],
    clips: [],
  }
}

export function makePlots(idea: string, direction: string, duration: string): Plot[] {
  const seed = clip(idea.trim() || '这段还没写完的想法', 42)
  return [
    {
      id: uid(),
      title: '顺势铺开',
      summary: `按「${direction}」把「${seed}」讲成一条单线。${duration}里完成起、遇阻、落点，人物在第一场就站稳。`,
    },
    {
      id: uid(),
      title: '中段反转',
      summary: `前半按预期推进「${seed}」，中场拆掉一个前提。结尾不解释全貌，只留下还站着的人。时长按${duration}收束。`,
    },
    {
      id: uid(),
      title: '人物压过情节',
      summary: `事件从简。用「${direction}」的语气写人物怎么做选择，「${seed}」是压力，不是奇观。`,
    },
  ]
}

function clip(text: string, n: number) {
  const t = text.replace(/\s+/g, ' ')
  return t.length > n ? `${t.slice(0, n)}…` : t
}

function sceneCountFor(duration: string) {
  if (duration === '短视频版') return 2
  if (duration === '长篇短片') return 4
  return 3
}

function shotSeconds(duration?: string) {
  if (duration === '短视频版') return 5
  if (duration === '长篇短片' || duration === '系列剧集') return 8
  return 6
}

const SKIP_NAMES = new Set(['旁白', '画外音', '画外', '场景', '场次', '时间', '地点', '人物', '镜头', '景别', '画面', '动作', '面部', '音效', '运镜', '字幕'])

export function extractNames(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(/^([\u4e00-\u9fa5A-Za-z·]{1,8})[：:]/gm)) {
    const name = match[1]
    if (SKIP_NAMES.has(name) || found.includes(name)) continue
    found.push(name)
  }
  return found.slice(0, 8)
}

function findTools(text: string): string[] {
  return TOOL_WORDS.filter((word) => text.includes(word)).slice(0, 4)
}

export function parseScript(text: string): { synopsis: string; characters: string[]; episodes: Episode[] } {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  const chunks = normalized
    .split(/(?=^第[0-9０-９一二三四五六七八九十百]+集)/m)
    .map((s) => s.trim())
    .filter(Boolean)
  let parts = chunks.length ? chunks : [normalized]
  let preface = ''
  if (parts.length > 1 && !/^第/.test(parts[0])) preface = parts.shift() ?? ''

  const episodes = parts.map((chunk, index) => {
    const titleMatch = chunk.match(/^第[^\n]+/)
    const title = titleMatch ? titleMatch[0].trim() : `第${index + 1}集`
    const rest = (titleMatch ? chunk.slice(titleMatch[0].length) : chunk).trim()
    return {
      id: uid(),
      title,
      scenes: splitScenes(rest),
    }
  })

  const characters = extractNames(normalized)
  const scenes = episodes.reduce((sum, ep) => sum + ep.scenes.length, 0)
  const synopsis =
    preface ||
    `拆成 ${episodes.length} 集、${scenes} 场。${characters.length ? `出场人物：${characters.join('、')}。` : '出场人物还要在正文里用「名字：」标出来。'}`
  return { synopsis, characters, episodes }
}

function splitScenes(rest: string): Scene[] {
  const marked = rest
    .split(/(?=^(?:场次|场景|第[0-9一二三四五六七八九十]+场))/m)
    .map((s) => s.trim())
    .filter(Boolean)
  let blocks = marked
  if (blocks.length <= 1 && !/^(?:场次|场景|第)/.test(blocks[0] ?? '')) {
    const paras = (blocks[0] ?? rest).split(/\n{2,}/).map((s) => s.trim()).filter(Boolean)
    blocks = paras.length > 1 ? paras.map((p, i) => `场次${i + 1}\n${p}`) : [rest || '场次1\n（空场）']
  }
  return blocks.map((block, index) => {
    const lines = block.split('\n')
    const head = lines[0]?.trim() || `场次${index + 1}`
    const isHead = /^(场次|场景|第)/.test(head)
    return {
      id: uid(),
      title: isHead ? head : `场次${index + 1}`,
      body: (isHead ? lines.slice(1).join('\n') : block).trim() || head,
    }
  })
}

export function fillFromScript(project: Project) {
  const parsed = parseScript(project.inputText)
  project.synopsis = parsed.synopsis
  project.characters = parsed.characters
  project.episodes = parsed.episodes
  project.globalStyle = blurbOf(project.visualStyle || '')
  project.scriptReady = true
  project.extracted = false
  project.assets = []
  project.shots = []
  project.clips = []
}

export function fillFromIdea(project: Project) {
  const plot = project.plots.find((item) => item.id === project.plotId)
  const names = extractNames(project.inputText)
  const characters = names.length ? names : defaultCast(project.direction)
  const sceneTotal = sceneCountFor(project.duration || '标准短片')
  const episodeTotal = project.duration === '系列剧集' ? 2 : 1
  const episodes: Episode[] = []
  for (let e = 0; e < episodeTotal; e++) {
    const scenes: Scene[] = []
    for (let s = 0; s < sceneTotal; s++) {
      scenes.push(ideaScene(s, sceneTotal, characters, project, plot?.summary ?? ''))
    }
    episodes.push({ id: uid(), title: `第${e + 1}集`, scenes })
  }
  project.characters = characters
  project.episodes = episodes
  project.synopsis = `${project.direction ?? ''} / ${project.duration ?? ''}。${plot?.summary ?? ''}`
  project.globalStyle = blurbOf(project.visualStyle || '')
  project.scriptReady = true
  project.extracted = false
  project.assets = []
  project.shots = []
  project.clips = []
}

function defaultCast(direction?: string): string[] {
  if (direction === '儿童寓言') return ['小朋友', '老人']
  if (direction === '神话正剧' || direction === '古装传奇') return ['主人公', '引路人']
  return ['人物甲', '人物乙']
}

function ideaScene(index: number, total: number, cast: string[], project: Project, plot: string): Scene {
  const a = cast[0] || '人物甲'
  const b = cast[1] || '人物乙'
  const seed = clip(project.inputText.trim() || '这件事', 28)
  const titles = ['开场', '推进', '转折', '落点']
  const title = titles[Math.min(index, titles.length - 1)]
  let body = ''
  if (index === 0) {
    body = `旁白：${plot || seed}\n${a}：我们就从这里开始。\n${b}：${seed}`
  } else if (index === total - 1) {
    body = `${a}：到这里必须做个选择。\n${b}：选择已经做了。\n旁白：这一集在这个选择上停住。`
  } else {
    body = `${a}：事情比刚才说的更具体。\n${b}：那就把「${seed}」往前推一步。\n旁白：关系在这一场里变了。`
  }
  return { id: uid(), title: `场次${index + 1}：${title}`, body }
}

export function fillFromVideo(project: Project) {
  const title = (project.videoName || '上传的视频').replace(/\.[^.]+$/, '')
  const style = recommendStyle(`${title} ${project.inputText}`)
  project.visualStyle = style
  project.globalStyle = `从视频提取的视觉风格。${blurbOf(style)}`
  project.duration = '标准短片'
  project.characters = ['人物甲', '人物乙']
  const blocks = [
    {
      title: '场次1：开场环境',
      size: '全景',
      camera: '缓推',
      picture: `${title}的开场空间，先交代人物在哪里、彼此距离多远。`,
      action: '人物甲从画面深处走入，停在空间中部。',
      face: '面部还看不清。',
    },
    {
      title: '场次2：动作',
      size: '中景',
      camera: '跟拍',
      picture: '同一空间里的一次交涉或动作，环境仍然在画里。',
      action: '人物甲把一样东西递给人物乙，动作不停。',
      face: '能看见表情，但不是这一场的重点。',
    },
    {
      title: '场次3：面部',
      size: '特写',
      camera: '固定',
      picture: '背景虚掉，只留脸和近处的手。',
      action: '说话很少，表情自己发生变化。',
      face: '眼睛、嘴角和一次眨眼。',
    },
  ]
  project.episodes = [
    {
      id: uid(),
      title: '第1集',
      scenes: blocks.map((block) => ({
        id: uid(),
        title: block.title,
        body: `景别：${block.size}\n运镜：${block.camera}\n画面：${block.picture}\n人物动作：${block.action}\n面部：${block.face}`,
      })),
    },
  ]
  project.synopsis = `由视频《${title}》拆出。一个视频默认一集，先按场景，再按景别。视觉风格已提取为「${style}」。`
  project.scriptReady = true
  project.extracted = false
  project.assets = []
  project.shots = []
  project.clips = []
  project.step = 1
}

export function extractFromScript(project: Project) {
  const text = [project.synopsis, ...project.episodes.flatMap((ep) => ep.scenes.map((scene) => `${scene.title}\n${scene.body}`))].join('\n')
  const characters = project.characters.map((name) => name.trim()).filter(Boolean)
  const assets: Asset[] = []
  for (const name of characters) {
    assets.push(characterAsset(name))
  }
  const seen = new Set<string>()
  for (const ep of project.episodes) {
    for (const scene of ep.scenes) {
      const name = scene.title.replace(/^场次\s*\d+\s*[：:]?\s*/, '') || scene.title
      if (seen.has(name)) continue
      seen.add(name)
      assets.push({
        id: uid(),
        kind: 'scene',
        name,
        summary: '',
        variants: [variant(`${name}·基础`, '', 'extract')],
      })
    }
  }
  for (const tool of findTools(text)) {
    assets.push({
      id: uid(),
      kind: 'tool',
      name: tool,
      summary: '',
      variants: [variant(`${tool}·基础`, '', 'extract')],
    })
  }
  project.assets = assets

  const shots: Shot[] = []
  const clips: Clip[] = []
  const seconds = shotSeconds(project.duration)
  for (const ep of project.episodes) {
    ep.scenes.forEach((scene) => {
      const made = makeShots(project, ep.id, scene, seconds)
      made.forEach((shot) => {
        shots.push(shot)
        clips.push({
          id: uid(),
          shotId: shot.id,
          episodeId: ep.id,
          trimIn: 0,
          trimOut: shot.duration,
          subtitle: shot.dialogue,
          sticker: '',
        })
      })
    })
  }
  project.shots = shots
  project.clips = clips
  project.extracted = true
}

function characterAsset(name: string): Asset {
  return {
    id: uid(),
    kind: 'character',
    name,
    summary: '',
    variants: [variant(`${name}·基础`, '', 'extract')],
  }
}

function variant(name: string, note: string, origin: Variant['origin'], fileName?: string, preview?: string): Variant {
  return { id: uid(), name, note, origin, fileName, preview }
}

function makeShots(project: Project, episodeId: string, scene: Scene, seconds: number): Shot[] {
  const videoSize = scene.body.match(/景别：([^\n]+)/)?.[1]?.trim()
  const videoCamera = scene.body.match(/运镜：([^\n]+)/)?.[1]?.trim()
  const picture = scene.body.match(/画面：([^\n]+)/)?.[1]?.trim()
  const actionLine = scene.body.match(/人物动作：([^\n]+)/)?.[1]?.trim()
  const face = scene.body.match(/面部：([^\n]+)/)?.[1]?.trim()
  const lines = dialogues(scene.body)
  if (videoSize) {
    return [
      shotFrom(project, episodeId, scene.id, 1, seconds + 1, {
        size: videoSize,
        camera: videoCamera || '固定',
        description: picture || scene.body,
        action: [actionLine, face].filter(Boolean).join(' '),
        dialogue: lines[0] || '',
      }),
    ]
  }
  return [
    shotFrom(project, episodeId, scene.id, 1, seconds, {
      size: '中景',
      camera: '缓推',
      description: clip(scene.body.replace(/\n/g, ' '), 72),
      action: '人物进入场次并站定，把关系交代清楚。',
      dialogue: lines[0] || '',
    }),
    shotFrom(project, episodeId, scene.id, 2, Math.max(4, seconds - 1), {
      size: '特写',
      camera: '固定',
      description: '面部与手上的动作。背景退出焦点。',
      action: '表情发生变化，动作收到近处。',
      dialogue: lines[1] || '',
    }),
  ]
}

function dialogues(body: string): string[] {
  return [...body.matchAll(/^([\u4e00-\u9fa5A-Za-z·]{1,8})[：:](.+)$/gm)]
    .filter((match) => !SKIP_NAMES.has(match[1]) || match[1] === '旁白')
    .map((match) => `${match[1]}：${match[2].trim()}`)
}

function shotFrom(
  project: Project,
  episodeId: string,
  sceneId: string,
  order: number,
  duration: number,
  fields: Pick<Shot, 'size' | 'camera' | 'description' | 'action' | 'dialogue'>,
): Shot {
  const shot: Shot = {
    id: uid(),
    episodeId,
    sceneId,
    order,
    duration,
    frameReady: false,
    videoReady: false,
    firstPrompt: '',
    motionPrompt: '',
    ...fields,
  }
  const prompts = composePrompts(shot, project.globalStyle, project.characters)
  shot.firstPrompt = prompts.first
  shot.motionPrompt = prompts.motion
  return shot
}

export function composePrompts(shot: Pick<Shot, 'size' | 'camera' | 'description' | 'action' | 'dialogue'>, globalStyle: string, names: string[]) {
  const who = names.length ? `出场：${names.join('、')}。` : ''
  return {
    first: [globalStyle, `${shot.size}。${shot.description}`, who].filter(Boolean).join('\n'),
    motion: [`运镜：${shot.camera}。`, shot.action, shot.dialogue ? `对白：${shot.dialogue}` : ''].filter(Boolean).join('\n'),
  }
}

export function unlockedStep(project: Project): Step {
  return (project.furthestUnlocked ?? project.step ?? 1) as Step
}

export function canOpenStep(project: Project, step: Step): boolean {
  return step <= unlockedStep(project)
}

export function goToStep(draft: Project, step: Step) {
  if (!canOpenStep(draft, step)) return
  draft.step = step
}

export function completeToStep(draft: Project, step: Step) {
  const max = unlockedStep(draft)
  draft.furthestUnlocked = Math.max(max, step) as Step
  draft.step = step
}

export function projectStatus(project: Project): string {
  if (!project.scriptReady) {
    if (project.source === 'idea' && !project.directionConfirmed) return '待确认需求'
    if (project.source === 'idea' && !project.plotId) return '待选走向'
    if (project.source === 'idea') return '待选风格'
    return '待设定参数'
  }
  if (!project.extracted) return '剧本可编辑'
  return '资产已提取'
}

export function sourceLabel(source: SourceKind) {
  if (source === 'idea') return '有想法'
  if (source === 'video') return '有视频'
  return '有剧本'
}

export function countText(project: Project) {
  const scenes = project.episodes.reduce((sum, ep) => sum + ep.scenes.length, 0)
  const words = project.episodes.reduce((sum, ep) => sum + ep.scenes.reduce((n, scene) => n + scene.body.length, 0), 0)
  return { scenes, words }
}

export function presetLibrary(): LibraryItem[] {
  const now = Date.now()
  const voices = PRESET_VOICES.map((name) => ({
    id: uid(),
    kind: 'voice' as const,
    name,
    summary: '预设音色',
    origin: 'preset' as const,
    savedAt: now,
  }))
  return [
    {
      id: uid(),
      kind: 'character',
      name: '年轻讲述者',
      summary: '五官清楚，穿着当代日常衣服。预设形象。',
      origin: 'preset',
      voiceName: '清亮女声',
      savedAt: now,
    },
    {
      id: uid(),
      kind: 'scene',
      name: '有窗的房间',
      summary: '白天，一张桌子，窗光从左侧进来。预设场景。',
      origin: 'preset',
      savedAt: now,
    },
    {
      id: uid(),
      kind: 'tool',
      name: '旧手机',
      summary: '黑色直板，屏幕有裂。预设道具。',
      origin: 'preset',
      savedAt: now,
    },
    ...voices,
  ]
}

export function newVariant(name: string, note: string, origin: Variant['origin']): Variant {
  return variant(name, note, origin)
}

export function clipSpan(clip: Clip, shot?: Shot) {
  const max = shot?.duration ?? clip.trimOut
  const end = Math.min(max, clip.trimOut)
  const start = Math.max(0, Math.min(clip.trimIn, end - 0.5))
  return { start, end, length: Math.max(0.5, end - start) }
}

export function orderedShots(project: Project, episodeId: string) {
  const ep = project.episodes.find((item) => item.id === episodeId)
  if (!ep) return []
  const list: { shot: Shot; scene: Scene; sceneNo: number; shotNo: number }[] = []
  ep.scenes.forEach((scene, sceneIndex) => {
    const shots = project.shots.filter((shot) => shot.sceneId === scene.id).sort((a, b) => a.order - b.order)
    shots.forEach((shot, shotIndex) => {
      list.push({ shot, scene, sceneNo: sceneIndex + 1, shotNo: shotIndex + 1 })
    })
  })
  return list
}

export function locateShot(project: Project, shotId: string) {
  for (const ep of project.episodes) {
    for (const row of orderedShots(project, ep.id)) {
      if (row.shot.id === shotId) return { ...row, episode: ep }
    }
  }
  return null
}

export function shotLabel(sceneNo: number, shotNo: number) {
  return `第${sceneNo}场 · 分镜${shotNo}`
}

export function buildExportHtml(project: Project, episodeId: string) {
  const ep = project.episodes.find((item) => item.id === episodeId)
  const rows = project.clips
    .filter((clip) => clip.episodeId === episodeId)
    .map((clip) => {
      const located = locateShot(project, clip.shotId)
      const span = clipSpan(clip, located?.shot)
      const label = located ? shotLabel(located.sceneNo, located.shotNo) : '镜头已删除'
      return { clip, located, span, label }
    })
  const body = rows
    .map((row, index) => {
      const desc = row.located?.shot.description ?? ''
      return `<section>
        <p class="k">${index + 1}. ${escapeHtml(row.label)} · ${row.span.length.toFixed(1)} 秒</p>
        <p>${escapeHtml(desc)}</p>
        ${row.clip.subtitle ? `<p class="sub">字幕：${escapeHtml(row.clip.subtitle)}</p>` : ''}
        ${row.clip.sticker ? `<p class="sub">贴纸：${escapeHtml(row.clip.sticker)}</p>` : ''}
        <p class="sub">剪切 ${row.span.start.toFixed(1)}s – ${row.span.end.toFixed(1)}s</p>
      </section>`
    })
    .join('')
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8" />
<title>${escapeHtml(project.name)} · ${escapeHtml(ep?.title ?? '成片')}</title>
<style>
  body { margin: 0; background: #111; color: #f3f1ec; font: 15px/1.7 "PingFang SC", sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 48px 20px 80px; }
  h1 { font-size: 28px; font-weight: 600; margin: 0 0 8px; }
  .meta { color: #9a968c; margin-bottom: 28px; }
  section { border-top: 1px solid rgba(255,255,255,.08); padding: 16px 0; }
  .k { color: #e0b15a; margin: 0 0 6px; }
  p { margin: 0 0 6px; }
  .sub { color: #9a968c; }
</style>
<main>
  <h1>${escapeHtml(ep?.title ?? '成片')}</h1>
  <p class="meta">${escapeHtml(project.name)} · ${escapeHtml(project.globalStyle || '未设全局风格')}</p>
  ${body || '<p>这一集还没有镜头。</p>'}
</main>
</html>`
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function downloadText(filename: string, content: string, type = 'text/html;charset=utf-8') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function safeName(text: string, fallback: string) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return fallback
  return clean.length > 18 ? `${clean.slice(0, 18)}…` : clean
}
