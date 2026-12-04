import { EASING_TOKEN_TYPE } from "@supernovaio/export-utils"
import { TokenType } from "@supernovaio/sdk-exporters"

// TODO (FV, Seva): use Object.values(TokenType) once @supernovaio/sdk-exporters is on SDK 2.7.0
export const EXPORTED_TOKEN_TYPES: TokenType[] = [...new Set([...Object.values(TokenType), EASING_TOKEN_TYPE])]
