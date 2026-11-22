import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import { babelParse, parse } from 'vue/compiler-sfc'

type AstNode = Record<string, any>

const sourceRoot = `${import.meta.dirname}/..`

const sourceFiles = readdirSync(sourceRoot, { recursive: true, encoding: 'utf8' }).filter(
  path => /\.(ts|vue)$/.test(path) && !path.endsWith('.spec.ts'),
)

const readSource = (path: string) => readFileSync(`${sourceRoot}/${path}`, 'utf8')

/** Names that read the same in every language, samples of what to type, and slots every caller fills. */
const UNTRANSLATED = new Set([
  'ABC234',
  'Click me',
  'GitHub Sponsors',
  'Jam',
  'Koel',
  'Koel Player',
  'Koel Plus',
  'koel.dev',
  'Last.fm',
  'ListenBrainz',
  'OpenCollective',
  'Phan An',
  'Placeholder text goes here.',
  'Plus',
])

const TEXT_ATTRIBUTES = new Set([
  'alt',
  'aria-description',
  'aria-label',
  'header',
  'heading',
  'help',
  'label',
  'placeholder',
  'title',
])

const TEXT = 2
const INTERPOLATION = 5
const ATTRIBUTE = 6
const DIRECTIVE = 7

const isRawText = (text: string) => /\p{L}{2,}/u.test(text) && !UNTRANSLATED.has(text.trim())

const childNodesOf = (node: AstNode) =>
  Object.entries(node)
    .filter(([key]) => !['loc', 'extra', 'errors', 'comments'].includes(key))
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value): value is AstNode => typeof value?.type === 'string')

const isTranslation = (node: AstNode) => node.type === 'CallExpression' && ['t', 'tc'].includes(node.callee.name)

const isComparedOrAccessed = (node: AstNode, parent?: AstNode) =>
  /Member/.test(parent?.type) ||
  (parent?.type === 'BinaryExpression' && /^[!=]==?$/.test(parent.operator)) ||
  (parent?.type === 'ObjectProperty' && parent.key === node)

const rawTextsInExpression = (node: AstNode, parent?: AstNode): string[] => {
  if (isTranslation(node)) {
    return node.arguments.slice(1).flatMap((argument: AstNode) => rawTextsInExpression(argument, node))
  }

  if (node.type === 'StringLiteral') {
    return isRawText(node.value) && !isComparedOrAccessed(node, parent) ? [node.value] : []
  }

  if (node.type === 'TemplateElement') {
    return isRawText(node.value.cooked) ? [node.value.cooked] : []
  }

  return childNodesOf(node).flatMap(child => rawTextsInExpression(child, node))
}

const rawTextsInSource = (expression: string) =>
  rawTextsInExpression(babelParse(`(${expression})`, { plugins: ['typescript'] }).program)

const showsText = (directive: AstNode) =>
  ['koel-tooltip', 'text'].includes(directive.name) ||
  (directive.name === 'bind' && TEXT_ATTRIBUTES.has(directive.arg?.content))

const rawTextsInProp = (prop: AstNode) => {
  if (prop.type === ATTRIBUTE) {
    return TEXT_ATTRIBUTES.has(prop.name) && isRawText(prop.value?.content ?? '') ? [prop.value.content] : []
  }

  return prop.type === DIRECTIVE && prop.exp && showsText(prop) ? rawTextsInSource(prop.exp.content) : []
}

const rawTextsInTemplate = (node: AstNode): string[] => {
  if (node.type === TEXT) {
    return isRawText(node.content) ? [node.content.trim()] : []
  }

  if (node.type === INTERPOLATION) {
    return rawTextsInSource(node.content.content)
  }

  return [
    ...(node.props ?? []).flatMap(rawTextsInProp),
    ...(node.children ?? []).flatMap((child: AstNode) => rawTextsInTemplate(child)),
  ]
}

describe('raw text', () => {
  it('never shows in a component', () => {
    const rawTexts = sourceFiles
      .filter(path => path.endsWith('.vue'))
      .flatMap(path => {
        const template = parse(readSource(path)).descriptor.template

        return template?.ast ? rawTextsInTemplate(template.ast).map(text => `${path}: ${text}`) : []
      })

    expect(rawTexts).toEqual([])
  })

  it('leaves counting to the dictionaries', () => {
    const englishOnly = sourceFiles.filter(path => /\bpluralize\(/.test(readSource(path)))

    expect(englishOnly).toEqual([])
  })
})
