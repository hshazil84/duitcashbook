import type { CSSProperties } from 'react'

export const CENTRE_COLORS = ['#1A8062', '#3F76C4', '#B26A00', '#B13C8E', '#2F8FA3', '#7A8A1F']

export function nextCentreColor(existingCount: number): string {
  return CENTRE_COLORS[existingCount % CENTRE_COLORS.length]
}

export function initialOf(name: string): string {
  const digits = name.trim().match(/(\d+)\s*$/)
  return digits ? digits[1].slice(-1) : name.trim().charAt(0).toUpperCase()
}

export function centrePillStyle(color: string): CSSProperties {
  return {
    backgroundColor: `color-mix(in srgb, ${color} 14%, white)`,
    color: `color-mix(in srgb, ${color} 55%, black)`,
  }
}
