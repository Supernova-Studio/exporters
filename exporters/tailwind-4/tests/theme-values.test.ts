import { describe, test, expect, afterEach } from "@jest/globals"
import { readFileSync } from "fs"
import {
  AnyToken,
  ColorTokenValue,
  ShadowType,
  TextCase,
  Token,
  TokenGroup,
  TokenTheme,
  TokenType,
  Unit
} from "@supernovaio/sdk-exporters"
import { compile } from "tailwindcss"
import { EASING_TOKEN_TYPE } from "@supernovaio/export-utils"
import config from "../config.json"

const mockDefaults = Object.fromEntries(
  (config as Array<{ key: string; default: unknown }>).map((p) => [p.key, p.default])
)
const mockConfig: Record<string, unknown> = { ...mockDefaults }

jest.mock("../src/index", () => ({ exportConfiguration: mockConfig }))

afterEach(() => {
  Object.keys(mockConfig).forEach((key) => delete mockConfig[key])
  Object.assign(mockConfig, mockDefaults)
})

const { styleOutputFile, generateStyleFiles, indexOutputFile, resetOutputFile } =
  require("../src/files/tailwind-file") as typeof import("../src/files/tailwind-file")

const tokenTypes = [
  TokenType.color,
  TokenType.shadow,
  TokenType.typography,
  TokenType.fontFamily,
  TokenType.fontSize,
  TokenType.textCase,
  EASING_TOKEN_TYPE
]
const tokenGroups = tokenTypes.map(
  (type) =>
    ({
      id: `group-${type}`,
      name: type,
      isRoot: true,
      path: [],
      parentGroupId: null,
      tokenType: type,
      childrenIds: [],
      tokenIds: []
    }) as unknown as TokenGroup
)

const token = (id: string, tokenType: TokenType, value: unknown): Token =>
  ({
    id,
    idInVersion: id,
    name: id,
    description: "",
    tokenType,
    parentGroupId: `group-${tokenType}`,
    value,
    origin: null,
    properties: [],
    propertyValues: {}
  }) as unknown as Token
const colorValue = ({
  r,
  g,
  b,
  referencedTokenId = null,
  opacity = 1
}: {
  r: number
  g: number
  b: number
  referencedTokenId?: string | null
  opacity?: number
}): ColorTokenValue => ({
  color: { r, g, b, referencedTokenId: null },
  opacity: { measure: opacity, unit: Unit.raw, referencedTokenId: null },
  referencedTokenId
})
const color = ({ id, ...value }: { id: string; r: number; g: number; b: number; referencedTokenId?: string | null }) =>
  token(id, TokenType.color, colorValue(value))
const shadow = ({
  id,
  y,
  layerColor,
  referencedTokenId = null
}: {
  id: string
  y: number
  layerColor: ColorTokenValue
  referencedTokenId?: string | null
}) =>
  token(id, TokenType.shadow, [
    { color: layerColor, x: 0, y, radius: 8, spread: 0, opacity: null, type: ShadowType.drop, referencedTokenId }
  ])
const fontFamily = ({ id, text }: { id: string; text: string }) =>
  token(id, TokenType.fontFamily, { text, referencedTokenId: null })
const typography = ({ id, fontSizeId, fontFamilyId }: { id: string; fontSizeId: string; fontFamilyId: string }) =>
  token(id, TokenType.typography, {
    fontFamily: { text: "Inter", referencedTokenId: fontFamilyId },
    fontWeight: { text: "400", referencedTokenId: null },
    fontSize: { measure: 16, unit: Unit.pixels, referencedTokenId: fontSizeId },
    textCase: { value: TextCase.upper, referencedTokenId: "case-upper" },
    letterSpacing: { measure: 0, unit: Unit.pixels, referencedTokenId: null },
    lineHeight: { measure: 1.5, unit: Unit.raw, referencedTokenId: null },
    referencedTokenId: null
  })
const curve = ({
  id,
  x1,
  y1,
  x2,
  y2,
  referencedTokenId = null
}: {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  referencedTokenId?: string | null
}) => token(id, EASING_TOKEN_TYPE, { type: "CubicBezier", x1, y1, x2, y2, referencedTokenId })
const hold = (id: string) => token(id, EASING_TOKEN_TYPE, { type: "Hold", referencedTokenId: null })

const captionValue = (typography({ id: "caption", fontSizeId: "body-size", fontFamilyId: "body-font" }) as AnyToken)
  .value
const brand = color({ id: "brand", r: 0, g: 0, b: 255 })
const brandDark = color({ id: "brand", r: 255, g: 255, b: 0 })
const tokensWithDarkValues = {
  base: [
    brand,
    color({ id: "primary", r: 17, g: 17, b: 17 }),
    color({ id: "scrim", r: 0, g: 0, b: 0, referencedTokenId: "brand" }),
    color({ id: "accent", r: 0, g: 0, b: 255, referencedTokenId: "brand" }),
    color({ id: "accent-deep", r: 0, g: 0, b: 255, referencedTokenId: "accent" }),
    token("faded", TokenType.color, {
      ...colorValue({ r: 0, g: 0, b: 255 }),
      color: { r: 0, g: 0, b: 255, referencedTokenId: "brand" },
      opacity: { measure: 0.5, unit: Unit.raw, referencedTokenId: null }
    }),
    color({ id: "ink", r: 0, g: 0, b: 0 }),
    shadow({ id: "card", y: 2, layerColor: colorValue({ r: 255, g: 0, b: 0 }) }),
    shadow({ id: "card-alias", y: 2, layerColor: colorValue({ r: 255, g: 0, b: 0 }), referencedTokenId: "card" }),
    shadow({ id: "tint", y: 2, layerColor: colorValue({ r: 0, g: 0, b: 255, referencedTokenId: "brand" }) }),
    shadow({ id: "plain", y: 2, layerColor: colorValue({ r: 0, g: 0, b: 0 }) }),
    fontFamily({ id: "body-font", text: "Inter" }),
    token("body-size", TokenType.fontSize, { measure: 16, unit: Unit.pixels, referencedTokenId: null }),
    token("case-upper", TokenType.textCase, { value: TextCase.upper, referencedTokenId: null }),
    typography({ id: "body", fontSizeId: "body-size", fontFamilyId: "body-font" }),
    token("caption", TokenType.typography, { ...captionValue, lineHeight: null }),
    token("label", TokenType.typography, captionValue),
    curve({ id: "fast", x1: 0.25000001, y1: 0.1, x2: 0.25, y2: 1 }),
    curve({ id: "back", x1: 0.68, y1: -0.55, x2: 0.265, y2: 1.55 }),
    hold("hold"),
    curve({ id: "fast-alias", x1: 0.25, y1: 0.1, x2: 0.25, y2: 1, referencedTokenId: "fast" }),
    curve({ id: "snap", x1: 0.4, y1: 0, x2: 0.2, y2: 1 }),
    curve({ id: "Ease in", x1: 0.1, y1: 0.2, x2: 0.3, y2: 0.4 }),
    curve({ id: "Linear", x1: 0.2, y1: 0.3, x2: 0.4, y2: 0.5 })
  ],
  dark: {
    brand: brandDark,
    primary: color({ id: "primary", r: 238, g: 238, b: 238 }),
    scrim: color({ id: "scrim", r: 0, g: 0, b: 0, referencedTokenId: "ink" }),
    card: shadow({ id: "card", y: 12, layerColor: colorValue({ r: 0, g: 255, b: 0 }) }),
    "body-font": fontFamily({ id: "body-font", text: "Georgia" }),
    caption: token("caption", TokenType.typography, {
      ...captionValue,
      lineHeight: { measure: 2, unit: Unit.raw, referencedTokenId: null }
    }),
    label: token("label", TokenType.typography, { ...captionValue, lineHeight: null }),
    fast: curve({ id: "fast", x1: 0, y1: 0, x2: 1, y2: 1 }),
    snap: hold("snap")
  } as Record<string, Token>
}
const baseTokens = tokensWithDarkValues.base
const darkTokens = baseTokens.map((t) => tokensWithDarkValues.dark[t.id] ?? t)
const darkTheme = {
  id: "dark",
  name: "Dark",
  codeName: "dark",
  overriddenTokens: Object.values(tokensWithDarkValues.dark)
} as unknown as TokenTheme
const themedShadowIds = new Set(["card"])

async function compiledCss(files: Array<string>, candidates: Array<string>): Promise<string> {
  const compiler = await compile(files.join("\n"), {
    loadStylesheet: async (id: string, dir: string) => ({
      path: id,
      base: dir,
      content: readFileSync(require.resolve("tailwindcss/index.css"), "utf8")
    })
  })
  return compiler.build(candidates)
}

async function singleFileCss(candidates: Array<string>): Promise<string> {
  const base = styleOutputFile(baseTokens, tokenGroups, themedShadowIds)!.content
  const dark = styleOutputFile(darkTokens, tokenGroups, themedShadowIds, "dark", [darkTheme])!.content
  return compiledCss([base, dark], candidates)
}

/** Custom properties of every innermost block whose selector matches */
function declarations(css: string, selector: (selectorText: string) => boolean): Map<string, string> {
  const result = new Map<string, string>()
  for (const [, selectorText, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector(selectorText.trim())) continue
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) result.set(name, value.trim())
  }
  return result
}

type Scope = { declarations: Map<string, string>; parent?: Scope }

/** The computed value of a custom property: a var() resolves in the scope that declares it, as in CSS */
function computed(name: string, scope: Scope): string | undefined {
  const value = scope.declarations.get(name)
  if (value !== undefined) return resolve(value, scope)
  return scope.parent ? computed(name, scope.parent) : undefined
}

function resolve(value: string, scope: Scope): string {
  const start = value.indexOf("var(")
  if (start === -1) return value
  let depth = 0
  let end = start + 4
  for (; end < value.length; end++) {
    if (value[end] === "(") depth++
    if (value[end] === ")" && depth-- === 0) break
  }
  const inner = value.slice(start + 4, end)
  const comma = inner.indexOf(",")
  const name = (comma === -1 ? inner : inner.slice(0, comma)).trim()
  const replacement = computed(name, scope) ?? (comma === -1 ? "" : inner.slice(comma + 1).trim())
  return resolve(value.slice(0, start) + replacement + value.slice(end + 1), scope)
}

/** What a property of a class computes to on an element inside the theme selector, or outside it */
function computedValue(css: string, selector: string, property: string, isInDark = true): string {
  const root: Scope = { declarations: declarations(css, (s) => s.startsWith(":root")) }
  const element = isInDark ? { declarations: declarations(css, (s) => s === ".theme-dark"), parent: root } : root
  const declarationPattern = new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+);`)
  // Tailwind writes its own `.ease-linear` rule before the rule that uses `var(--ease-linear)`, and the later rule wins
  const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .reverse()
    .find(([, selectorText, body]) => selectorText.trim() === selector && declarationPattern.test(body))
  expect(rule).toBeDefined()
  const ruleScope: Scope = { declarations: declarations(rule![0], () => true), parent: element }
  const declaration = rule![2].match(declarationPattern)
  return resolve(declaration![1].trim(), ruleScope)
}

describe("Tailwind classes follow a token's theme value", () => {
  test("a shadow that Dark overrides shows its Dark offsets and color", async () => {
    const css = await singleFileCss(["shadow-card"])
    expect(computedValue(css, ".shadow-card", "--tw-shadow")).toMatch(/^0px 12px 8px 0px /)
    expect(computedValue(css, ".shadow-card", "--tw-shadow", false)).toMatch(/^0px 2px 8px 0px /)
  })

  test("a shadow that references a shadow that Dark overrides shows the Dark value", async () => {
    const css = await singleFileCss(["shadow-card-alias"])
    expect(computedValue(css, ".shadow-card-alias", "--tw-shadow")).toMatch(/^0px 12px 8px 0px /)
  })

  test("var(--shadow-card) read inside .theme-dark shows the Dark value", async () => {
    const css = await singleFileCss(["shadow-card"])
    const page = `${css}\n.page { box-shadow: var(--shadow-card); }`
    expect(computedValue(page, ".page", "box-shadow")).toMatch(/^0px 12px 8px 0px /)
  })

  test("a shadow whose layer reads a Dark color follows it", async () => {
    const css = await singleFileCss(["shadow-tint", "bg-brand"])
    expect(computedValue(css, ".shadow-tint", "--tw-shadow")).toContain(
      computedValue(css, ".bg-brand", "background-color")
    )
    expect(computedValue(css, ".shadow-tint", "--tw-shadow")).not.toBe(
      computedValue(css, ".shadow-tint", "--tw-shadow", false)
    )
  })

  test("a shadow that no theme overrides keeps Tailwind's color and opacity modifiers", async () => {
    const css = await singleFileCss(["shadow-plain"])
    expect(computedValue(css, ".shadow-plain", "--tw-shadow")).not.toContain("var(")
    expect(css).toMatch(/\.shadow-plain\s*\{[^}]*var\(--tw-shadow-color,/)
  })

  test("a color that Dark overrides shows its Dark value", async () => {
    const css = await singleFileCss(["bg-primary"])
    expect(computedValue(css, ".bg-primary", "background-color")).not.toBe(
      computedValue(css, ".bg-primary", "background-color", false)
    )
  })

  test("a color whose base value is a reference and that Dark points elsewhere shows the Dark target", async () => {
    const css = await singleFileCss(["bg-scrim", "bg-ink"])
    expect(computedValue(css, ".bg-scrim", "background-color")).toBe(computedValue(css, ".bg-ink", "background-color"))
  })

  test("an alias of a color that Dark overrides shows the Dark value", async () => {
    const css = await singleFileCss(["bg-accent", "bg-brand"])
    expect(computedValue(css, ".bg-accent", "background-color")).toBe(
      computedValue(css, ".bg-brand", "background-color")
    )
    expect(computedValue(css, ".bg-accent", "background-color")).not.toBe(
      computedValue(css, ".bg-accent", "background-color", false)
    )
  })

  test("an alias two steps from a Dark color shows the Dark value", async () => {
    const css = await singleFileCss(["bg-accent-deep", "bg-brand"])
    expect(computedValue(css, ".bg-accent-deep", "background-color")).toBe(
      computedValue(css, ".bg-brand", "background-color")
    )
  })

  test("a color with its own opacity over a Dark color shows the Dark color", async () => {
    const css = await singleFileCss(["bg-faded"])
    expect(computedValue(css, ".bg-faded", "background-color")).not.toBe(
      computedValue(css, ".bg-faded", "background-color", false)
    )
  })

  test("a typography class shows the Dark font family", async () => {
    const css = await singleFileCss(["body"])
    expect(computedValue(css, ".body", "font-family")).toContain("Georgia")
    expect(computedValue(css, ".body", "font-family", false)).toContain("Inter")
  })

  test("a typography class whose text case references a text-case token shows uppercase", async () => {
    const css = await singleFileCss(["body"])
    expect(computedValue(css, ".body", "text-transform", false)).toBe("uppercase")
    expect(computedValue(css, ".body", "text-transform")).toBe("uppercase")
  })

  test("a typography class shows the Dark line height when only Dark sets one", async () => {
    const css = await singleFileCss(["caption"])
    expect(computedValue(css, ".caption", "line-height")).toBe("2")
    expect(computedValue(css, ".caption", "line-height", false)).toBe("normal")
  })

  test("a typography class shows normal line height when Dark sets it to auto", async () => {
    const css = await singleFileCss(["label"])
    expect(computedValue(css, ".label", "line-height")).toBe("normal")
    expect(computedValue(css, ".label", "line-height", false)).toBe("1.5")
  })

  test("a Dark file writes no typography classes", () => {
    expect(styleOutputFile(darkTokens, tokenGroups, themedShadowIds, "dark", [darkTheme])!.content).not.toContain(
      "@layer components"
    )
  })

  test("with a global prefix, a color class, an alias, a themed shadow and a typography class show their Dark values", async () => {
    mockConfig.globalPrefix = "tw"
    const css = await singleFileCss(["tw:bg-primary", "tw:bg-accent", "tw:bg-brand", "tw:shadow-card", "body"])
    expect(computedValue(css, ".tw\\:bg-primary", "background-color")).not.toBe(
      computedValue(css, ".tw\\:bg-primary", "background-color", false)
    )
    expect(computedValue(css, ".tw\\:bg-accent", "background-color")).toBe(
      computedValue(css, ".tw\\:bg-brand", "background-color")
    )
    expect(computedValue(css, ".tw\\:shadow-card", "--tw-shadow")).toMatch(/^0px 12px 8px 0px /)
    expect(computedValue(css, ".body", "font-family")).toContain("Georgia")
  })

  test("a typed @theme inline selector is kept", () => {
    mockConfig.cssSelector = "@theme inline"
    expect(styleOutputFile(baseTokens, tokenGroups, themedShadowIds)!.content).toContain("@theme inline {")
  })

  test("separate files: the index imports a Dark typography file that holds only tokens reading a themed font size", () => {
    mockConfig.fileStructure = "separateByType"
    mockConfig.generateIndexFile = true
    const sizeTheme = {
      id: "dark",
      name: "Dark",
      codeName: "dark",
      overriddenTokens: [
        token("body-size", TokenType.fontSize, { measure: 18, unit: Unit.pixels, referencedTokenId: null })
      ]
    } as unknown as TokenTheme
    const sizeDarkTokens = baseTokens.map((t) => (t.id === "body-size" ? sizeTheme.overriddenTokens[0] : t))
    const files = generateStyleFiles(sizeDarkTokens, tokenGroups, new Set(), "dark", [sizeTheme])
    expect(files.map((file) => file.name)).toContain("tailwind.typography.css")
    expect(indexOutputFile(baseTokens, [sizeTheme])!.content).toContain("./dark/tailwind.typography.css")
  })

  test("separate files: a merged theme index imports only the type files that the merged theme writes", () => {
    mockConfig.fileStructure = "separateByType"
    mockConfig.generateIndexFile = true
    const index = indexOutputFile(baseTokens, ["themed"], [darkTheme])!.content
    expect(index).toContain("./themed/tailwind.shadow.css")
    expect(index).not.toContain("./themed/tailwind.font-size.css")
  })

  test("mergedTheme writes the tokens that reference a token of either theme", () => {
    const secondTheme = {
      id: "contrast",
      name: "Contrast",
      codeName: "contrast",
      overriddenTokens: [brandDark]
    } as unknown as TokenTheme
    const firstTheme = {
      id: "dark",
      name: "Dark",
      codeName: "dark",
      overriddenTokens: [tokensWithDarkValues.dark.card]
    } as unknown as TokenTheme
    const merged = baseTokens.map((t) =>
      t.id === "brand" ? brandDark : t.id === "card" ? tokensWithDarkValues.dark.card : t
    )
    const content = styleOutputFile(merged, tokenGroups, new Set(), "themed", [firstTheme, secondTheme])!.content
    expect(content).toContain("--color-accent:")
    expect(content).toContain("--shadow-card-alias:")
  })
})

describe("Easing classes", () => {
  test("a curve, a Back curve and a Hold token apply their values", async () => {
    const css = await singleFileCss(["ease-fast", "ease-back", "ease-hold"])
    expect(computedValue(css, ".ease-fast", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)"
    )
    expect(computedValue(css, ".ease-back", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.68, -0.55, 0.265, 1.55)"
    )
    expect(computedValue(css, ".ease-hold", "transition-timing-function", false)).toBe("steps(1, end)")
  })

  test("Dark changes one curve and flips another to Hold", async () => {
    const css = await singleFileCss(["ease-fast", "ease-snap"])
    expect(computedValue(css, ".ease-fast", "transition-timing-function")).toBe("cubic-bezier(0, 0, 1, 1)")
    expect(computedValue(css, ".ease-snap", "transition-timing-function")).toBe("steps(1, end)")
    expect(computedValue(css, ".ease-snap", "transition-timing-function", false)).toBe("cubic-bezier(0.4, 0, 0.2, 1)")
  })

  test("an alias stays a reference and follows its target in Dark", async () => {
    const base = styleOutputFile(baseTokens, tokenGroups, new Set())!.content
    expect(base).toContain("--ease-fast-alias: var(--ease-fast);")
    const css = await singleFileCss(["ease-fast-alias"])
    expect(computedValue(css, ".ease-fast-alias", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)"
    )
    expect(computedValue(css, ".ease-fast-alias", "transition-timing-function")).toBe("cubic-bezier(0, 0, 1, 1)")
  })

  test("with references off, an alias holds the curve", () => {
    mockConfig.useReferences = false
    const base = styleOutputFile(baseTokens, tokenGroups, new Set())!.content
    expect(base).toContain("--ease-fast-alias: cubic-bezier(0.25, 0.1, 0.25, 1);")
  })

  test("with a global prefix, an alias reads the prefixed variable and follows Dark", async () => {
    mockConfig.globalPrefix = "tw"
    expect(styleOutputFile(baseTokens, tokenGroups, new Set())!.content).toContain(
      "--ease-fast-alias: var(--tw-ease-fast);"
    )
    const css = await singleFileCss(["tw:ease-fast-alias"])
    expect(computedValue(css, ".tw\\:ease-fast-alias", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)"
    )
    expect(computedValue(css, ".tw\\:ease-fast-alias", "transition-timing-function")).toBe("cubic-bezier(0, 0, 1, 1)")
  })

  test('a root token named "Ease in" replaces Tailwind\'s ease-in', async () => {
    const css = await singleFileCss(["ease-in"])
    expect(computedValue(css, ".ease-in", "transition-timing-function", false)).toBe("cubic-bezier(0.1, 0.2, 0.3, 0.4)")
  })

  test("a token named Linear wins over Tailwind's own ease-linear", async () => {
    const css = await singleFileCss(["ease-linear"])
    expect(computedValue(css, ".ease-linear", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.2, 0.3, 0.4, 0.5)"
    )
  })

  test("Disable easing styles removes Tailwind's ease-out and keeps the tokens' classes", async () => {
    mockConfig.disableEaseDefaults = true
    const css = await singleFileCss(["ease-out", "ease-fast"])
    expect(css).not.toContain(".ease-out")
    expect(computedValue(css, ".ease-fast", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)"
    )
  })

  test("with the :root selector, Disable easing styles still removes Tailwind's ease-out", async () => {
    mockConfig.cssSelector = ":root"
    mockConfig.disableEaseDefaults = true
    const css = await singleFileCss(["ease-out"])
    expect(css).not.toContain(".ease-out")
  })

  test("separate files with the :root selector: reset.css puts the reset in @theme", () => {
    mockConfig.cssSelector = ":root"
    mockConfig.fileStructure = "separateByType"
    mockConfig.disableEaseDefaults = true
    expect(resetOutputFile()!.content).toMatch(/^@theme \{[^}]*--ease-\*: initial;/m)
  })

  test("a theme file writes no reset when the base file holds it", () => {
    mockConfig.disableEaseDefaults = true
    const dark = styleOutputFile(darkTokens, tokenGroups, themedShadowIds, "dark", [darkTheme])!.content
    expect(dark).not.toContain("initial;")
  })

  test("without base values, the theme file puts the reset in @theme", () => {
    mockConfig.exportBaseValues = false
    mockConfig.disableEaseDefaults = true
    const dark = styleOutputFile(darkTokens, tokenGroups, themedShadowIds, "dark", [darkTheme])!.content
    expect(dark).toMatch(/^@theme \{[^}]*--ease-\*: initial;/m)
  })

  test("separate files: through the index, Disable easing styles removes Tailwind's ease-out and keeps the tokens' classes", async () => {
    mockConfig.fileStructure = "separateByType"
    mockConfig.generateIndexFile = true
    mockConfig.disableEaseDefaults = true
    const files = new Map(
      [...generateStyleFiles(baseTokens, tokenGroups, new Set()), resetOutputFile()!].map((file) => [
        file.name,
        file.content
      ])
    )
    const compiler = await compile(indexOutputFile(baseTokens)!.content, {
      loadStylesheet: async (id: string, dir: string) => ({
        path: id,
        base: dir,
        content:
          id === "tailwindcss"
            ? readFileSync(require.resolve("tailwindcss/index.css"), "utf8")
            : files.get(id.split("/").pop()!)!
      })
    })
    const css = compiler.build(["ease-out", "ease-fast"])
    expect(css).not.toContain(".ease-out")
    expect(computedValue(css, ".ease-fast", "transition-timing-function", false)).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)"
    )
  })

  test("separate files: Disable easing styles writes the Easing reset into reset.css, which the index imports", () => {
    mockConfig.fileStructure = "separateByType"
    mockConfig.generateIndexFile = true
    mockConfig.disableEaseDefaults = true
    expect(resetOutputFile()!.content).toContain("--ease-*: initial;")
    expect(indexOutputFile(baseTokens, [darkTheme])!.content).toContain("./reset.css")
  })

  test("separate files: Easing tokens go to tailwind.easing.css, which the index imports", () => {
    mockConfig.fileStructure = "separateByType"
    mockConfig.generateIndexFile = true
    expect(generateStyleFiles(baseTokens, tokenGroups, new Set()).map((file) => file.name)).toContain(
      "tailwind.easing.css"
    )
    const darkFiles = generateStyleFiles(darkTokens, tokenGroups, new Set(), "dark", [darkTheme])
    expect(darkFiles.map((file) => file.name)).toContain("tailwind.easing.css")
    const index = indexOutputFile(baseTokens, [darkTheme])!.content
    expect(index).toContain("./base/tailwind.easing.css")
    expect(index).toContain("./dark/tailwind.easing.css")
  })
})
