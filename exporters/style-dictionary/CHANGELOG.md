### Style Dictionary Exporter
All the updates to this exporter are documented in this file.

## 2.9.0 - 2026-12-09

### 🐞 Fixed
- With "Token path structure" set to "Token name only", a token is no longer lost when it shares a name with another token and an alias to it comes first in the file. "Alphabetical" sorting often caused this.
  - Tokens that share a name get the same `_1`, `_2` whichever "Token name sorting" option is picked: the ones that "Default order" gives.
  - With "Default order", this fix leaves the keys of the other tokens of the same type that share the name as they were. The lost token is added with the next suffix. An alias to the lost token now points to that key and gives its value.
  - With "Alphabetical", the keys are now the ones that "Default order" gives, so a key without a suffix can move to the other token. Example: two tokens `alias-to-preset` in groups `local` and `remote` are listed in that order, and an alias to the local one is listed after both but sorts first. `alias-to-preset` now holds the local token, and the remote one moves to `alias-to-preset_1`.
- Theme files use the same keys as the base file in every "Theme export format" that writes one. Theme files also match the base file with "Export only themed tokens", and when a theme points an alias at one of two tokens that share a name.
  - With "Apply themes directly", every theme output gives each key to the same token as the base. In 2.8.0, different theme outputs could give the key without `_1` to different tokens.
- With "Separate files by type", a reference from another type now points to the key that the token has in its own file.
  - With "Token name only", a shadow that uses the color `brand_1` in `color.json` now writes `{color.brand_1}` instead of `{color.brand}`.
  - With "Group path + Token name", a shadow that uses the color `brand.primary_1` now writes `{color.brand.primary_1}` instead of `{color.brand.primary}`.
- A reference now writes the type prefix exactly as the key does. This follows the "Token name format" setting and custom "Token prefixes".
  - "Kebab case" (the default): a reference is now `{line-height.body}` instead of `{lineHeight.body}`, which pointed to a key that does not exist. This covers every type with a two-word prefix, such as font size, letter spacing and border radius.
  - "Snake case" and "Flat case": the same two-word prefixes change (`{line_height.body}`, `{lineheight.body}`).
  - "Constant case" and "Pascal case": references to every type change, such as `{COLOR.PRIMARY}` instead of `{color.PRIMARY}`.
  - "Camel case": references do not change with the default prefixes. A custom prefix written in another format, such as `brand-color`, is now written in references as it is in keys: `{brandColor.…}`.
- With "Use token type prefixes" on (the default), tokens of types with different prefixes no longer add `_1`, `_2` to each other's keys.
  - With "Single combined file", `line-height.heading.h1_1` becomes `line-height.heading.h1`, and `typography.heading.h1_2` becomes `typography.heading.h1`. A shadow `brand` next to a color `brand` becomes `shadow.brand` instead of `shadow.brand_1`.
  - With "Separate files by type", a typography `heading/h1` that uses the line height `heading/h1` becomes `typography.heading.h1` instead of `typography.heading.h1_1`. The typography key was `typography.heading.h1_2` when it also used a font size `heading/h1`.
- With "Alphabetical" sorting, when two tokens share a name, the token that keeps the key without `_1` is now the one that "Default order" gives. This applies to every "Token path structure". With "Group path + Token name" and "Collection + Group path + Token name", two tokens share a name when they have the same group path and name.
  - Before, a reference that sorted ahead of both tokens could give the key to the other token.
  - With "Collection + Group path + Token name", a `_1` on a token in a second collection now appears exactly when "Default order" adds it.
- When "Use token type prefixes" is off, "Separate files by type" now gives all types one set of `_1`, `_2`, as "Single combined file" does. The same applies to two types that "Customize type prefixes" gives one prefix. Merging the files no longer puts two tokens under one key.
  - Example: a typography `heading/h1` is listed before the font size and the line height `heading/h1` that it uses. The line height moves from `heading.h1` to `heading.h1_1`, and the typography and the font size keep their keys. The typography's reference to the line height now points to a key that exists.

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