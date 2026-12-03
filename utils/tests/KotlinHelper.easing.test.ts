import { Token, TokenType, Unit } from "@supernovaio/sdk-exporters"
import { EASING_TOKEN_TYPE, EasingToken, EasingTokenValue } from "../helpers/EasingHelper"
import { ImportCollector, KotlinHelper, TokenToKotlinOptions } from "../helpers/KotlinHelper"

const easingToken = (id: string, value: EasingTokenValue) =>
  ({ id, name: id, tokenType: EASING_TOKEN_TYPE, value }) as unknown as EasingToken
const curve = ({
  x1,
  y1,
  x2,
  y2,
  preset
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  preset?: string
}): EasingTokenValue => ({
  type: "CubicBezier",
  x1,
  y1,
  x2,
  y2,
  ...(preset !== undefined && { preset }),
  referencedTokenId: null
})

const standard = easingToken("standard", curve({ x1: 0.42, y1: 0, x2: 0.58, y2: 1 }))
const hold = easingToken("hold", { type: "Hold", referencedTokenId: null })
const duration = {
  id: "duration",
  name: "duration",
  tokenType: TokenType.duration,
  value: { measure: 200, unit: Unit.ms, referencedTokenId: null }
} as unknown as Token
const tokens = new Map<string, Token>([standard, hold, duration].map((token) => [token.id, token]))

const options: TokenToKotlinOptions = {
  allowReferences: true,
  decimals: 0,
  indent: 4,
  tokenToVariableRef: (t) => t.name
}
const noReferences: TokenToKotlinOptions = { ...options, allowReferences: false }

const toKotlin = (token: Token, kotlinOptions = options) => {
  const collector = new ImportCollector("")
  const value = KotlinHelper.tokenValue(token, tokens, kotlinOptions, collector)
  return { value, imports: collector.allImports() }
}

describe("KotlinHelper Easing tokens", () => {
  test("a curve writes CubicBezierEasing and imports it", () => {
    expect(toKotlin(standard)).toEqual({
      value: "CubicBezierEasing(0.42f, 0f, 0.58f, 1f)",
      imports: ["import androidx.compose.animation.core.CubicBezierEasing"]
    })
  })

  test("curve numbers round to 3 decimals even when decimals is 0, with no -0", () => {
    const noisy = easingToken("noisy", curve({ x1: 0.41999998, y1: -0.0001, x2: 0.0005, y2: 1 }))
    expect(toKotlin(noisy).value).toBe("CubicBezierEasing(0.42f, 0f, 0.001f, 1f)")
  })

  test("Back numbers outside 0..1 keep their sign", () => {
    const back = easingToken("back", curve({ x1: 0.34, y1: 1.45, x2: 0.64, y2: -0.5 }))
    expect(toKotlin(back).value).toBe("CubicBezierEasing(0.34f, 1.45f, 0.64f, -0.5f)")
  })

  test("a curve with a preset writes only its numbers", () => {
    const preset = easingToken("preset", curve({ x1: 0.42, y1: 0, x2: 0.58, y2: 1, preset: "UnknownPreset" }))
    expect(toKotlin(preset).value).toBe("CubicBezierEasing(0.42f, 0f, 0.58f, 1f)")
  })

  test("Hold writes an Easing that keeps the start value until the end, and imports Easing", () => {
    expect(toKotlin(hold)).toEqual({
      value: "Easing { fraction -> if (fraction < 1f) 0f else 1f }",
      imports: ["import androidx.compose.animation.core.Easing"]
    })
  })

  test("a reference to an Easing token writes the referenced property, with no import", () => {
    const alias = easingToken("alias", { ...standard.value, referencedTokenId: standard.id })
    expect(toKotlin(alias)).toEqual({ value: "standard", imports: [] })
  })

  test("a reference with references off writes the resolved value", () => {
    const alias = easingToken("alias", { ...hold.value, referencedTokenId: hold.id })
    expect(toKotlin(alias, noReferences).value).toBe("Easing { fraction -> if (fraction < 1f) 0f else 1f }")
  })

  test("an alias to a token of another type writes the linear curve that the SDK resolved", () => {
    const alias = easingToken("alias", { ...curve({ x1: 0, y1: 0, x2: 1, y2: 1 }), referencedTokenId: duration.id })
    expect(toKotlin(alias).value).toBe("CubicBezierEasing(0f, 0f, 1f, 1f)")
  })
})
