import { Token } from "@supernovaio/sdk-exporters"
import { DesignSystemCollection } from '@supernovaio/sdk-exporters/build/sdk-typescript/src/model/base/SDKDesignSystemCollection'
import { NamingHelper, TokenNameTracker } from "@supernovaio/export-utils"
import { exportConfiguration } from ".."
import { getTokenPrefix } from "../content/token"
import { FileStructure, TokenNameStructure } from "../../config"

/** Names the references of a token by computing its value, with `nameReference` called for each referenced token */
export type NameReferences = (token: Token, nameReference: (reference: Token) => void) => void

let namedTokens: Array<Token> = []
let namedCollections: Array<DesignSystemCollection> = []
let nameReferences: NameReferences = () => {}
const uniqueNames = new Map<string, string>()
const namedGroups = new Set<string>()

/**
 * Reset the name tracking between file generations
 */
export function resetNameTracking(
  baseTokens: Array<Token>,
  collections: Array<DesignSystemCollection>,
  references: NameReferences
): void {
  namedTokens = baseTokens
  namedCollections = collections
  nameReferences = references
  uniqueNames.clear()
  namedGroups.clear()
}

function codeSafe(name: string): string {
  return NamingHelper.codeSafeVariableName(name, exportConfiguration.tokenNameStyle)
}

function groupPathSegments(token: Token): Array<string> {
  return (token.tokenPath || []).filter((segment) => segment && segment.trim().length > 0).map(codeSafe)
}

function collectionName(token: Token): string | null {
  if (exportConfiguration.tokenNameStructure !== TokenNameStructure.CollectionPathAndName || !token.collectionId) {
    return null
  }
  return namedCollections.find((collection) => collection.persistentId === token.collectionId)?.name ?? null
}

function pathSegments(token: Token): Array<string> {
  return exportConfiguration.tokenNameStructure === TokenNameStructure.NameOnly ? [] : groupPathSegments(token)
}

function typePrefixSegment(token: Token): string {
  return codeSafe(getTokenPrefix(token.tokenType))
}

/** The key without the global prefix: type prefix, collection, group path and `name` */
function keyWithoutGlobalPrefix(token: Token, name: string): Array<string> {
  const prefix = typePrefixSegment(token)
  const collection = collectionName(token)
  return [...(prefix ? [prefix] : []), ...(collection ? [codeSafe(collection)] : []), ...pathSegments(token), name]
}

/** The segments of a token's key, which its reference joins with dots */
export function tokenKeySegments(token: Token): Array<string> {
  const globalPrefix = exportConfiguration.globalNamePrefix
  return [...(globalPrefix ? [codeSafe(globalPrefix)] : []), ...keyWithoutGlobalPrefix(token, uniqueTokenName(token))]
}

/** The tokens that one 2.8.0 file named together: all tokens in a single file, else the tokens of one type prefix */
function namingGroup(token: Token): string {
  return exportConfiguration.fileStructure === FileStructure.SingleFile ? '' : typePrefixSegment(token)
}

/** Names tokens in their order as 2.8.0's "Default order" did: each token's references at their group path, then the token at its key level */
function defaultOrderNames(
  tokens: Array<Token>,
  trackerKey: (token: Token) => string,
  namesReference: (reference: Token) => boolean
): Map<string, string> {
  const trackers = new Map<string, TokenNameTracker>()
  const names = new Map<string, string>()
  const name = (token: Token, level: Array<string>) => {
    const tracker = trackers.get(trackerKey(token)) ?? new TokenNameTracker()
    trackers.set(trackerKey(token), tracker)
    names.set(token.id, tracker.getSimpleTokenName(token, exportConfiguration.tokenNameStyle, false, level).replace(/^_/, ''))
  }
  tokens.forEach((token) => {
    nameReferences(token, (reference) => namesReference(reference) && name(reference, groupPathSegments(reference)))
    const collection = collectionName(token)
    name(token, [...(collection ? [collection] : []), ...pathSegments(token)])
  })
  return names
}

function keyText(token: Token, name: string): string {
  return keyWithoutGlobalPrefix(token, name).join('.')
}

function nameGroup(group: string): void {
  const tokens = namedTokens.filter((token) => namingGroup(token) === group)

  // The token that each key showed in 2.8.0, which wrote one file per type unless all went in a single file
  const files = exportConfiguration.fileStructure === FileStructure.SingleFile
    ? [tokens]
    : [...new Set(tokens.map((token) => token.tokenType))].map((type) => tokens.filter((token) => token.tokenType === type))
  const shownTokenIds = files.reduce<Map<string, string>>((shown, file) => {
    const names = defaultOrderNames(file, () => '', () => true)
    file.forEach((token) => shown.set(keyText(token, names.get(token.id)!), token.id))
    return shown
  }, new Map())

  const names = defaultOrderNames(tokens, typePrefixSegment, (reference) => namingGroup(reference) === group)
  const tokensByKey = tokens.reduce<Map<string, Array<Token>>>((byKey, token) => {
    const key = keyText(token, names.get(token.id)!)
    return byKey.set(key, [...(byKey.get(key) ?? []), token])
  }, new Map())
  const heldKeys = new Set(tokensByKey.keys())
  tokens.forEach((token) => uniqueNames.set(token.id, names.get(token.id)!))

  // Tokens that share a key: the one that 2.8.0 showed keeps it, the others take the first free suffix
  tokensByKey.forEach((sharing, key) => {
    const keeper = sharing.find((token) => token.id === shownTokenIds.get(key)) ?? sharing[sharing.length - 1]
    sharing
      .filter((token) => token !== keeper)
      .forEach((token) => {
        const name = codeSafe(token.name).replace(/^_/, '')
        let suffix = 1
        while (heldKeys.has(keyText(token, `${name}_${suffix}`))) {
          suffix++
        }
        heldKeys.add(keyText(token, `${name}_${suffix}`))
        uniqueNames.set(token.id, `${name}_${suffix}`)
      })
  })
}

/** The token's unique name, with `_1`, `_2` for tokens that share a name at one level */
function uniqueTokenName(token: Token): string {
  const group = namingGroup(token)
  if (!namedGroups.has(group)) {
    namedGroups.add(group)
    nameGroup(group)
  }
  const name = uniqueNames.get(token.id)
  if (name === undefined) {
    throw new Error(`Token ${token.id} is not one of the exported tokens`)
  }
  return name
}

/**
 * Converts a token's key segments into a nested object that holds the value
 */
export function createHierarchicalStructure(token: Token, value: any): any {
  return tokenKeySegments(token).reduceRight((nestedValue, segment) => ({
    [segment]: nestedValue
  }), value)
}

/**
 * Deeply merges objects together, ensuring descriptions appear after all other properties
 * 
 * This function handles a special case for token descriptions:
 * 1. Extracts descriptions from both objects being merged
 * 2. Removes them temporarily to prevent them from being merged in the middle
 * 3. Merges all other properties (themes, values, etc.)
 * 4. Adds the description back at the very end
 * 
 * This ensures the output format is consistent:
 * {
 *   base: { value: "..." },
 *   theme-light: { value: "..." },
 *   theme-dark: { value: "..." },
 *   description: "..."  // Always last
 * }
 * 
 * @param target Target object to merge into
 * @param source Source object to merge from
 * @returns Merged object with description at the end
 */
export function deepMerge(target: any, source: any): any {
  if (!target) return source
  if (!source) return target
  
  const output = { ...target }
  
  // Get description from either object (if it exists)
  const description = source.description || target.description
  delete output.description
  delete source.description

  // Merge everything except description
  Object.keys(source).forEach(key => {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      if (!(key in target)) {
        output[key] = source[key]
      } else {
        output[key] = deepMerge(target[key], source[key])
      }
    } else {
      output[key] = source[key]
    }
  })

  // Add description back at the end if it exists
  if (description) {
    output.description = description
  }
  
  return output
} 