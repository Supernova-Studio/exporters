import { Token, TokenType } from "@supernovaio/sdk-exporters"
import { ColorHelper } from "./ColorHelper"
import { sureOptionalReference } from "./TokenHelper"

/** The Easing token type, `TokenType.easing` in SDK 2.7.0 */
export const EASING_TOKEN_TYPE = "Easing" as TokenType

/** The value of an Easing token, as SDK 2.7.0 gives it */
export type EasingTokenValue = (
  { type: "CubicBezier"; x1: number; y1: number; x2: number; y2: number; preset?: string } | { type: "Hold" }
) & {
  referencedTokenId: string | null
}

export type EasingToken = Token & { value: EasingTokenValue }

/** What an Easing value exports as, before each language formats it */
export type EasingOutput =
  | { type: "Reference"; token: Token }
  | { type: "CubicBezier"; x1: number; y1: number; x2: number; y2: number }
  | { type: "Hold" }

export function easingOutput(
  value: EasingTokenValue,
  allTokens: Map<string, Token>,
  allowReferences: boolean
): EasingOutput {
  const reference = sureOptionalReference(value.referencedTokenId, allTokens, allowReferences)
  // An alias to a token of another type holds the linear curve that the SDK resolved
  if (reference && reference.tokenType === EASING_TOKEN_TYPE) {
    return { type: "Reference", token: reference }
  }

  switch (value.type) {
    case "CubicBezier":
      return {
        type: "CubicBezier",
        x1: ColorHelper.roundToDecimals(value.x1, 3),
        y1: ColorHelper.roundToDecimals(value.y1, 3),
        x2: ColorHelper.roundToDecimals(value.x2, 3),
        y2: ColorHelper.roundToDecimals(value.y2, 3)
      }
    case "Hold":
      return { type: "Hold" }
  }
}
