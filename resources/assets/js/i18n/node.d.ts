declare module 'node:fs' {
  export const readdirSync: (path: string, options: { recursive: true; encoding: 'utf8' }) => string[]
  export const readFileSync: (path: string, encoding: 'utf8') => string
}

interface ImportMeta {
  readonly dirname: string
}
