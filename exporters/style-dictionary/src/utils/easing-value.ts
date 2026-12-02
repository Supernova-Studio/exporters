import { EasingToken, easingOutput } from "@supernovaio/export-utils"
import { Token } from "@supernovaio/sdk-exporters"
import { exportConfiguration } from ".."
import { getTokenPrefix } from "../content/token"

const CUBIC_BEZIER_TYPE = "cubicBezier"

/** The Style Dictionary value and type of an Easing token */
export function easingTokenValue(
  token: EasingToken,
  mappedTokens: Map<string, Token>,
  tokenToVariableRef: (token: Token) => string
): { value: string | number[]; type: string } {
  const output = easingOutput(token.value, mappedTokens, exportConfiguration.useReferences)
  switch (output.type) {
    case "CubicBezier":
      return { value: [output.x1, output.y1, output.x2, output.y2], type: CUBIC_BEZIER_TYPE }
    case "Hold":
      return { value: "steps(1, end)", type: getTokenPrefix(token.tokenType, true) }
    case "Reference":
      return {
        value: tokenToVariableRef(output.token),
        type: token.value.type === "CubicBezier" ? CUBIC_BEZIER_TYPE : getTokenPrefix(token.tokenType, true)
      }
    default:
      output satisfies never
      throw new Error(`Unknown easing output: ${(output as { type: string }).type}`)
  }
}
