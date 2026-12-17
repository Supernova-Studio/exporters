import { Token } from "@supernovaio/sdk-exporters"
import { DesignSystemCollection } from '@supernovaio/sdk-exporters/build/sdk-typescript/src/model/base/SDKDesignSystemCollection'
import { NamingHelper, TokenNameTracker } from "@supernovaio/export-utils"
import { exportConfiguration } from ".."
import { getTokenPrefix } from "../content/token"
import { FileStructure, TokenNameStructure } from "../../config"

/** Names the references of a token by computing its value, with `nameReference` called for each referenced token */
type NameReferences = (token: Token, nameReference: (reference: Token) => void) => void

let namedCollections: Array<DesignSystemCollection> = []
const uniqueNames = new Map<string, string>()
/** Per output file, the names that 2.8.0 gave to the file's tokens and to the tokens that they reference */
const defaultOrderNamesByFile = new Map<string, Map<string, string>>()
const filesByKey = new Map<string, Set<string>>()

/** Names every token of this export. Every key and reference uses these names */
export function nameTokens(
  baseTokens: Array<Token>,
  collections: Array<DesignSystemCollection>,
  references: NameReferences
): void {
  namedCollections = collections
  uniqueNames.clear()
  defaultOrderNamesByFile.clear()
  filesByKey.clear()
  new Set(baseTokens.map(outputFile)).forEach((file) =>
    nameFileTokens(file, baseTokens.filter((token) => outputFile(token) === file), references)
  )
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
function keySegments(token: Token, name: string, typePrefix = codeSafe(getTokenPrefix(token.tokenType))): Array<string> {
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

function keyText(token: Token, name: string): string {
  return keySegments(token, name).join('.')
}

export function tokenKeySegments(token: Token): Array<string> {
  return keySegments(token, uniqueNames.get(token.id)!)
}

/**
 * The segments of a reference: the key of the referenced token. When two files write that key, a merged build could
 * resolve it to either token, so a reference from another file keeps the text that 2.8.0 wrote
 */
export function referenceSegments({ reference, referringToken }: { reference: Token; referringToken: Token }): Array<string> {
  const referringFile = outputFile(referringToken)
  const name = defaultOrderNamesByFile.get(referringFile)?.get(reference.id)
  const isKeyInTwoFiles = filesByKey.get(tokenKeySegments(reference).join('.'))!.size > 1
  return name && isKeyInTwoFiles && referringFile !== outputFile(reference)
    ? keySegments(reference, name, getTokenPrefix(reference.tokenType))
    : tokenKeySegments(reference)
}

/** One file per type, unless all tokens go in a single file */
function outputFile(token: Token): string {
  return exportConfiguration.fileStructure === FileStructure.SingleFile ? '' : token.tokenType
}

/** Names tokens in their order as 2.8.0's "Default order" did: each token's references at their group path, then the token at its key level */
function defaultOrderNames(tokens: Array<Token>, nameReferences: NameReferences): Map<string, string> {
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

function nameFileTokens(file: string, tokens: Array<Token>, nameReferences: NameReferences): void {
  const names = defaultOrderNames(tokens, nameReferences)
  defaultOrderNamesByFile.set(file, names)
  const tokensByKey = tokens.reduce<Map<string, Array<Token>>>((byKey, token) => {
    const key = keyText(token, names.get(token.id)!)
    return byKey.set(key, [...(byKey.get(key) ?? []), token])
  }, new Map())
  const heldKeys = new Set(tokensByKey.keys())

  // When tokens share a key, the last token in `tokens` keeps it, because 2.8.0 wrote it over the others. Each other token takes the lowest free suffix
  tokensByKey.forEach((sharing) => {
    const keeper = sharing[sharing.length - 1]
    uniqueNames.set(keeper.id, names.get(keeper.id)!)
    sharing.slice(0, -1).forEach((token) => {
      const name = codeSafe(token.name).replace(/^_/, '')
      let suffix = 1
      while (heldKeys.has(keyText(token, `${name}_${suffix}`))) {
        suffix++
      }
      heldKeys.add(keyText(token, `${name}_${suffix}`))
      uniqueNames.set(token.id, `${name}_${suffix}`)
    })
  })
  heldKeys.forEach((key) => filesByKey.set(key, (filesByKey.get(key) ?? new Set()).add(file)))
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