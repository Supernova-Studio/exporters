### Style Dictionary Exporter
All the updates to this exporter are documented in this file.

## 2.9.0 - 2026-12-09

### 🐞 Fixed
- With "Token path structure" set to "Token name only", a token is no longer lost when it shares a name with another token and an alias to it comes first in the file, which "Alphabetical" sorting often caused. Tokens that share a name get the same `_1`, `_2` with any "Token name sorting", the ones that "Default order" gives. With "Default order", when such a token was lost, every token keeps its key and the lost token is added with the next suffix; an alias to it now points to that key, so it gives the lost token's value. With "Alphabetical", the keys are now the ones that "Default order" gives, so a key without a suffix can move to the other token: with two tokens `alias-to-preset` in groups `local` and `remote`, listed in that order, and an alias to the local one that is listed after both tokens but sorts first, `alias-to-preset` now holds the local token, and the remote one moves to `alias-to-preset_1`.
- Theme files use the same keys as the base file in every "Theme export format" that writes one, also with "Export only themed tokens" and when a theme points an alias at one of two tokens that share a name. With "Apply themes directly", every theme output gives each key to the same token as the base, where 2.8.0 could give the key without `_1` to different tokens in different theme outputs.
- With "Separate files by type", a shadow that uses the color that is `brand_1` in `color.json` now writes `{color.brand_1}` instead of `{color.brand}` with "Token name only", and a shadow that uses the color that is `brand.primary_1` writes `{color.brand.primary_1}` instead of `{color.brand.primary}` with "Group path + Token name".
- A reference writes the type prefix exactly as the key does, in the "Token name format" and with custom "Token prefixes". With "Kebab case" (the default) a reference is now `{line-height.body}` instead of `{lineHeight.body}`, which pointed to a key that does not exist; this covers every type with a two-word prefix, such as font size, letter spacing and border radius. "Snake case" and "Flat case" change the same two-word prefixes (`{line_height.body}`, `{lineheight.body}`). With "Constant case" and "Pascal case", references to every type change, such as `{COLOR.PRIMARY}` instead of `{color.PRIMARY}`. With "Camel case" and the default prefixes nothing changes; a custom prefix written in another format than the chosen one, such as `brand-color` with "Camel case", is now written in references as it is in keys: `{brandColor.…}`.
- With "Use token type prefixes" on (the default), tokens of types with different prefixes no longer add `_1`, `_2` to each other's keys. With "Single combined file", `line-height.heading.h1_1` becomes `line-height.heading.h1`, `typography.heading.h1_2` becomes `typography.heading.h1`, and a shadow `brand` next to a color `brand` becomes `shadow.brand` instead of `shadow.brand_1`. With "Separate files by type", a typography `heading/h1` that uses the line height `heading/h1` becomes `typography.heading.h1` instead of `typography.heading.h1_1`, or `_2` when it also uses a font size `heading/h1`.
- With "Alphabetical" sorting, when two tokens share a name (with "Group path + Token name" and "Collection + Group path + Token name": the same group path and name), the token that keeps the key without `_1` is now the one that "Default order" gives, in every "Token path structure". Before, a reference that sorted ahead of both could give the key to the other token. With "Collection + Group path + Token name", a `_1` on a token in a second collection now appears exactly when "Default order" adds it.
- With "Use token type prefixes" off, or when "Customize type prefixes" gives two types one prefix, "Separate files by type" now gives those types one set of `_1`, `_2`, as "Single combined file" does, so merging the files never puts two tokens under one key. With a typography `heading/h1` listed before the font size and the line height `heading/h1` that it uses, the line height moves from `heading.h1` to `heading.h1_1`, the typography and the font size keep their keys, and the typography's reference to the line height now points to a key that exists.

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