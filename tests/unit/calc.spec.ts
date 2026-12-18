import { describe, expect, it } from 'vitest'
import {
  addToDate,
  convertBases,
  convertFileSize,
  convertUnit,
  differenceBetween,
  evaluateExpression,
  guessTimestampUnit,
  isLeapYear,
  parseInBase,
  timestampInfo,
} from '@/core/calc'

describe('evaluateExpression', () => {
  it('honours operator precedence and parentheses', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14)
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20)
    expect(evaluateExpression('2 ^ 3 ^ 2')).toBe(512)
  })

  it('supports unary minus and factorial', () => {
    expect(evaluateExpression('-3 + 5')).toBe(2)
    expect(evaluateExpression('5!')).toBe(120)
  })

  it('evaluates functions and constants', () => {
    expect(evaluateExpression('sqrt(81)')).toBe(9)
    expect(evaluateExpression('log(1000)')).toBeCloseTo(3)
    expect(evaluateExpression('round(pi)')).toBe(3)
  })

  it('rejects division by zero', () => {
    expect(() => evaluateExpression('1 / 0')).toThrow(/Division by zero/)
  })

  it('rejects unknown identifiers instead of evaluating code', () => {
    expect(() => evaluateExpression('alert(1)')).toThrow(/Unknown identifier/)
    expect(() => evaluateExpression('window')).toThrow(/Unknown identifier/)
  })

  it('rejects malformed input', () => {
    expect(() => evaluateExpression('')).toThrow(/empty/i)
    expect(() => evaluateExpression('2 +')).toThrow()
    expect(() => evaluateExpression('(2 + 3')).toThrow(/closing parenthesis/)
  })
})

describe('date helpers', () => {
  it('computes day and working-day differences', () => {
    const diff = differenceBetween(new Date('2024-01-01T00:00:00'), new Date('2024-01-08T00:00:00'))
    expect(diff.days).toBe(7)
    expect(diff.workingDays).toBe(5)
  })

  it('returns a negative difference when end precedes start', () => {
    const diff = differenceBetween(new Date('2024-01-08T00:00:00'), new Date('2024-01-01T00:00:00'))
    expect(diff.days).toBe(-7)
  })

  it('adds days, months and years', () => {
      // Compare against local dates: the inputs are built in local time, so
      // toISOString() would shift them by the timezone offset.
      const local = (date: Date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

    const base = new Date('2024-01-31T00:00:00')
      expect(local(addToDate(base, 1, 'day'))).toBe('2024-02-01')
      // Jan 31 + 1 month clamps to the last day of February instead of overflowing.
      expect(local(addToDate(base, 1, 'month'))).toBe('2024-02-29')
      expect(local(addToDate(base, 1, 'year'))).toBe('2025-01-31')
  })

    it('clamps to a non-leap February', () => {
      const local = (date: Date) =>
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      expect(local(addToDate(new Date('2023-01-31T00:00:00'), 1, 'month'))).toBe('2023-02-28')
    })

  it('detects leap years with the century rule', () => {
    expect(isLeapYear(2024)).toBe(true)
    expect(isLeapYear(1900)).toBe(false)
    expect(isLeapYear(2000)).toBe(true)
  })
})

describe('timestamp helpers', () => {
  it('guesses the unit by magnitude', () => {
    expect(guessTimestampUnit(1_700_000_000)).toBe('s')
    expect(guessTimestampUnit(1_700_000_000_000)).toBe('ms')
  })

  it('converts seconds to ISO and milliseconds', () => {
    const info = timestampInfo(0, 's')
    expect(info.iso).toBe('1970-01-01T00:00:00.000Z')
    expect(info.milliseconds).toBe(0)
  })

  it('throws for an out-of-range timestamp', () => {
    expect(() => timestampInfo(Number.NaN, 's')).toThrow(/Invalid timestamp/)
  })
})

describe('unit conversion', () => {
  it('converts length using standard ratios', () => {
    expect(convertUnit('length', 'km', 'm', 1)).toBe(1000)
    expect(convertUnit('length', 'in', 'cm', 1)).toBeCloseTo(2.54)
  })

  it('converts temperatures with real formulas', () => {
    expect(convertUnit('temperature', 'c', 'f', 0)).toBe(32)
    expect(convertUnit('temperature', 'f', 'c', 212)).toBeCloseTo(100)
    expect(convertUnit('temperature', 'c', 'k', 0)).toBeCloseTo(273.15)
  })

  it('rejects unknown units', () => {
    expect(() => convertUnit('length', 'parsec', 'm', 1)).toThrow(/Unknown unit/)
  })
})

describe('number bases', () => {
  it('parses each supported base', () => {
    expect(parseInBase('11111111', 2)).toBe(255)
    expect(parseInBase('ff', 16)).toBe(255)
    expect(parseInBase('377', 8)).toBe(255)
  })

  it('strips common prefixes', () => {
    expect(parseInBase('0xFF', 16)).toBe(255)
  })

  it('rejects digits outside the base', () => {
    expect(() => parseInBase('2', 2)).toThrow(/valid base-2/)
  })

  it('handles negatives and formats all bases', () => {
    const result = convertBases('-255', 10)
    expect(result.binary).toBe('-0b11111111')
    expect(result.hex).toBe('-0xFF')
  })
})

describe('file size conversion', () => {
  it('uses 1024 for binary and 1000 for decimal', () => {
    expect(convertFileSize(1, 'GB', 'MB', 1024)).toBe(1024)
    expect(convertFileSize(1, 'GB', 'MB', 1000)).toBe(1000)
  })
})