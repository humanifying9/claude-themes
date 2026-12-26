import { expect, test } from 'claude-code/testing'

for (const scene of ['snow', 'fire', 'fish', 'rain', 'space']) {
  test(`the ${scene} backdrop is accepted`, async ($) => {
    const ui = await $.ui.mount({
      plugin: 'snowfall-ascii',
      component: 'Backdrop',
      requestId: 'backdrop',
      surface: 'desktop',
      props: { scene },
    })
    expect(await ui.find({ type: 'Svg' })).toBeTruthy()
    await ui.unmount()
  })
}
