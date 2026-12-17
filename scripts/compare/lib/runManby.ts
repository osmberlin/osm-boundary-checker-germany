import { spawnSync } from 'node:child_process'

/** Vector layer name inside the PMTiles archive (MapLibre `source-layer`). */
export const TILE_LAYER = 'boundaries'

/**
 * Tile build policy for **all** comparison PMTiles we emit, built with manby (a Rust alternative to
 * Tippecanoe with the same options, https://github.com/birkskyum/manby):
 * `comparison.pmtiles`, `comparison-diff.pmtiles`, and `unmatched.pmtiles`.
 *
 * Callers only pass `{ minZoom }`; every run uses the same argv from {@link manbyArgs},
 * except `--minimum-zoom`:
 * - **Overlay + unmatched:** area `compare.minZoom` (0–15). When `0`, `--minimum-zoom` is omitted (tiles from z0).
 * - **Diff-only archive:** fixed {@link DIFF_ARCHIVE_MIN_ZOOM} (detail map / zoom hint); intentionally
 *   not tied to `compare.minZoom` so diff tiles are not generated for low zooms.
 *
 * If you add or change a flag here, update **all** archives together unless the comment above says otherwise.
 */
/** Tile coordinate detail at lower zooms (shared with overlay/diff/unmatched). */
const LOW_DETAIL_ZOOM = '9'

/** Floor for `comparison-diff.pmtiles` only (`--minimum-zoom`). Overlay/unmatched use area config. */
export const DIFF_ARCHIVE_MIN_ZOOM = 12

const MANBY_MAX_BUFFER_BYTES = 256 * 1024 * 1024

/** Shared argv after `--layer` / optional `--minimum-zoom` (same for main, diff, unmatched). */
const MANBY_SHARED_TAIL: readonly string[] = [
  `--low-detail=${LOW_DETAIL_ZOOM}`,
  '--simplify-only-low-zooms',
  '--drop-densest-as-needed',
  '--no-simplification-of-shared-nodes',
]

export type ManbyRunOptions = {
  /** Passed as `--minimum-zoom` when greater than 0; see module docstring for per-archive rules. */
  minZoom: number
  /** Passed as `--maximum-zoom` when set (area `compare.tileMaxZoom`); manby's default (14) otherwise. */
  maxZoom?: number | undefined
}

/** FlatGeobuf (`.fgb`) or GeoJSON; manby infers the format from the extension. */
export function manbyArgs(
  inputVectorPath: string,
  outputPmtilesPath: string,
  options: ManbyRunOptions,
): string[] {
  const { minZoom, maxZoom } = options
  return [
    '--output',
    outputPmtilesPath,
    '--force',
    '--layer',
    TILE_LAYER,
    ...(minZoom > 0 ? [`--minimum-zoom=${String(minZoom)}`] : []),
    ...(maxZoom !== undefined ? [`--maximum-zoom=${String(maxZoom)}`] : []),
    ...MANBY_SHARED_TAIL,
    inputVectorPath,
  ]
}

export function runManby(
  inputVectorPath: string,
  outputPmtilesPath: string,
  options: ManbyRunOptions,
): { stderr: string; stdout: string } {
  const args = manbyArgs(inputVectorPath, outputPmtilesPath, options)
  const r = spawnSync('manby', args, {
    encoding: 'utf-8',
    maxBuffer: MANBY_MAX_BUFFER_BYTES,
  })
  if (r.error) {
    throw new Error(
      `manby could not be started (${r.error.message}). Install it (see README.md, Prerequisites) and ensure it is on PATH.`,
    )
  }
  if (r.status !== 0) {
    throw new Error(`manby failed (exit ${r.status}): ${r.stderr || r.stdout || '(no output)'}`)
  }
  return { stderr: r.stderr ?? '', stdout: r.stdout ?? '' }
}
