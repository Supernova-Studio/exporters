import { Token, TokenType } from "@supernovaio/sdk-exporters";
export declare const EASING_TOKEN_TYPE: TokenType;
export type EasingTokenValue = ({
    type: "CubicBezier";
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    preset?: string;
} | {
    type: "Hold";
}) & {
    referencedTokenId: string | null;
};
export type EasingToken = Token & {
    value: EasingTokenValue;
};
/** What an Easing value exports as, before each language formats it */
export type EasingOutput = {
    type: "Reference";
    token: Token;
} | {
    type: "CubicBezier";
    x1: number;
    y1: number;
    x2: number;
    y2: number;
} | {
    type: "Hold";
};
export declare const HOLD_EASING_CSS = "steps(1, end)";
export declare function easingOutput(value: EasingTokenValue, allTokens: Map<string, Token>, allowReferences: boolean): EasingOutput;
