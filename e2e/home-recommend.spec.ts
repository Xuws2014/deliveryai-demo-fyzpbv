import { test, expect, type Locator, type Page } from '@playwright/test'

const DESKTOP = { width: 1280, height: 720 }
const MOBILE = { width: 390, height: 844 }
const RECOMMEND_NAMES = ['鎏金番茄鸳鸯锅', '牛油麻辣锅', '琥珀嫩牛肉', '鲜虾滑']

/** 打开首页并确认落在 #/home。 */
async function openHome(page: Page, viewport = DESKTOP) {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await expect(page).toHaveURL(/#\/home$/)
}

/** 等字体就绪且入场动画/过渡结束后读取几何盒，避免位移干扰首屏断言（不使用固定 sleep）。 */
async function settledBox(locator: Locator) {
  await expect(locator).toBeVisible()
  await locator.page().evaluate(() =>
    document.fonts.ready.then(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished))),
  )
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** 断言元素完整位于第一屏（无需向下滚动）。 */
async function expectInFirstScreen(locator: Locator, viewportHeight: number) {
  const box = await settledBox(locator)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(viewportHeight)
}

/** 从首页绑桌 A08 并进入点餐视图（menu）。 */
async function enterMenu(page: Page) {
  await page.getByRole('button', { name: /A08/ }).first().click() // home → welcome
  await page.getByRole('button', { name: /进入点餐|Enter/ }).click() // welcome → menu
  await expect(page).toHaveURL(/#\/menu$/)
}

test.describe('首页第一屏推荐菜', () => {
  test('REQ-001: 桌面 1280x720 首屏完整展示推荐区与 4 张推荐卡', async ({ page }) => {
    await openHome(page)
    const region = page.getByRole('region', { name: '今日推荐' })
    await expectInFirstScreen(region, DESKTOP.height)
    const cards = region.locator('article')
    await expect(cards).toHaveCount(4)
    for (const card of await cards.all()) {
      await expect(card).toBeVisible()
    }
  })

  test('REQ-002: 移动 390x844 首屏完整展示推荐区与 4 张推荐卡', async ({ page }) => {
    await openHome(page, MOBILE)
    const region = page.getByRole('region', { name: '今日推荐' })
    await expectInFirstScreen(region, MOBILE.height)
    const cards = region.locator('article')
    await expect(cards).toHaveCount(4)
    for (const card of await cards.all()) {
      await expect(card).toBeVisible()
    }
  })

  test('REQ-003: 推荐区内容正确（名称/徽章/价格/图片），不含无徽章菜', async ({ page }) => {
    await openHome(page)
    const region = page.getByRole('region', { name: '今日推荐' })
    for (const name of RECOMMEND_NAMES) {
      await expect(region.getByRole('heading', { name, exact: true })).toBeVisible()
      await expect(region.getByAltText(name)).toBeVisible()
    }
    for (const badge of ['人气 No.1', '招牌', '主厨推荐', '新品']) {
      await expect(region.getByText(badge, { exact: true })).toBeVisible()
    }
    for (const price of ['¥68.00', '¥59.00', '¥42.00', '¥39.00']) {
      await expect(region.getByText(price)).toBeVisible()
    }
    await expect(region.getByText('起', { exact: true })).toHaveCount(4)
    await expect(region.getByText('雪花肥牛卷')).toHaveCount(0)
  })

  test('REQ-004: 两个视口下绑桌主入口位于首屏，绑桌→点餐主流程不变', async ({ page }) => {
    await openHome(page)
    const quickEnter = page.getByRole('button', { name: '快速进入 A08 桌' })
    await expectInFirstScreen(quickEnter, DESKTOP.height)
    await page.setViewportSize(MOBILE)
    await expectInFirstScreen(quickEnter, MOBILE.height)
    await enterMenu(page)
    await expect(page.getByRole('heading', { name: '鎏金番茄鸳鸯锅' })).toBeVisible()
  })

  test('REQ-005: 控制台切换售罄后回到首页，推荐卡同步售罄态', async ({ page }) => {
    await openHome(page)
    await enterMenu(page)
    await page.getByRole('button', { name: '演示控制台' }).click()
    await page.getByRole('button', { name: '鎏金番茄鸳鸯锅' }).click()
    await page.getByRole('button', { name: '关闭' }).click()
    // hash 导航回首页（不刷新页面），保留内存态中的售罄设置
    await page.evaluate(() => { window.location.hash = '#/home' })
    await expect(page).toHaveURL(/#\/home$/)
    const region = page.getByRole('region', { name: '今日推荐' })
    await expect(region.getByText('今日售罄')).toHaveCount(1)
    await expect(region.getByAltText('鎏金番茄鸳鸯锅')).toHaveClass(/grayscale/)
    for (const name of RECOMMEND_NAMES.slice(1)) {
      await expect(region.getByAltText(name)).not.toHaveClass(/grayscale/)
    }
  })

  test('REQ-006: 英文环境推荐区标题与文案正确', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('i18nextLng', 'en')
      } catch {
        // localStorage 不可用时降级为默认中文，本用例依赖其可用
      }
    })
    await openHome(page)
    const region = page.getByRole('region', { name: "Today's Picks" })
    await expect(region).toBeVisible()
    await expect(region.getByRole('heading', { name: 'Golden Tomato Dual-Flavor Pot' })).toBeVisible()
    await expect(region.getByText('Top Pick', { exact: true })).toBeVisible()
    await expect(region.getByText('¥68.00')).toBeVisible()
    await expect(region.getByText('from', { exact: true })).toHaveCount(4)
    await expect(region.getByText('Bind a table to order')).toBeVisible()
  })

  test('REQ-007: 老人模式下推荐区标题与首张推荐卡完整位于首屏', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('elderly-mode', 'true')
      } catch {
        // localStorage 不可用时降级为常规模式，本用例依赖其可用
      }
    })
    await openHome(page)
    const region = page.getByRole('region', { name: '今日推荐' })
    await expectInFirstScreen(region.getByRole('heading', { name: '今日推荐' }), DESKTOP.height)
    await expectInFirstScreen(region.locator('article').first(), DESKTOP.height)
  })
})
