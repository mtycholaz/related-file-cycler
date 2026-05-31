# Related File Cycler

Cycles through files in the same folder that share the same base name and differ by extension/suffix.

Useful for workflows such as:

- `sample-component.component.ts`
- `sample-component.component.html`
- `sample-component.component.scss`
- `sample-component.component.spec.ts`
- `sample-component.component.stories.ts`

## Command

- `Cycle Related File Forward`
- `Cycle Related File Backward`

## Default Keybinding

- Forward (Windows/Linux): `Ctrl+Alt+A`
- Backward (Windows/Linux): `Ctrl+Shift+Alt+A`
- Forward (macOS): `Cmd+Alt+A`
- Backward (macOS): `Cmd+Shift+Alt+A`

## Settings

- `relatedFileCycler.preset`: dropdown preset (`angular`, `react`, `vue`, `svelte`, `nestjs`, `generic`, `custom`)
- `relatedFileCycler.preferredOrder`: suffix ranking list
- `relatedFileCycler.singleExtensionSuffixes`: suffixes treated as one-part extensions
- `relatedFileCycler.rootAnchors`: anchor segments for primary root detection

## Development

```bash
npm install
npm run compile
```
