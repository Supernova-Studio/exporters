### Style Dictionary Exporter
All the updates to this exporter are documented in this file.

## 2.9.0 - 2026-12-17

### 🐞 Fixed
- With "Token name only" or "Collection + Group path + Token name" as the "Token path structure", a token that shares a name with other tokens is no longer lost. This happened when an alias to one of those tokens came first in the file, and "Alphabetical" sorting often put it first. In every "Token path structure", it also happened to names that become the same in the "Token name format", such as `Primary` and `primary`. The lost token is now exported with a suffix that gives it a key of its own, such as `primary_1`. An alias to the lost token now gives its value, not the value of another token with the same name.
- "Alphabetical" sorting now changes only the order of tokens, not their keys. Tokens that share a name get the same `_1` and `_2` as with "Default order".
- Theme files use the same keys as the base file, and with "Apply themes directly" each key belongs to the same token as in an export without themes.
- A reference writes the type prefix the same way as the key. In the default "Kebab case", `{lineHeight.body}` is now `{line-height.body}`. References to font size, line height, letter spacing, border radius and other types with two-word prefixes no longer point to keys that do not exist.
- With "Separate files by type", a reference to a token in another type's file now uses that token's key, such as `{color.brand_1}` instead of `{color.brand}`. When "Use token type prefixes" is off or two types share one custom prefix, two files can write the same key. A reference from another file to such a key keeps its 2.8.0 text, so it can still point to a key that does not exist.

### ⚠️ Keys that can change
With "Default order" and no themes, every key that 2.8.0 wrote keeps its name and its token. A build that reads any of the following needs updating:
- References: the type prefix now follows the "Token name format". With "Camel case" it changes only if you customized the prefixes. The `_1` or `_2` can change on a reference to a token in another type's file, or to a token that 2.8.0 lost.
- Keys in theme files, and all keys when "Apply themes directly" is on: when tokens have the same name, the `_1` or `_2` at the end of a key can move from one of these tokens to another
- Keys with "Alphabetical" sorting: when tokens have the same name, the `_1` or `_2` at the end of a key now follows "Default order". With "Single combined file", the suffix can also move to a token of another type. For example, `font-size.heading.h1` can become `font-size.heading.h1_1`. With "Separate files by type", a token that shares its name with a token that the file references can gain or lose its `_1`. For example, `typography.heading.h1` can become `typography.heading.h1_1` next to a typography token that uses `font-size.heading.h1`.

## 2.8.0 - 2026-12-02

### 🚀 New
- Easing tokens export to `easing.json`, or to the single file, in the design tokens format: a curve is a `cubicBezier` array of 4 numbers, such as `[0.42, 0, 0.58, 1]`, rounded to 3 decimals. Hold exports as the string `steps(1, end)` with the type `easing`, its token prefix, since the format has no type for steps. A reference keeps the type of the value that it points to. Easing tokens keep their theme values.
- With "Generate empty style files" on, a design system without Easing tokens also gets an empty `easing.json`, as it does for every other token type.
- "Custom file names" and "Token prefixes" have an Easing entry, `easing.json` and `easing` by default.

## 2.7.1 - 2026-11-25

### 🐞 Fixed
- Colors in the HSL formats are written as `hsl(222, 84%, 52%)` and `hsla(222, 84%, 52%, 0.256)`. They were `hsl(222%, 84%, 52%)`, with a percent on the hue, which browsers do not accept, so the color did not show.

## 2.7.0 - 2026-11-23

### 🐞 Fixed
- With alphabetical sort order, a token with a word repeated inside its name, such as "Fast-fast themed ref", sorts by its full name. Token keys don't change.

## 2.6.0 - 2026-11-16

### 🐞 Fixed
- Colors that reference another color with their own opacity, and shadows with their own opacity, export as the resolved color, for example `#ff000066`, instead of the invalid `rgba({color.…}, 0.4)`.

## 2.5.1 - 2026-11-09

### 🐞 Fixed
- Border and gradient tokens whose color references a color token now use the reference directly instead of the invalid `rgba({color.…}, 1)`.

## 2.5.0 - 2025-01-XX

### ✨ Added
- Added support for color opacity in composite tokens:
  - Color tokens referenced in shadows, borders, and gradients now support custom opacity values
  - Automatically generates RGB utility values for color tokens when needed
  - Improves compatibility with design systems that use opacity variations

## 2.4.0 - 2025-03-12

### ✨ Added
- New `fileStructure` configuration option that controls how token files are organized:
  - `separateByType`: Generate separate files for each token type (default)
  - `singleFile`: Generate one combined file containing all token types

## 2.3.0 - 2025-02-27

### ✨ Added
- Added token `type` information to Style Dictionary output for better compatibility
- New `useTokenTypePrefixes` configuration option that controls whether token names are prefixed with their type

## 2.2.0 - 2025-02-24

### ✨ Added
- New `tokenNameStructure` configuration option that controls how tokens are structured:
  - `pathAndName`: Include path and name (e.g. button/primary/bg)
  - `nameOnly`: Only include name (e.g. primary)
  - `collectionPathAndName`: Include collection, path, and name (e.g. core/button/primary/bg)

## 2.1.0 - 2025-02-17

### 🚀 New
- Added new "Nested themes" export format that combines all theme values into a single object structure
- Each token now includes base value and theme-specific values in a unified structure
- Improved theme value organization for better readability and integration

## 2.0.0 - 2025-02-10

### 🚀 New

This is the initial release of the Style Dictionary Exporter. The exporter is built on the new export engine and is part of the Pulsar 2.0 release.

The Style Dictionary exporter comes with extensive configuration options that allow you to customize the output format. Before modifying the code itself, check the configuration options - it's likely you can achieve your desired output through configuration alone.

The generated output is compatible with Style Dictionary's token format, allowing seamless integration into your design systems and applications.

Key features include:
- Support for all token types (colors, typography, spacing, etc.)
- Flexible theming support
- Multiple color format options (HEX, RGB, HSL, OKLCH)
- Customizable file organization