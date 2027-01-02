import { expect, test } from 'bun:test'

import { PackedReader } from '#scene-graph/packed/index'

const STRING = 3 << 29
/** An object's tag, which a 32-bit shift would make negative. */
const OBJECT = (7 << 29) >>> 0

interface Piece {
  strings?: string[]
  shapes?: number[]
  templates?: number[]
  rows: number[]
}

/** A piece as the crate writes it, of text alone. */
function piece({ strings = [], shapes = [], templates = [], rows }: Piece) {
  const text = new TextEncoder().encode(strings.join(''))
  const words = new Uint32Array([
    rows.length,
    0,
    text.length,
    strings.length,
    0,
    shapes.length,
    0,
    templates.length,
    ...strings.map((string) => string.length),
    ...shapes,
    ...templates,
    ...rows
  ])
  return new Uint8Array([...new Uint8Array(words.buffer), ...text])
}

/** Rows with one field, `key`, the first of them holding `value`. */
const first = (key: string, value: string) =>
  piece({
    strings: [key, value],
    shapes: [0, 0, 0, 0],
    templates: [OBJECT | 1, STRING | 1],
    rows: [0, 0]
  })

test('text that starts with a byte order mark keeps it, and the text after it', () => {
  const reader = new PackedReader()
  expect(reader.read(first('name', 'Frame'))).toEqual([{ name: 'Frame' }])
  const named = piece({
    strings: ['\uFEFFhello', 'next'],
    rows: [0, 1, 0, STRING | 2, 0, 1, 0, STRING | 3]
  })
  expect(reader.read(named)).toEqual([{ name: '\uFEFFhello' }, { name: 'next' }])
})

test('a key with a meaning of its own in JavaScript stays a field', () => {
  const [row] = new PackedReader().read(first('__proto__', '1:2'))
  expect(Object.entries(row ?? {})).toEqual([['__proto__', '1:2']])
})
