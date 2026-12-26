import { expect, test } from 'claude-code/testing'
import { frame } from './strip'

for (const scene of ['snow', 'fire', 'fish', 'rain', 'space']) {
  test(`the ${scene} strip fits the terminal and moves`, () => {
    const draw = (tick: number) => frame(scene, tick, 72, 6).map(runs => runs.map(([text]) => text).join(''))
    expect(draw(0).every(row => row.length === 72)).toBe(true)
    expect(draw(0).join('\n') === draw(20).join('\n')).toBe(false)
  })
}

test('the terminal gets a strip above the message box', async ($) => {
  const ui = await $.ui.mount({
    plugin: 'ascii-themes',
    component: 'AbovePrompt',
    requestId: 'band',
    surface: 'terminal',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 72, scroll: { offset: 0, bodyRows: 19 }, view: {} },
  })
  expect(await ui.find({ type: 'Text' })).toBeTruthy()
  await ui.unmount()
})
