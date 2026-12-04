"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HOLD_EASING_CSS = exports.EASING_TOKEN_TYPE = void 0;
exports.easingOutput = easingOutput;
const ColorHelper_1 = require("./ColorHelper");
const TokenHelper_1 = require("./TokenHelper");
// TODO (FV, Seva): use TokenType.easing from @supernovaio/sdk-exporters once it is on SDK 2.7.0
exports.EASING_TOKEN_TYPE = "Easing";
exports.HOLD_EASING_CSS = "steps(1, end)";
function easingOutput(value, allTokens, allowReferences) {
    const reference = (0, TokenHelper_1.sureOptionalReference)(value.referencedTokenId, allTokens, allowReferences);
    // An alias to a token of another type exports its own value, not a reference
    if (reference?.tokenType === exports.EASING_TOKEN_TYPE) {
        return { type: "Reference", token: reference };
    }
    switch (value.type) {
        case "CubicBezier":
            return {
                type: "CubicBezier",
                x1: ColorHelper_1.ColorHelper.roundToDecimals(value.x1, 3),
                y1: ColorHelper_1.ColorHelper.roundToDecimals(value.y1, 3),
                x2: ColorHelper_1.ColorHelper.roundToDecimals(value.x2, 3),
                y2: ColorHelper_1.ColorHelper.roundToDecimals(value.y2, 3)
            };
        case "Hold":
            return { type: "Hold" };
        default:
            value;
            throw new Error(`Unknown easing type: ${value.type}`);
    }
}
