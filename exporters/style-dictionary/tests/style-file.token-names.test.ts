import { describe, test, expect, beforeEach } from "@jest/globals"
import { Token, TokenTheme, TokenType, ShadowType, Unit } from "@supernovaio/sdk-exporters"
import { StringCase, ColorFormat, EASING_TOKEN_TYPE, EasingTokenValue } from "@supernovaio/export-utils"
import { ExporterConfiguration, FileStructure, ThemeExportStyle, TokenNameStructure, TokenSortOrder } from "../config"
import { DEFAULT_TOKEN_PREFIXES } from "../src/constants/defaults"

const baseConfig: ExporterConfiguration = {
  showGeneratedFileDisclaimer: false,
  disclaimer: "",
  generateEmptyFiles: false,
  showDescriptions: false,
  useReferences: true,
  tokenNameStyle: StringCase.kebabCase,
  colorFormat: ColorFormat.smartHashHex,
  colorPrecision: 3,
  indent: 2,
  tokenPrefixes: DEFAULT_TOKEN_PREFIXES,
  styleFileNames: {} as any,
  baseStyleFilePath: "./base",
  exportThemesAs: ThemeExportStyle.SeparateFiles,
  exportOnlyThemedTokens: false,
  exportBaseValues: true,
  forceRemUnit: false,
  remBase: 16,
  customizeStyleFileNames: false,
  customizeTokenPrefixes: false,
  globalNamePrefix: "",
  tokenSortOrder: TokenSortOrder.Default,
  tokenNameStructure: TokenNameStructure.NameOnly,
  useTokenTypePrefixes: true,
  fileStructure: FileStructure.SeparateByType
}

const mockConfig = { ...baseConfig }

jest.mock("../src/index", () => ({
  get exportConfiguration() {
    return mockConfig
  }
}))

const { styleOutputFile, combinedStyleOutputFile, nameBaseTokens } =
  require("../src/files/style-file") as typeof import("../src/files/style-file")

const collections = [
  { persistentId: "collection-a", name: "A" },
  { persistentId: "collection-b", name: "B" }
] as any

type FileOptions = { baseTokens?: Array<Token>; themePath?: string; theme?: TokenTheme }

const typeFile = (type: TokenType | typeof EASING_TOKEN_TYPE, tokens: Array<Token>, options: FileOptions = {}) => {
  nameBaseTokens(options.baseTokens ?? tokens, collections)
  return JSON.parse(
    styleOutputFile(type as TokenType, tokens, [], options.themePath, options.theme, collections)!.content
  )
}

const singleFile = (tokens: Array<Token>) => {
  nameBaseTokens(tokens, collections)
  return JSON.parse(combinedStyleOutputFile(tokens, [], "", undefined, collections)!.content)
}

const bothSortOrders = (exportFile: () => any) => {
  mockConfig.tokenSortOrder = TokenSortOrder.Default
  const byDefault = exportFile()
  mockConfig.tokenSortOrder = TokenSortOrder.Alphabetical
  const alphabetical = exportFile()
  expect(alphabetical).toEqual(byDefault)
  return byDefault
}

const useConfig = (overrides: Partial<ExporterConfiguration>) => {
  Object.assign(mockConfig, baseConfig, overrides)
}

const token = <T extends Token>(
  id: string,
  tokenType: TokenType | typeof EASING_TOKEN_TYPE,
  path: Array<string>,
  name: string,
  value: unknown,
  collectionId?: string
): T =>
  ({
    id,
    idInVersion: id,
    name,
    description: "",
    tokenType,
    tokenPath: path,
    parentGroupId: `group-${path.join("-")}`,
    collectionId,
    value,
    origin: null,
    properties: [],
    propertyValues: {}
  }) as unknown as T

const curve = (x1: number, y1: number, x2: number, y2: number): EasingTokenValue => ({
  type: "CubicBezier",
  x1,
  y1,
  x2,
  y2,
  referencedTokenId: null
})
const easingAlias = (refId: string): EasingTokenValue => ({ ...curve(0, 0, 1, 1), referencedTokenId: refId })
const easing = (id: string, path: Array<string>, name: string, value: EasingTokenValue) =>
  token(id, EASING_TOKEN_TYPE, path, name, value)

const colorValue = (red: number, referencedTokenId: string | null = null) => ({
  color: { r: red, g: 0, b: 0, referencedTokenId: null },
  opacity: { measure: 1, unit: Unit.raw, referencedTokenId: null },
  referencedTokenId
})
const color = (
  id: string,
  path: Array<string>,
  name: string,
  red: number,
  options: { ref?: string; collectionId?: string } = {}
) => token(id, TokenType.color, path, name, colorValue(red, options.ref ?? null), options.collectionId)

const shadow = (id: string, name: string, colorRef: Token) =>
  token(id, TokenType.shadow, [], name, [
    {
      color: { ...colorValue(0), referencedTokenId: colorRef.id },
      x: 0,
      y: 2,
      radius: 4,
      spread: 0,
      opacity: null,
      type: ShadowType.drop,
      referencedTokenId: null
    }
  ])

const dimension = (id: string, tokenType: TokenType, path: Array<string>, name: string, measure: number, ref?: Token) =>
  token(id, tokenType, path, name, { measure, unit: Unit.pixels, referencedTokenId: ref?.id ?? null })

const typography = (id: string, path: Array<string>, name: string, refs: { fontSize?: Token; lineHeight?: Token }) =>
  token(id, TokenType.typography, path, name, {
    fontFamily: { text: "Arial", referencedTokenId: null },
    fontWeight: { text: "400", referencedTokenId: null },
    fontSize: { measure: 16, unit: Unit.pixels, referencedTokenId: refs.fontSize?.id ?? null },
    textDecoration: { value: "None", referencedTokenId: null },
    textCase: { value: "Original", referencedTokenId: null },
    letterSpacing: { measure: 0, unit: Unit.pixels, referencedTokenId: null },
    lineHeight: { measure: 20, unit: Unit.pixels, referencedTokenId: refs.lineHeight?.id ?? null },
    paragraphIndent: { measure: 0, unit: Unit.pixels, referencedTokenId: null },
    paragraphSpacing: { measure: 0, unit: Unit.pixels, referencedTokenId: null },
    referencedTokenId: null
  })

const values = (group: Record<string, { value: unknown }>) =>
  Object.fromEntries(Object.entries(group).map(([key, entry]) => [key, entry.value]))

const easeOut = easing("ease-out", ["preset"], "ease-out", curve(0, 0, 0.58, 1))
const easeStandard = easing("ease-standard", [], "ease-standard", curve(0.42, 0, 0.58, 1))
const localAliasToPreset = easing("local-alias-to-preset", ["local"], "alias-to-preset", easingAlias("ease-out"))
const aliasChain = easing("alias-chain", ["local"], "alias-chain-2-levels", easingAlias("local-alias-to-preset"))
const remoteAliasToPreset = easing(
  "remote-alias-to-preset",
  ["remote"],
  "alias-to-preset",
  easingAlias("ease-standard")
)
const ticketTokens = [easeOut, easeStandard, localAliasToPreset, aliasChain, remoteAliasToPreset]
const ticketKeys = {
  "ease-out": [0, 0, 0.58, 1],
  "ease-standard": [0.42, 0, 0.58, 1],
  "alias-to-preset": "{easing.ease-out}",
  "alias-chain-2-levels": "{easing.alias-to-preset}",
  "alias-to-preset_1": "{easing.ease-standard}"
}

describe("Token name only: tokens that share a name", () => {
  beforeEach(() => useConfig({}))

  test("alphabetical sorting exports every token under the keys of default sorting", () => {
    const exported = bothSortOrders(() => typeFile(EASING_TOKEN_TYPE, ticketTokens).easing)
    expect(values(exported)).toEqual(ticketKeys)
  })

  test("the easing section of a single combined file has the same keys as the separate easing file", () => {
    useConfig({ fileStructure: FileStructure.SingleFile })
    const exported = bothSortOrders(() => singleFile(ticketTokens).easing)
    expect(values(exported)).toEqual(ticketKeys)
  })

  test("an alias listed before its target keeps the other token on the plain key and adds the lost one", () => {
    const exported = bothSortOrders(
      () =>
        typeFile(EASING_TOKEN_TYPE, [easeOut, easeStandard, aliasChain, localAliasToPreset, remoteAliasToPreset]).easing
    )
    expect(values(exported)).toEqual({
      ...ticketKeys,
      "alias-to-preset": "{easing.ease-standard}",
      "alias-to-preset_1": "{easing.ease-out}",
      "alias-chain-2-levels": "{easing.alias-to-preset_1}"
    })
  })

  test("aliases listed before both targets point to their own keys", () => {
    const remoteChain = easing("remote-chain", ["remote"], "remote-chain", easingAlias("remote-alias-to-preset"))
    const exported = bothSortOrders(
      () =>
        typeFile(EASING_TOKEN_TYPE, [
          easeOut,
          easeStandard,
          aliasChain,
          remoteChain,
          localAliasToPreset,
          remoteAliasToPreset
        ]).easing
    )
    expect(values(exported)).toEqual({
      ...ticketKeys,
      "alias-to-preset": "{easing.ease-standard}",
      "alias-to-preset_1": "{easing.ease-out}",
      "alias-chain-2-levels": "{easing.alias-to-preset_1}",
      "remote-chain": "{easing.alias-to-preset}"
    })
  })

  test("three tokens with one name: an alias to the second, listed first, keeps the second on the plain key", () => {
    const xs = ["a", "b", "c"].map((group, index) => easing(`x-${group}`, [group], "x", curve(index, 0, 1, 1)))
    const toB = easing("to-b", [], "to-b", easingAlias("x-b"))
    const exported = bothSortOrders(() => typeFile(EASING_TOKEN_TYPE, [toB, ...xs]).easing)
    expect(values(exported)).toEqual({
      "to-b": "{easing.x}",
      x: [1, 0, 1, 1],
      x_1: [2, 0, 1, 1],
      x_2: [0, 0, 1, 1]
    })
  })

  test("alphabetical sorting writes the key without a suffix before its _1", () => {
    useConfig({ tokenSortOrder: TokenSortOrder.Alphabetical })
    const keys = Object.keys(
      typeFile(EASING_TOKEN_TYPE, [easeOut, easeStandard, aliasChain, localAliasToPreset, remoteAliasToPreset]).easing
    )
    expect(keys.filter((key) => key.startsWith("alias-to-preset"))).toEqual(["alias-to-preset", "alias-to-preset_1"])
  })

  test("alphabetical sorting writes _2 before _10", () => {
    useConfig({ tokenSortOrder: TokenSortOrder.Alphabetical })
    const colors = Array.from({ length: 11 }, (_, index) => color(`c${index}`, [`g${index}`], "primary", index + 1))
    expect(Object.keys(typeFile(TokenType.color, colors).color)).toEqual([
      "primary",
      ...Array.from({ length: 10 }, (_, index) => `primary_${index + 1}`)
    ])
  })

  test("alphabetical sorting keeps the plain key on the token listed first", () => {
    useConfig({ tokenSortOrder: TokenSortOrder.Alphabetical })
    const remotePrimary = color("remote-primary", ["remote"], "primary", 1)
    const localPrimary = color("local-primary", ["local"], "primary", 2)
    expect(values(typeFile(TokenType.color, [remotePrimary, localPrimary]).color)).toEqual({
      primary: "#010000",
      primary_1: "#020000"
    })
  })
})

describe("Theme files use the keys of the base file", () => {
  beforeEach(() => useConfig({ exportOnlyThemedTokens: true }))

  const darkWith = (override: Token) => ({
    theme: { overriddenTokens: [override] } as unknown as TokenTheme,
    tokens: ticketTokens.map((base) => (base.id === override.id ? override : base))
  })

  test("only the token with the _1 key is themed", () => {
    const darkRemote = easing("remote-alias-to-preset", ["remote"], "alias-to-preset", easingAlias("ease-out"))
    const { theme, tokens } = darkWith(darkRemote)
    const themed = bothSortOrders(
      () => typeFile(EASING_TOKEN_TYPE, tokens, { baseTokens: ticketTokens, themePath: "dark", theme }).easing
    )
    expect(values(themed)).toEqual({ "alias-to-preset_1": "{easing.ease-out}" })
  })

  test("only the token with the plain key is themed", () => {
    const darkLocal = easing("local-alias-to-preset", ["local"], "alias-to-preset", easingAlias("ease-standard"))
    const { theme, tokens } = darkWith(darkLocal)
    const themed = bothSortOrders(
      () => typeFile(EASING_TOKEN_TYPE, tokens, { baseTokens: ticketTokens, themePath: "dark", theme }).easing
    )
    expect(values(themed)).toEqual({ "alias-to-preset": "{easing.ease-standard}" })
  })

  test("a merged theme file puts the override under the _1 key", () => {
    useConfig({ exportOnlyThemedTokens: true, exportThemesAs: ThemeExportStyle.MergedTheme })
    const darkRemote = easing("remote-alias-to-preset", ["remote"], "alias-to-preset", easingAlias("ease-out"))
    const { theme, tokens } = darkWith(darkRemote)
    const themed = typeFile(EASING_TOKEN_TYPE, tokens, { baseTokens: ticketTokens, themePath: "themed", theme }).easing
    expect(values(themed)).toEqual({ "alias-to-preset_1": "{easing.ease-out}" })
  })

  test("a theme that points an alias at the other token keeps the base keys", () => {
    const darkChain = easing("alias-chain", ["local"], "alias-chain-2-levels", easingAlias("remote-alias-to-preset"))
    const { theme, tokens } = darkWith(darkChain)
    const expected = { ...ticketKeys, "alias-chain-2-levels": "{easing.alias-to-preset_1}" }

    useConfig({})
    const separate = bothSortOrders(
      () => typeFile(EASING_TOKEN_TYPE, tokens, { baseTokens: ticketTokens, themePath: "dark", theme }).easing
    )
    expect(values(separate)).toEqual(expected)

    useConfig({ exportThemesAs: ThemeExportStyle.ApplyDirectly })
    const appliedDirectly = bothSortOrders(
      () => typeFile(EASING_TOKEN_TYPE, tokens, { baseTokens: ticketTokens }).easing
    )
    expect(values(appliedDirectly)).toEqual(expected)
    const light = bothSortOrders(() => typeFile(EASING_TOKEN_TYPE, ticketTokens).easing)
    expect(values(light)).toEqual(ticketKeys)
  })
})

describe("References to another token type", () => {
  beforeEach(() => useConfig({}))

  const localBrand = color("local-brand", ["local"], "brand", 255)
  const remoteBrand = color("remote-brand", ["remote"], "brand", 1)

  test("a shadow points to the suffixed color key", () => {
    const card = shadow("card", "card", remoteBrand)
    const all = [localBrand, remoteBrand, card]
    expect(Object.keys(typeFile(TokenType.color, all).color)).toEqual(["brand", "brand_1"])
    expect(typeFile(TokenType.shadow, all).shadow.card.value).toContain("{color.brand_1}")

    useConfig({ useTokenTypePrefixes: false })
    expect(typeFile(TokenType.shadow, all).card.value).toContain("{brand_1}")
  })

  const primaryA = color("primary-a", ["brand"], "primary", 1, { collectionId: "collection-a" })
  const primaryB = color("primary-b", ["brand"], "primary", 2, { collectionId: "collection-b" })
  const cardToB = shadow("card", "card", primaryB)

  test.each([
    ["listed first", FileStructure.SeparateByType, [cardToB, primaryA, primaryB], "#010000", "{color.brand.primary_1}"],
    ["listed first", FileStructure.SingleFile, [cardToB, primaryA, primaryB], "#020000", "{color.brand.primary}"],
    ["listed last", FileStructure.SeparateByType, [primaryA, primaryB, cardToB], "#010000", "{color.brand.primary_1}"],
    ["listed last", FileStructure.SingleFile, [primaryA, primaryB, cardToB], "#010000", "{color.brand.primary_1}"]
  ])(
    "a shadow %s with file structure %s points to the second of two colors brand/primary",
    (_, fileStructure, tokens, plainValue, reference) => {
      useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, fileStructure })
      const exported = (type: TokenType) =>
        fileStructure === FileStructure.SingleFile
          ? singleFile(tokens)[type.toLowerCase()]
          : typeFile(type, tokens)[type.toLowerCase()]
      expect(exported(TokenType.color).brand.primary.value).toBe(plainValue)
      expect(exported(TokenType.shadow).card.value).toContain(reference)
    }
  )

  test("with references off the color keys stay as they were", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, useReferences: false })
    const tokens = [cardToB, primaryA, primaryB]
    expect(values(typeFile(TokenType.color, tokens).color.brand)).toEqual({ primary: "#010000", primary_1: "#020000" })
    useConfig({
      tokenNameStructure: TokenNameStructure.PathAndName,
      useReferences: false,
      fileStructure: FileStructure.SingleFile
    })
    expect(values(singleFile(tokens).color.brand)).toEqual({ primary: "#010000", primary_1: "#020000" })
  })

  test("Group path + Token name gives the plain key to the color that the first reference names", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName })
    const accent = color("accent", [], "accent", 0, { ref: "primary-b" })
    const first = bothSortOrders(() => typeFile(TokenType.color, [accent, primaryA, primaryB]).color)
    expect(values(first.brand)).toEqual({ primary: "#020000", primary_1: "#010000" })
    expect(first.accent.value).toBe("{color.brand.primary}")

    const last = bothSortOrders(() => typeFile(TokenType.color, [primaryA, primaryB, accent]).color)
    expect(values(last.brand)).toEqual({ primary: "#010000", primary_1: "#020000" })
    expect(last.accent.value).toBe("{color.brand.primary_1}")
  })
})

describe("Tokens of different types with one path and name", () => {
  const fontSize = dimension("fs", TokenType.fontSize, ["heading"], "h1", 32)
  const lineHeight = dimension("lh", TokenType.lineHeight, ["heading"], "h1", 40)
  const heading = typography("ty", ["heading"], "h1", { fontSize, lineHeight })

  test("with files per type, a typography key keeps its suffix, and its references use the keys that the other files write", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName })
    const tokens = [fontSize, lineHeight, heading]
    expect(Object.keys(typeFile(TokenType.lineHeight, tokens)["line-height"].heading)).toEqual(["h1"])
    const exported = typeFile(TokenType.typography, tokens).typography.heading
    expect(Object.keys(exported)).toEqual(["h1_2"])
    expect(exported.h1_2.value).toContain("{font-size.heading.h1}")
    expect(exported.h1_2.value).toContain("{line-height.heading.h1}")

    const withLineHeight = typography("ty", ["heading"], "h1", { lineHeight })
    expect(Object.keys(typeFile(TokenType.typography, [lineHeight, withLineHeight]).typography.heading)).toEqual(["h1_1"])
  })

  test("a single file counts the suffixes of all types together", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, fileStructure: FileStructure.SingleFile })
    const brandColor = color("brand-color", [], "brand", 1)
    const brandShadow = shadow("brand-shadow", "brand", brandColor)
    const exported = singleFile([heading, fontSize, lineHeight, brandColor, brandShadow])
    expect(Object.keys(exported["font-size"].heading)).toEqual(["h1"])
    expect(Object.keys(exported["line-height"].heading)).toEqual(["h1_1"])
    expect(Object.keys(exported.typography.heading)).toEqual(["h1_2"])
    expect(exported.typography.heading.h1_2.value).toContain("{line-height.heading.h1_1}")
    expect(Object.keys(exported.color)).toEqual(["brand"])
    expect(Object.keys(exported.shadow)).toEqual(["brand_1"])
    expect(exported.shadow.brand_1.value).toContain("{color.brand}")
  })

  test("alphabetical sorting of a single file keeps the plain key on the type listed first", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, fileStructure: FileStructure.SingleFile })
    const exported = bothSortOrders(() => singleFile([lineHeight, fontSize]))
    expect(values(exported["line-height"].heading)).toEqual({ h1: "40px" })
    expect(values(exported["font-size"].heading)).toEqual({ h1_1: "32px" })
  })

  test.each([
    [FileStructure.SingleFile, "h1_1"],
    [FileStructure.SeparateByType, "h1"]
  ])(
    "with type prefixes off, file structure %s writes the line height under %s and writes the references as 2.8.0 did, even to a key that no file has",
    (fileStructure, lineHeightKey) => {
      useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, useTokenTypePrefixes: false, fileStructure })
      const tokens = [heading, fontSize, lineHeight]
      const exported = (type: TokenType) =>
        fileStructure === FileStructure.SingleFile ? singleFile(tokens) : typeFile(type, tokens)
      expect(exported(TokenType.fontSize).heading.h1.value).toBe("32px")
      expect(exported(TokenType.lineHeight).heading[lineHeightKey].value).toBe("40px")
      const value = exported(TokenType.typography).heading.h1_2.value
      expect(value).toContain("{heading.h1}")
      expect(value).toContain("{heading.h1_1}")
    }
  )

  test("with type prefixes off, a token that 2.8.0 lost gets a key that no other file writes", () => {
    useConfig({ useTokenTypePrefixes: false })
    const lineHeights = ["local", "remote"].map((group) => dimension(`lh-${group}`, TokenType.lineHeight, [group], "h1", 40))
    const local = dimension("fs-local", TokenType.fontSize, ["local"], "h1", 1)
    const remote = dimension("fs-remote", TokenType.fontSize, ["remote"], "h1", 2)
    const alias = dimension("fs-alias", TokenType.fontSize, [], "alias", 1, local)
    const tokens = [...lineHeights, alias, local, remote]
    expect(Object.keys(typeFile(TokenType.lineHeight, tokens))).toEqual(["h1", "h1_1"])
    expect(values(typeFile(TokenType.fontSize, tokens))).toEqual({ alias: "{h1_4}", h1_4: "1px", h1: "2px" })
  })

  test("with type prefixes off, a token that 2.8.0 lost does not take the missing key that a reference points to", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, useTokenTypePrefixes: false })
    const tokens = [dimension("fs-upper", TokenType.fontSize, ["heading"], "H1", 1), fontSize, lineHeight, heading]
    expect(typeFile(TokenType.typography, tokens).heading.h1_2.value).toContain("{heading.h1_1}")
    expect(values(typeFile(TokenType.fontSize, tokens).heading)).toEqual({ h1: "32px", h1_4: "1px" })
  })

  test("with type prefixes off and alphabetical sorting, a reference to a key that two files write keeps the text of the 2.8.0 sort order", () => {
    useConfig({
      tokenNameStructure: TokenNameStructure.PathAndName,
      useTokenTypePrefixes: false,
      tokenSortOrder: TokenSortOrder.Alphabetical
    })
    const tokens = [fontSize, lineHeight, typography("zz", [], "zz", { fontSize }), typography("aa", [], "aa", { lineHeight })]
    const exported = typeFile(TokenType.typography, tokens)
    expect(exported.aa.value).toContain("{heading.h1}")
    expect(exported.zz.value).toContain("{heading.h1_1}")
  })

  test("with type prefixes off, a reference to a key that two files write still contains the collection name", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.CollectionPathAndName, useTokenTypePrefixes: false })
    const tokens = [fontSize, lineHeight, heading].map((each) => ({ ...each, collectionId: "collection-a" }) as Token)
    const value = typeFile(TokenType.typography, tokens).a.heading.h1.value
    expect(value).toContain("{a.heading.h1}")
    expect(value).toContain("{a.heading.h1_1}")
  })

  test("with type prefixes off, a theme file that points at a token that no base value uses writes its plain key", () => {
    useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, useTokenTypePrefixes: false })
    const tightFontSize = dimension("fs-tight", TokenType.fontSize, ["heading"], "h1-tight", 30)
    const tightLineHeight = dimension("lh-tight", TokenType.lineHeight, ["heading"], "h1-tight", 30)
    const baseTokens = [lineHeight, tightFontSize, tightLineHeight, typography("ty", [], "title", { lineHeight })]
    const darkTitle = typography("ty", [], "title", { lineHeight: tightLineHeight })
    const themed = typeFile(TokenType.typography, [...baseTokens.slice(0, -1), darkTitle], {
      baseTokens,
      themePath: "dark",
      theme: { overriddenTokens: [darkTitle] } as unknown as TokenTheme
    })
    expect(themed.title.value).toContain("{heading.h1-tight}")
  })

  test("with type prefixes off, a file with only themed tokens counts only its own references, as 2.8.0 did", () => {
    useConfig({
      tokenNameStructure: TokenNameStructure.PathAndName,
      useTokenTypePrefixes: false,
      exportOnlyThemedTokens: true
    })
    const title = typography("title", [], "title", { lineHeight })
    const tokens = [fontSize, lineHeight, typography("body", [], "body", { fontSize }), title]
    expect(typeFile(TokenType.typography, tokens).title.value).toContain("{heading.h1_1}")
    const themed = typeFile(TokenType.typography, tokens, {
      themePath: "dark",
      theme: { overriddenTokens: [title] } as unknown as TokenTheme
    })
    expect(themed.title.value).toContain("{heading.h1}")
  })

  describe("Customized prefixes that two types share", () => {
    const tokenPrefixes = { ...DEFAULT_TOKEN_PREFIXES, FontSize: "size", LineHeight: "size" }
    const sharedPrefix = { customizeTokenPrefixes: true, tokenPrefixes }
    const bodySize = dimension("fs-body", TokenType.fontSize, [], "body", 14)
    const bodyHeight = dimension("lh-body", TokenType.lineHeight, [], "body", 20)

    test("each file keeps the plain key", () => {
      useConfig({ ...sharedPrefix, tokenNameStructure: TokenNameStructure.PathAndName })
      const tokens = [fontSize, lineHeight]
      expect(values(typeFile(TokenType.fontSize, tokens).size.heading)).toEqual({ h1: "32px" })
      expect(values(typeFile(TokenType.lineHeight, tokens).size.heading)).toEqual({ h1: "40px" })
    })

    test("a reference in the same file uses the key, although another file writes it too", () => {
      useConfig({ ...sharedPrefix, tokenNameStyle: StringCase.constantCase })
      const alias = dimension("fs-alias", TokenType.fontSize, [], "alias", 14, bodySize)
      expect(typeFile(TokenType.fontSize, [bodySize, bodyHeight, alias]).SIZE.ALIAS.value).toBe("{SIZE.BODY}")
    })

    test("a reference from another file to a key that two files write keeps the 2.8.0 text, which no file has as a key", () => {
      useConfig({ ...sharedPrefix, tokenNameStyle: StringCase.constantCase })
      const body = typography("ty-body", [], "body", { fontSize: bodySize, lineHeight: bodyHeight })
      const tokens = [bodySize, bodyHeight, body]
      const value = typeFile(TokenType.typography, tokens).TYPOGRAPHY.BODY_2.value
      expect(value).toContain("{size.BODY}")
      expect(value).toContain("{size.BODY_1}")
    })

    test("a token that 2.8.0 lost does not take the missing key that a reference points to, when types with other prefixes have the name too", () => {
      useConfig({ ...sharedPrefix, tokenNameStructure: TokenNameStructure.PathAndName })
      const tokens = [
        dimension("fs-upper", TokenType.fontSize, ["heading"], "H1", 1),
        fontSize,
        lineHeight,
        typography("ty-first", ["heading"], "h1", {}),
        typography("ty-second", ["heading"], "h1", {}),
        typography("ty-title", [], "title", { fontSize, lineHeight })
      ]
      expect(typeFile(TokenType.typography, tokens).typography.title.value).toContain("{size.heading.h1_3}")
      expect(values(typeFile(TokenType.fontSize, tokens).size.heading)).toEqual({ h1: "32px", h1_5: "1px" })
    })

    test("a reference to a key that one file writes uses that key", () => {
      useConfig(sharedPrefix)
      const brands = ["local", "remote"].map((group, index) => color(`${group}-brand`, [group], "brand", index + 1))
      const card = shadow("card", "card", brands[1])
      expect(typeFile(TokenType.shadow, [...brands, card]).shadow.card.value).toContain("{color.brand_1}")
    })
  })

  test("a single file with Token name only keeps the font size keys when a typography comes first", () => {
    useConfig({ fileStructure: FileStructure.SingleFile })
    const fsBody = dimension("fs-body", TokenType.fontSize, ["fs"], "body", 14)
    const otherBody = dimension("other-body", TokenType.fontSize, ["other"], "body", 16)
    const body = typography("t-body", ["t"], "body", { fontSize: fsBody })
    const exported = singleFile([body, fsBody, otherBody])
    expect(values(exported["font-size"])).toEqual({ body: "14px", body_1: "16px" })
    expect(Object.keys(exported.typography)).toEqual(["body"])
    expect(exported.typography.body.value).toContain("{font-size.body}")
  })
})

test("two names that differ only in case both export, and neither takes the key of a group", () => {
  useConfig({ tokenNameStructure: TokenNameStructure.PathAndName, tokenNameStyle: StringCase.snakeCase })
  const tokens = [
    color("upper", ["brand"], "Primary", 1),
    color("lower", ["brand"], "primary", 2),
    color("deep", ["brand", "primary 1"], "deep", 3)
  ]
  const { brand } = typeFile(TokenType.color, tokens).color
  expect(brand.primary.value).toBe("#020000")
  expect(brand.primary_1).toEqual({ deep: expect.objectContaining({ value: "#030000" }) })
  expect(brand.primary_2.value).toBe("#010000")
})

describe("Collection + Group path + Token name", () => {
  const primaryA = color("primary-a", ["brand"], "primary", 1, { collectionId: "collection-a" })
  const primaryB = color("primary-b", ["brand"], "primary", 2, { collectionId: "collection-b" })
  const aliasTo = (id: string, name: string, target: Token) =>
    color(id, [], name, 0, { ref: target.id, collectionId: "collection-a" })

  beforeEach(() => useConfig({ tokenNameStructure: TokenNameStructure.CollectionPathAndName }))

  test("aliases to both listed first add _1 under both sort orders", () => {
    const exported = bothSortOrders(
      () =>
        typeFile(TokenType.color, [
          aliasTo("to-a", "zz-a", primaryA),
          aliasTo("to-b", "zz-b", primaryB),
          primaryA,
          primaryB
        ]).color
    )
    expect(values(exported.a.brand)).toEqual({ primary: "#010000" })
    expect(values(exported.b.brand)).toEqual({ primary_1: "#020000" })
    expect(exported.a["zz-a"].value).toBe("{color.a.brand.primary}")
    expect(exported.a["zz-b"].value).toBe("{color.b.brand.primary_1}")
  })

  test("aliases listed after both keep the plain keys under both sort orders", () => {
    const exported = bothSortOrders(
      () =>
        typeFile(TokenType.color, [
          primaryA,
          primaryB,
          aliasTo("to-a", "accent-a", primaryA),
          aliasTo("to-b", "accent-b", primaryB)
        ]).color
    )
    expect(values(exported.a.brand)).toEqual({ primary: "#010000" })
    expect(values(exported.b.brand)).toEqual({ primary: "#020000" })
    expect(exported.a["accent-b"].value).toBe("{color.b.brand.primary}")
  })

  test("two tokens in one collection never share a key", () => {
    const secondA = color("primary-a2", ["brand"], "primary", 3, { collectionId: "collection-a" })
    const toB = aliasTo("to-b", "to-b", primaryB)
    const toA = aliasTo("to-a", "to-a", primaryA)

    const bFirst = bothSortOrders(() => typeFile(TokenType.color, [toB, toA, primaryA, primaryB, secondA]).color)
    expect(values(bFirst.a.brand)).toEqual({ primary_1: "#010000", primary: "#030000" })
    expect(bFirst.a["to-a"].value).toBe("{color.a.brand.primary_1}")
    expect(bFirst.a["to-b"].value).toBe("{color.b.brand.primary}")

    const aFirst = bothSortOrders(() => typeFile(TokenType.color, [toA, primaryA, primaryB, secondA]).color)
    expect(values(aFirst.a.brand)).toEqual({ primary_1: "#010000", primary: "#030000" })
    expect(aFirst.a["to-a"].value).toBe("{color.a.brand.primary_1}")
  })

  test("a token without a collection keeps its key and its reference", () => {
    const orphan = color("orphan", ["brand"], "orphan", 4)
    const card = shadow("card", "card", orphan)
    expect(values(typeFile(TokenType.color, [orphan, card]).color.brand)).toEqual({ orphan: "#040000" })
    expect(typeFile(TokenType.shadow, [orphan, card]).shadow.card.value).toContain("{color.brand.orphan}")
  })
})

describe("A reference writes the type prefix as the key does", () => {
  const lineHeight = dimension("lh", TokenType.lineHeight, [], "body", 20)
  const body = typography("ty", [], "body", { lineHeight })
  const primary = color("primary", [], "primary", 1)
  const card = shadow("card", "card", primary)
  const tokens = [lineHeight, body, primary, card]

  test.each([
    StringCase.camelCase,
    StringCase.constantCase,
    StringCase.kebabCase,
    StringCase.flatCase,
    StringCase.pascalCase,
    StringCase.snakeCase
  ])("%s writes the type prefix of the key in references", (tokenNameStyle) => {
    useConfig({ tokenNameStyle })
    const [lineHeightPrefix, lineHeightKeys] = Object.entries(typeFile(TokenType.lineHeight, tokens))[0] as [
      string,
      object
    ]
    const typographyKeys = Object.values(typeFile(TokenType.typography, tokens))[0] as object
    const [colorPrefix, colorKeys] = Object.entries(typeFile(TokenType.color, tokens))[0] as [string, object]
    const shadowKeys = Object.values(typeFile(TokenType.shadow, tokens))[0] as object
    expect(Object.values(typographyKeys)[0]).toHaveProperty(
      "value",
      expect.stringContaining(`{${lineHeightPrefix}.${Object.keys(lineHeightKeys)[0]}}`)
    )
    expect(Object.values(shadowKeys)[0]).toHaveProperty(
      "value",
      expect.stringContaining(`{${colorPrefix}.${Object.keys(colorKeys)[0]}}`)
    )
  })

  test("Kebab case writes {line-height.body} and Constant case writes {COLOR.PRIMARY}", () => {
    useConfig({})
    expect(typeFile(TokenType.typography, tokens).typography.body_1.value).toContain("{line-height.body}")
    useConfig({ tokenNameStyle: StringCase.constantCase })
    expect(typeFile(TokenType.shadow, tokens).SHADOW.CARD.value).toContain("{COLOR.PRIMARY}")
  })

  test("a global prefix starts the reference as it starts the key", () => {
    useConfig({ globalNamePrefix: "ds" })
    expect(Object.keys(typeFile(TokenType.color, tokens).ds.color)).toEqual(["primary"])
    expect(typeFile(TokenType.shadow, tokens).ds.shadow.card.value).toContain("{ds.color.primary}")
  })

  test("a custom prefix in another format than the token names is written as the key writes it", () => {
    useConfig({
      tokenNameStyle: StringCase.camelCase,
      customizeTokenPrefixes: true,
      tokenPrefixes: { ...DEFAULT_TOKEN_PREFIXES, Color: "brand-color" }
    })
    expect(Object.keys(typeFile(TokenType.color, tokens).brandColor)).toEqual(["primary"])
    expect(typeFile(TokenType.shadow, tokens).shadow.card.value).toContain("{brandColor.primary}")
  })
})
