import type { EngineInterface, Register } from 'claude-code'
import { makeColors } from './make-colors.js'
import { SNOW } from './scene'
import { FIRE } from './fire-scene'
import { FISH } from './fish-scene'
import { RAIN } from './rain-scene'
import { SPACE } from './space-scene'
import { frame } from './strip'

const SCENES = {
  snow: { label: 'Moonlit Snow', accent: '#8fb4ff', text: '#eef3ff', bubble: '#111522', edge: '#4a66a8' },
  fire: { label: 'Fireside', accent: '#ffab5e', text: '#fff1df', bubble: '#1d120c', edge: '#9a5a2e' },
  fish: { label: 'Aquarium', accent: '#ffa53d', text: '#f4f4f4', bubble: '#141414', edge: '#a8692a' },
  rain: { label: 'Rainy City (black and white)', accent: '#c8c8c8', text: '#f5f5f5', bubble: '#161616', edge: '#8a8a8a' },
  space: { label: 'Deep Space (black and white)', accent: '#dcdcdc', text: '#ffffff', bubble: '#141414', edge: '#777777' },
} as const

type Name = keyof typeof SCENES

const NAMES = Object.keys(SCENES) as Name[]
const known = (value: unknown): Name => NAMES.find(n => n === value) ?? 'snow'

async function apply($: EngineInterface, name: Name) {
  const look = SCENES[name]
  const { theme } = makeColors({
    label: look.label,
    roles: { accent: look.accent, danger: '#ff7b86', success: '#7fd0ae', warning: '#ffc266', pro: '#b9a3f5' },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#000000',
          'surface-1': '#08080a',
          'surface-2': '#0e0e12',
          'surface-3': '#141418',
          'text-primary': look.text,
          'text-secondary': '#cbc9cf',
          'text-muted': '#a09ea8',
        },
      },
    },
  })
  const card = { radius: 14, borderWidth: 1, paddingX: 14, paddingY: 10 }
  await $.theme.set({
    colors: theme,
    overrideColorScheme: 'dark',
    backdrop: { scene: name, glass: false },
    style: {
      UserMessage: { ...card, color: look.text, backgroundColor: look.bubble, borderColor: look.edge },
      AssistantMessage: { ...card, color: look.text, backgroundColor: '#000000', borderColor: '#2a2a33' },
      ToolUse: { color: '#cbc9cf', backgroundColor: '#000000', radius: 8, paddingX: 8 },
    },
  })
}

export const register: Register = (on) => {
  // what the terminal strip is showing, and how far along its animation is
  let shown: Name = 'snow'
  let tick = 0
  let isRunning = false

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await $.command.register({ name: 'scene', description: 'Switch the background: snow, fire, fish, rain or space' })
    shown = known(await $.store.get('scene'))
    await apply($, shown)
    return result
  })

  on('command.run', { command: 'scene' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    const current = known(await $.store.get('scene'))
    const next = NAMES[(NAMES.indexOf(current) + 1) % NAMES.length] ?? 'snow'
    const name = NAMES.find(n => asked !== '' && asked.startsWith(n)) ?? next
    await $.store.set('scene', name)
    shown = name
    await apply($, name)
    return { text: `${SCENES[name].label} is on.` }
  })

  // terminals can't draw a backdrop, so they get a strip above the message box
  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey) return next(e)
    if (!isRunning) {
      isRunning = true
      $.clock.every(150, () => {
        tick += 1
        $.ui.invalidate('ui.render')
      })
    }
    const { Box, Text } = $.ui.resolve(e)
    const rows = frame(shown, tick, e.props.bodyColumns, Math.min(6, e.props.maxRows))

    return (
      <Box flexDirection="column">
        {rows.map(runs => (
          <Text wrap="truncate">
            {runs.map(([text, color]) => (
              <Text color={color}>{text}</Text>
            ))}
          </Text>
        ))}
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Shader, Svg } = $.ui.resolve(e)

    if (e.props.scene === 'fish') {
      return (
        <Shader module="./fish.ts">
          <Svg source={FISH} alt="ASCII art of an aquarium" />
        </Shader>
      )
    }

    if (e.props.scene === 'rain') {
      return (
        <Shader module="./rain.ts">
          <Svg source={RAIN} alt="ASCII art of a city in the rain" />
        </Shader>
      )
    }

    if (e.props.scene === 'space') {
      return (
        <Shader module="./space.ts">
          <Svg source={SPACE} alt="ASCII art of a ringed planet and rocket" />
        </Shader>
      )
    }

    return e.props.scene === 'fire' ? (
      <Shader module="./fire.ts">
        <Svg source={FIRE} alt="ASCII art of a cozy room with a burning fireplace" />
      </Shader>
    ) : (
      <Shader module="./snow.ts">
        <Svg source={SNOW} alt="ASCII art of a snowy moonlit valley" />
      </Shader>
    )
  })
}
