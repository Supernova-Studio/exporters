import { Token } from "@supernovaio/sdk-exporters"
import { DesignSystemCollection } from '@supernovaio/sdk-exporters/build/sdk-typescript/src/model/base/SDKDesignSystemCollection'
import { NamingHelper, TokenNameTracker } from "@supernovaio/export-utils"
import { exportConfiguration } from ".."
import { getTokenPrefix } from "../content/token"
import { FileStructure, TokenNameStructure } from "../../config"

/** Names the references of a token by computing its value, with `nameReference` called for each referenced token */
export type NameReferences = (token: Token, nameReference: (reference: Token) => void) => void

let namedCollections: Array<DesignSystemCollection> = []
const uniqueNames = new Map<string, string>()
const filesByKey = new Map<string, Set<string>>()

/** Names every token of this export, for its key and for the references to it */
export function nameTokens(
  baseTokens: Array<Token>,
  collections: Array<DesignSystemCollection>,
  nameReferences: NameReferences
): void {
  namedCollections = collections
  uniqueNames.clear()
  filesByKey.clear()
  new Set(baseTokens.map(outputFile)).forEach((file) => {
    const tokens = baseTokens.filter((token) => outputFile(token) === file)
    const names = namesInOrder(tokens, nameReferences)
    tokens.forEach((token) => {
      uniqueNames.set(token.id, names.get(token.id)!)
      filesByKey.set(tokenKey(token), (filesByKey.get(tokenKey(token)) ?? new Set()).add(file))
    })
  })
  renameLostTokens(baseTokens)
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

/** Global prefix, type prefix, collection, group path and `name` */
function keySegments(
  token: Token,
  { name, typePrefix = codeSafe(getTokenPrefix(token.tokenType)) }: { name: string; typePrefix?: string }
): Array<string> {
  const globalPrefix = exportConfiguration.globalNamePrefix
  const collection = collectionName(token)
  return [
    ...(globalPrefix ? [codeSafe(globalPrefix)] : []),
    ...(typePrefix ? [typePrefix] : []),
    ...(collection ? [codeSafe(collection)] : []),
    ...pathSegments(token),
    name
  ]
}

function tokenKeySegments(token: Token): Array<string> {
  return keySegments(token, { name: uniqueNames.get(token.id)! })
}

export function tokenKey(token: Token): string {
  return tokenKeySegments(token).join('.')
}

/**
 * The key that a reference points to: the key of the referenced token. When two files write that key, a merged build could
 * resolve it to either token, so a reference from another file keeps the text that 2.8.0 wrote. `fileNames` returns the
 * names that 2.8.0 gave to the tokens of the file that holds the reference, and to the tokens that they reference
 */
export function referenceKey({ reference, referringToken, fileNames }: {
  reference: Token
  referringToken: Token
  fileNames: () => Map<string, string>
}): string {
  const isKeyInTwoFiles = filesByKey.get(tokenKey(reference))!.size > 1
  return isKeyInTwoFiles && outputFile(referringToken) !== outputFile(reference)
    ? keySegments(reference, {
        name: fileNames().get(reference.id)!,
        typePrefix: getTokenPrefix(reference.tokenType)
      }).join('.')
    : tokenKey(reference)
}

/** One file per type, unless all tokens go in a single file */
function outputFile(token: Token): string {
  return exportConfiguration.fileStructure === FileStructure.SingleFile ? '' : token.tokenType
}

/** Names a file's tokens in their order as 2.8.0 did: the tokens that a token references at their group path, then the token itself at its key level */
export function namesInOrder(tokens: Array<Token>, nameReferences: NameReferences): Map<string, string> {
  const tracker = new TokenNameTracker()
  const names = new Map<string, string>()
  const name = (token: Token, level: Array<string>) => {
    names.set(token.id, tracker.getSimpleTokenName(token, exportConfiguration.tokenNameStyle, false, level).replace(/^_/, ''))
  }
  tokens.forEach((token) => {
    nameReferences(token, (reference) => name(reference, groupPathSegments(reference)))
    const collection = collectionName(token)
    name(token, [...(collection ? [collection] : []), ...pathSegments(token)])
  })
  return names
}

/**
 * When tokens of one file share a key, the last one keeps it, because 2.8.0 wrote it over the others. Each other token
 * gets a suffix, so that its new key is not the key of any token or group in any file
 */
function renameLostTokens(tokens: Array<Token>): void {
  const fileAndKey = (token: Token) => `${outputFile(token)} ${tokenKey(token)}`
  const isTaken = (key: string) =>
    filesByKey.has(key) || [...filesByKey.keys()].some((otherKey) => otherKey.startsWith(`${key}.`))
  const plainName = (token: Token) => codeSafe(token.name).replace(/^_/, '')
  const pathAndName = (token: Token) => [...pathSegments(token), plainName(token)].join('.')
  const typePrefix = (token: Token) => codeSafe(getTokenPrefix(token.tokenType))
  const tokensByPathAndName = tokens.reduce((byName, token) => {
    const key = pathAndName(token)
    return byName.set(key, [...(byName.get(key) ?? []), token])
  }, new Map<string, Array<Token>>())
  const keeperIds = new Map(tokens.map((token) => [fileAndKey(token), token.id]))
  tokens
    .filter((token) => keeperIds.get(fileAndKey(token)) !== token.id)
    .forEach((token) => {
      const sameName = tokensByPathAndName.get(pathAndName(token))!
      const samePrefix = sameName.filter((other) => typePrefix(other) === typePrefix(token))
      // A reference that keeps its 2.8.0 text can end in any number below the count of tokens, of every type, with this path and name
      const firstSuffix = new Set(samePrefix.map(outputFile)).size > 1 ? sameName.length : 1
      for (let suffix = firstSuffix; isTaken(tokenKey(token)); suffix++) {
        uniqueNames.set(token.id, `${plainName(token)}_${suffix}`)
      }
      filesByKey.set(tokenKey(token), new Set([outputFile(token)]))
    })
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