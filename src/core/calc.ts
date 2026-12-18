/** Calculator cores: safe expression evaluation, date math, units and bases. */

// ---------- Expression evaluation ----------
type Token = { kind: 'number'; value: number } | { kind: 'name'; value: string } | { kind: 'punct'; value: string }

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  sqrt: (x) => {
    if (x < 0) throw new Error('sqrt of a negative number')
    return Math.sqrt(x)
  },
  cbrt: (x) => Math.cbrt(x),
  log: (x) => {
    if (x <= 0) throw new Error('log of a non-positive number')
    return Math.log10(x)
  },
  ln: (x) => {
    if (x <= 0) throw new Error('ln of a non-positive number')
    return Math.log(x)
  },
  exp: (x) => Math.exp(x),
  abs: (x) => Math.abs(x),
  round: (x) => Math.round(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  factorial: (x) => {
    if (!Number.isInteger(x) || x < 0 || x > 170) throw new Error('factorial expects an integer 0..170')
    let result = 1
    for (let index = 2; index <= x; index += 1) result *= index
    return result
  },
}

const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 }

function tokenizeExpression(input: string): Token[] {
  const tokens: Token[] = []
  let index = 0

  while (index < input.length) {
    const char = input[index]
    if (/\s/.test(char)) {
      index += 1
      continue
    }

    if (/[0-9.]/.test(char)) {
      let value = ''
      while (index < input.length && /[0-9._]/.test(input[index])) {
        if (input[index] !== '_') value += input[index]
        index += 1
      }
      // Scientific notation: 1e5, 2.5e-3
      if (index < input.length && /[eE]/.test(input[index]) && /[0-9+-]/.test(input[index + 1] ?? '')) {
        value += input[index]
        index += 1
        if (/[+-]/.test(input[index])) {
          value += input[index]
          index += 1
        }
        while (index < input.length && /[0-9]/.test(input[index])) {
          value += input[index]
          index += 1
        }
      }
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) throw new Error(`Invalid number: ${value}`)
      tokens.push({ kind: 'number', value: parsed })
      continue
    }

    if (/[a-zA-Z]/.test(char)) {
      let name = ''
      while (index < input.length && /[a-zA-Z0-9]/.test(input[index])) {
        name += input[index]
        index += 1
      }
      tokens.push({ kind: 'name', value: name.toLowerCase() })
      continue
    }

    if ('+-*/%^()!,'.includes(char)) {
      tokens.push({ kind: 'punct', value: char })
      index += 1
      continue
    }

    throw new Error(`Unexpected character: ${char}`)
  }

  return tokens
}

/**
 * Recursive-descent evaluator. Supports + - * / % ^, parentheses, unary minus,
 * factorial, constants and the functions above — and never calls `eval`.
 */
export function evaluateExpression(expression: string): number {
  const tokens = tokenizeExpression(expression)
  if (!tokens.length) throw new Error('Expression is empty')

  let position = 0
  const peek = () => tokens[position]
  const eat = (value: string) => {
    const token = tokens[position]
    if (token?.kind === 'punct' && token.value === value) {
      position += 1
      return true
    }
    return false
  }

  const parsePrimary = (): number => {
    const token = peek()
    if (!token) throw new Error('Unexpected end of expression')

    if (token.kind === 'number') {
      position += 1
      return applyPostfix(token.value)
    }

    if (token.kind === 'punct' && token.value === '(') {
      position += 1
      const value = parseExpression()
      if (!eat(')')) throw new Error('Missing closing parenthesis')
      return applyPostfix(value)
    }

    if (token.kind === 'punct' && token.value === '-') {
      position += 1
      return -parsePrimary()
    }

    if (token.kind === 'punct' && token.value === '+') {
      position += 1
      return parsePrimary()
    }

    if (token.kind === 'name') {
      position += 1
      const name = token.value
      if (name in FUNCTIONS) {
        if (!eat('(')) throw new Error(`Function ${name} needs parentheses`)
        const args: number[] = []
        if (!(peek()?.kind === 'punct' && peek()?.value === ')')) {
          args.push(parseExpression())
          while (eat(',')) args.push(parseExpression())
        }
        if (!eat(')')) throw new Error(`Missing closing parenthesis for ${name}`)
        if (args.length !== 1) throw new Error(`${name} expects exactly one argument`)
        return applyPostfix(FUNCTIONS[name](args[0]))
      }
      if (name in CONSTANTS) return applyPostfix(CONSTANTS[name])
      throw new Error(`Unknown identifier: ${name}`)
    }

    throw new Error(`Unexpected token: ${token.value}`)
  }

  const applyPostfix = (value: number): number => {
    let current = value
    while (eat('!')) {
      current = FUNCTIONS.factorial(current)
    }
    return current
  }

  const parsePower = (): number => {
    const base = parsePrimary()
    if (eat('^')) return base ** parsePower()
    return base
  }

  const parseTerm = (): number => {
    let value = parsePower()
    for (;;) {
      if (eat('*')) value *= parsePower()
      else if (eat('/')) {
        const divisor = parsePower()
        if (divisor === 0) throw new Error('Division by zero')
        value /= divisor
      } else if (eat('%')) {
        const divisor = parsePower()
        if (divisor === 0) throw new Error('Modulo by zero')
        value %= divisor
      } else break
    }
    return value
  }

  const parseExpression = (): number => {
    let value = parseTerm()
    for (;;) {
      if (eat('+')) value += parseTerm()
      else if (eat('-')) value -= parseTerm()
      else break
    }
    return value
  }

  const result = parseExpression()
  if (position < tokens.length) throw new Error(`Unexpected trailing token: ${tokens[position].value}`)
  if (!Number.isFinite(result)) throw new Error('Result is not a finite number')
  return result
}

// ---------- Date math ----------
const MS_PER_DAY = 86_400_000

export function parseIsoDate(value: string): Date {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) throw new Error('Invalid date')
  return date
}

export interface DateDiff {
  days: number
  weeks: number
  months: number
  years: number
  workingDays: number
}

export function differenceBetween(start: Date, end: Date): DateDiff {
  const sign = end.getTime() < start.getTime() ? -1 : 1
  const [from, to] = sign === 1 ? [start, end] : [end, start]
  const days = Math.round((to.getTime() - from.getTime()) / MS_PER_DAY)

  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())
  if (to.getDate() < from.getDate()) months -= 1

  return {
    days: days * sign,
    weeks: Math.round((days / 7) * 10) / 10 * sign,
    months: months * sign,
    years: Math.round(((months / 12) * 100)) / 100 * sign,
    workingDays: countWorkingDays(from, days) * sign,
  }
}

/** Counts Monday–Friday between two instants (public holidays not modelled). */
export function countWorkingDays(from: Date, days: number): number {
  let count = 0
  const cursor = new Date(from)
  for (let index = 0; index < days; index += 1) {
    cursor.setDate(cursor.getDate() + 1)
    const weekday = cursor.getDay()
    if (weekday !== 0 && weekday !== 6) count += 1
  }
  return count
}

export function addToDate(date: Date, amount: number, unit: 'day' | 'week' | 'month' | 'year'): Date {
  const next = new Date(date)
  if (unit === 'day') {
    next.setDate(next.getDate() + amount)
    return next
  }
  if (unit === 'week') {
    next.setDate(next.getDate() + amount * 7)
    return next
  }

  // Month/year arithmetic must not overflow into the following month
  // (Jan 31 + 1 month is Feb 29/28, not Mar 2).
  const day = next.getDate()
  next.setDate(1)
  if (unit === 'month') next.setMonth(next.getMonth() + amount)
  else next.setFullYear(next.getFullYear() + amount)

  const daysInTargetMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  next.setDate(Math.min(day, daysInTargetMonth))
  return next
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

// ---------- Timestamp ----------
export interface TimestampInfo {
  seconds: number
  milliseconds: number
  iso: string
  utc: string
  local: string
  relative: string
}

export function timestampInfo(value: number, unit: 's' | 'ms'): TimestampInfo {
  const milliseconds = unit === 's' ? value * 1000 : value
  const date = new Date(milliseconds)
  if (Number.isNaN(date.getTime())) throw new Error('Invalid timestamp')

  const delta = Date.now() - milliseconds
  const absolute = Math.abs(delta)
  const relative =
    absolute < 60_000
      ? `${Math.round(absolute / 1000)}s ${delta >= 0 ? 'ago' : 'from now'}`
      : absolute < 3_600_000
        ? `${Math.round(absolute / 60_000)}m ${delta >= 0 ? 'ago' : 'from now'}`
        : absolute < MS_PER_DAY
          ? `${Math.round(absolute / 3_600_000)}h ${delta >= 0 ? 'ago' : 'from now'}`
          : `${Math.round(absolute / MS_PER_DAY)}d ${delta >= 0 ? 'ago' : 'from now'}`

  return {
    seconds: Math.floor(milliseconds / 1000),
    milliseconds,
    iso: date.toISOString(),
    utc: date.toUTCString(),
    local: date.toLocaleString(),
    relative,
  }
}

/** Detects seconds vs milliseconds by magnitude (current epoch seconds ≈ 1.7e9). */
export function guessTimestampUnit(value: number): 's' | 'ms' {
  return Math.abs(value) > 1e11 ? 'ms' : 's'
}

// ---------- Units ----------
export type UnitCategory = 'length' | 'weight' | 'temperature' | 'area' | 'volume' | 'speed'

interface UnitDef {
  factor: number
  label: string
}

/** Factors are relative to the category's base unit. */
export const UNITS: Record<UnitCategory, Record<string, UnitDef>> = {
  length: {
    m: { factor: 1, label: 'Meter' },
    km: { factor: 1000, label: 'Kilometer' },
    cm: { factor: 0.01, label: 'Centimeter' },
    mm: { factor: 0.001, label: 'Millimeter' },
    mi: { factor: 1609.344, label: 'Mile' },
    yd: { factor: 0.9144, label: 'Yard' },
    ft: { factor: 0.3048, label: 'Foot' },
    in: { factor: 0.0254, label: 'Inch' },
  },
  weight: {
    kg: { factor: 1, label: 'Kilogram' },
    g: { factor: 0.001, label: 'Gram' },
    mg: { factor: 0.000001, label: 'Milligram' },
    t: { factor: 1000, label: 'Metric ton' },
    lb: { factor: 0.45359237, label: 'Pound' },
    oz: { factor: 0.028349523125, label: 'Ounce' },
  },
  temperature: {
    c: { factor: 1, label: 'Celsius' },
    f: { factor: 1, label: 'Fahrenheit' },
    k: { factor: 1, label: 'Kelvin' },
  },
  area: {
    m2: { factor: 1, label: 'Square meter' },
    km2: { factor: 1e6, label: 'Square kilometer' },
    cm2: { factor: 0.0001, label: 'Square centimeter' },
    ha: { factor: 10_000, label: 'Hectare' },
    acre: { factor: 4046.8564224, label: 'Acre' },
    ft2: { factor: 0.09290304, label: 'Square foot' },
  },
  volume: {
    l: { factor: 1, label: 'Liter' },
    ml: { factor: 0.001, label: 'Milliliter' },
    m3: { factor: 1000, label: 'Cubic meter' },
    gal: { factor: 3.785411784, label: 'US gallon' },
    qt: { factor: 0.946352946, label: 'US quart' },
    cup: { factor: 0.2365882365, label: 'US cup' },
  },
  speed: {
    mps: { factor: 1, label: 'Meter/second' },
    kph: { factor: 0.2777777778, label: 'Kilometer/hour' },
    mph: { factor: 0.44704, label: 'Mile/hour' },
    knot: { factor: 0.5144444444, label: 'Knot' },
  },
}

export function convertUnit(category: UnitCategory, from: string, to: string, value: number): number {
  if (category === 'temperature') return convertTemperature(from, to, value)

  const units = UNITS[category]
  const source = units[from]
  const target = units[to]
  if (!source || !target) throw new Error(`Unknown unit: ${!source ? from : to}`)

  return (value * source.factor) / target.factor
}

function convertTemperature(from: string, to: string, value: number): number {
  // Normalize to Celsius first, then out to the requested scale.
  let celsius: number
  if (from === 'c') celsius = value
  else if (from === 'f') celsius = ((value - 32) * 5) / 9
  else if (from === 'k') celsius = value - 273.15
  else throw new Error(`Unknown temperature unit: ${from}`)

  if (to === 'c') return celsius
  if (to === 'f') return (celsius * 9) / 5 + 32
  if (to === 'k') return celsius + 273.15
  throw new Error(`Unknown temperature unit: ${to}`)
}

// ---------- Number bases ----------
export function parseInBase(value: string, base: 2 | 8 | 10 | 16): number {
  const clean = value.trim().replace(/^0[xbo]/i, '').replace(/[_\s]/g, '')
  if (!clean) throw new Error('Value is empty')

  const valid: Record<number, RegExp> = {
    2: /^-?[01]+$/,
    8: /^-?[0-7]+$/,
    10: /^-?\d+$/,
    16: /^-?[0-9a-fA-F]+$/,
  }
  if (!valid[base].test(clean)) throw new Error(`Not a valid base-${base} number`)

  const negative = clean.startsWith('-')
  const digits = negative ? clean.slice(1) : clean
  const parsed = Number.parseInt(digits, base)
  if (!Number.isSafeInteger(parsed)) throw new Error('Number exceeds the safe integer range')
  return negative ? -parsed : parsed
}

export function convertBases(value: string, from: 2 | 8 | 10 | 16) {
  const decimal = parseInBase(value, from)
  const negative = decimal < 0
  const magnitude = Math.abs(decimal)
  return {
    decimal,
    binary: `${negative ? '-' : ''}0b${magnitude.toString(2)}`,
    octal: `${negative ? '-' : ''}0o${magnitude.toString(8)}`,
    hex: `${negative ? '-' : ''}0x${magnitude.toString(16).toUpperCase()}`,
  }
}

// ---------- File size ----------
export type SizeBase = 1000 | 1024

export function convertFileSize(value: number, fromUnit: string, toUnit: string, base: SizeBase): number {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const from = units.indexOf(fromUnit)
  const to = units.indexOf(toUnit)
  if (from === -1 || to === -1) throw new Error('Unknown size unit')
  return (value * base ** from) / base ** to
}