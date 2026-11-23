import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { jamInviteLink, jamInviteShareLink, STATIC_JAM_CODE_PATTERN } from '@/jam/utils/inviteLink'

describe('inviteLink', () => {
  createHarness()

  it('tells the link of a static Jam apart', () => {
    expect(jamInviteShareLink('ABC234')).toBe(`${window.KOEL.base_url}jam/join/ABC234`)
    expect(jamInviteShareLink('synthwave-fm', true)).toBe(`${window.KOEL.base_url}jam/s/synthwave-fm`)
    expect(jamInviteLink('synthwave-fm', true)).toContain('/jam/s/synthwave-fm')
  })

  it.each([
    ['ABC234', true],
    ['synthwave-fm', true],
    ['late--night', false],
    ['late-', false],
    ['late night', false],
  ])('takes "%s" as a code to join with: %s', (code, valid) => {
    expect(new RegExp(`^${STATIC_JAM_CODE_PATTERN}$`).test(code)).toBe(valid)
  })
})
