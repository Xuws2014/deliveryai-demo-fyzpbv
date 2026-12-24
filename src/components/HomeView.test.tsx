import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import '@/i18n'
import { HomeView } from './HomeView'

/** 渲染首页视图（默认中文文案），返回绑桌回调 spy。 */
function renderHomeView(soldOut: string[] = []) {
  const onBind = vi.fn()
  render(<HomeView onBind={onBind} soldOut={soldOut} />)
  return { onBind }
}

afterEach(() => {
  cleanup()
})

describe('HomeView 首页推荐菜', () => {
  it('R1/R2: 推荐区按 products 顺序展示全部带徽章菜品，含名称/徽章/价格，不含无徽章菜', () => {
    renderHomeView()
    const region = screen.getByRole('region', { name: '今日推荐' })
    const cards = within(region).getAllByRole('article')
    const names = cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent)
    expect(names).toEqual(['鎏金番茄鸳鸯锅', '牛油麻辣锅', '琥珀嫩牛肉', '鲜虾滑'])
    for (const badge of ['人气 No.1', '招牌', '主厨推荐', '新品']) {
      expect(within(region).getByText(badge)).toBeTruthy()
    }
    for (const price of ['¥68.00', '¥59.00', '¥42.00', '¥39.00']) {
      expect(within(region).getByText(price, { exact: false })).toBeTruthy()
    }
    expect(within(region).getAllByText('起').length).toBe(4)
    expect(within(region).queryByText('雪花肥牛卷')).toBeNull()
    expect(screen.getByText('绑桌后即可点餐')).toBeTruthy()
  })

  it('R6: 售罄菜品图片灰度并叠加售罄遮罩，其余推荐菜不受影响', () => {
    renderHomeView(['p1'])
    const region = screen.getByRole('region', { name: '今日推荐' })
    const soldOutImage = within(region).getByAltText('鎏金番茄鸳鸯锅')
    expect(soldOutImage.className).toContain('grayscale')
    expect(within(region).getAllByText('今日售罄').length).toBe(1)
    for (const name of ['牛油麻辣锅', '琥珀嫩牛肉', '鲜虾滑']) {
      expect(within(region).getByAltText(name).className).not.toContain('grayscale')
    }
  })

  it('R6: 默认售罄菜 p8 不在推荐集合，推荐区无售罄遮罩', () => {
    renderHomeView(['p8'])
    const region = screen.getByRole('region', { name: '今日推荐' })
    expect(within(region).queryByText('今日售罄')).toBeNull()
    for (const image of within(region).getAllByRole('img')) {
      expect(image.className).not.toContain('grayscale')
    }
  })

  it('R5: 推荐卡为纯展示，无任何按钮，点击卡片不触发绑桌', () => {
    const { onBind } = renderHomeView()
    const region = screen.getByRole('region', { name: '今日推荐' })
    expect(within(region).queryAllByRole('button').length).toBe(0)
    fireEvent.click(within(region).getAllByRole('article')[0])
    expect(onBind).not.toHaveBeenCalled()
  })

  it('R4: 绑桌主入口保留，快速进入与桌台按钮仍触发 onBind', () => {
    const { onBind } = renderHomeView()
    fireEvent.click(screen.getByRole('button', { name: '快速进入 A08 桌' }))
    expect(onBind).toHaveBeenCalledWith('A08')
    fireEvent.click(screen.getByRole('button', { name: /B12 · 卡座/ }))
    expect(onBind).toHaveBeenCalledWith('B12')
  })
})
