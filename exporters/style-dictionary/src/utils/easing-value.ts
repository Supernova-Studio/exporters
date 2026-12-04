import { EasingToken, HOLD_EASING_CSS, easingOutput } from "@supernovaio/export-utils"
import { Token } from "@supernovaio/sdk-exporters"
import { exportConfiguration } from ".."
import { getTokenPrefix } from "../content/token"

/** The Style Dictionary value and type of an Easing token */
export function easingTokenValue(
  token: EasingToken,
  mappedTokens: Map<string, Token>,
  tokenToVariableRef: (token: Token) => string
): { value: string | number[]; type: string } {
  const type = easingType(token)
  const output = easingOutput(token.value, mappedTokens, exportConfiguration.useReferences)
  switch (output.type) {
    case "CubicBezier":
      return { value: [output.x1, output.y1, output.x2, output.y2], type }
    case "Hold":
      return { value: HOLD_EASING_CSS, type }
    case "Reference":
      return { value: tokenToVariableRef(output.token), type }
    default:
      output satisfies never
      throw new Error(`Unknown easing output: ${(output as { type: string }).type}`)
  }
}

function easingType(token: EasingToken): string {
  const { value } = token
  switch (value.type) {
    case "CubicBezier":
      return "cubicBezier"
    case "Hold":
      return getTokenPrefix(token.tokenType, true)
    default:
      value satisfies never
      throw new Error(`Unknown easing type: ${(value as { type: string }).type}`)
  }
}
