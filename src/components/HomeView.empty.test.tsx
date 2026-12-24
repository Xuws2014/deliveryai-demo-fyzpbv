import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import '@/i18n'
import { HomeView } from './HomeView'

// R7 空态：静态数据恒有带徽章菜，运行时无法置空；单测通过 mock 去掉全部徽章覆盖该分支
vi.mock('@/data/menu', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data/menu')>()
  return {
    ...actual,
    products: actual.products.map((product) => ({ ...product, badge: undefined })),
  }
})

afterEach(() => {
  cleanup()
})

describe('HomeView 推荐菜空态', () => {
  it('R7: 推荐集合为空时整区不渲染，首页回退既有布局且绑桌入口可用', () => {
    render(<HomeView onBind={vi.fn()} soldOut={[]} />)
    expect(screen.queryByRole('region', { name: '今日推荐' })).toBeNull()
    expect(screen.queryAllByRole('article').length).toBe(0)
    expect(screen.getByRole('button', { name: '快速进入 A08 桌' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /A08 · 大厅/ })).toBeTruthy()
  })
})
