import { PackedReader } from '@open-pencil/scene-graph/packed'
import { toError } from '@open-pencil/std/errors'

import type { Opening, Piece, Report } from './types'

/** Opens a page in a worker, reading its packed layers here as they arrive, as an editor would. */
function open(opening: Opening): Promise<Report> {
  return new Promise((resolve, reject) => {
    const worker = new Worker('/worker.js')
    const reader = new PackedReader()
    const rows: unknown[] = []
    let reading = 0
    let longest = 0
    const started = performance.now()
    worker.onmessage = ({ data }: MessageEvent<Piece | Report>) => {
      if ('piece' in data) {
        const start = performance.now()
        try {
          for (const row of reader.read(data.piece)) rows.push(row)
        } catch (error) {
          worker.terminate()
          reject(toError(error))
          return
        }
        const time = performance.now() - start
        reading += time
        longest = Math.max(longest, time)
        return
      }
      const count = (name: string, value: number) => ({ name, value, live: 0, peak: 0, heap: 0 })
      resolve({
        ...data,
        steps: [
          ...data.steps,
          count('main thread: read', reading),
          count('main thread: longest piece', longest),
          count('main thread: rows', rows.length),
          count('all, with the handoff', performance.now() - started)
        ]
      })
    }
    worker.onerror = (event) => reject(new Error(event.message))
    // A worker takes no target origin, unlike a window.
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    worker.postMessage(opening)
  })
}

Object.assign(globalThis, { openPage: open })
