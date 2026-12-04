### CSS in JS Exporter Release Notes
All the updates to this exporter are documented in this file.

## 2.5.0 - 2026-12-02

### 🚀 New

Easing tokens export to `easing.ts`: a curve as `'cubic-bezier(0.42, 0, 0.58, 1)'` and Hold as `'steps(1, end)'`, with references to other Easing tokens and each theme's own values. Style file names and Token prefixes get an Easing entry (`easing.ts`, `easing`).

With Generate empty style files on, an empty `easing.ts` is written too, like the files of other token types with no tokens.

### 🐞 Fixed

An alias that points to another alias in the same file is now declared after the alias that it points to. When a chain of aliases was listed out of order, the exporter declared an alias before the alias that it points to, and the file threw "Cannot access before initialization" when it loaded.

## 2.4.1 - 2026-11-30

### 🐞 Fixed

Colors in the HSL formats are written as `hsl(222, 84%, 52%)` and `hsla(222, 84%, 52%, 0.256)`. They were `hsl(222%, 84%, 52%)`, with a percent on the hue, which browsers do not accept, so the color did not show.

## 2.4.0 - 2026-11-25

### 🚀 New

New "Repeated words" setting in Token names. "Remove all" (default) writes a word repeated inside one token or group name once again, as before 2.3.0: "Super super token" exports as `colorSuperToken`. "Remove where names meet" keeps the 2.3.0 names. If two tokens now share a name, for example "Fast-fast themed ref" and "Fast themed ref" → `durationFastThemedRef` and `durationFastThemedRef_copy_1`, pick "Remove where names meet" or "Keep all". "Keep all" also keeps a word repeated where a group meets the token name or the token type prefix meets a group: "Neutral 500" in the "Neutral" group exports as `colorNeutralNeutral500`.

## 2.3.0 - 2026-11-23

### 🐞 Fixed

A word repeated inside one token or group name now stays in the key: "Fast-fast themed ref" and "Fast themed ref" get `durationFastFastThemedRef` and `durationFastThemedRef` instead of one of them getting a `_copy_1` suffix. `durationFastThemedRef` now always belongs to "Fast themed ref". Tokens and groups with a repeated word inside one name get new keys after this update.

## 2.2.0 - 2026-11-16

### 🐞 Fixed

Colors that reference another color with their own opacity, and shadows with their own opacity, export as the resolved color, for example `'#ff000066'`, instead of the invalid `rgba(${…}, 0.4)`.

## 2.1.5 - 2026-11-09

### 🐞 Fixed

Border and gradient tokens whose color references a color token now use that token directly instead of the invalid `rgba(${…}, 1)`.

## 2.1.4 - 2026-05-05

### 🐞 Fixed

Fixed invalid TypeScript output when "Export only themed tokens" is enabled — themed files now correctly import or inline references to non-overridden tokens instead of emitting undefined identifiers.

## 2.1.0 - 2025-03-12

### 🚀 New

Added automatic write-back functionality that allows saving generated variable names back to tokens:
- New option to enable/disable automatic write-back of generated names
- Configurable custom property name where the generated names will be saved
- Helps maintain consistency between design tokens and generated code

## 2.0.0 - 2025-02-10

### 🚀 New

This is the initial release of the CSS in JS Exporter. The exporter is built on the new export engine and is part of the Pulsar 2.0 release.

The CSS in JS exporter comes with extensive configuration options that allow you to customize the output format. Before modifying the code itself, check the configuration options - it's likely you can achieve your desired output through configuration alone.

The generated output is compatible with popular CSS-in-JS libraries like Emotion and Styled Components, allowing seamless integration into your applications.

Key features include:
- Support for all token types (colors, typography, spacing, etc.)
- Multiple color format options (HEX, RGB, HSL, OKLCH)
- Various token naming conventions (camelCase, constantCase, etc.)
- Flexible theming and branding support
- Customizable file organization