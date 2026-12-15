# UEB Braille Maps

SRE evaluates UEB rules over its semantic tree. The checked-in character map is
generated from the stock MathCAT crate pinned in [mathcat.json](mathcat.json).
SRE builds and runs with its usual JavaScript toolchain.

To update to a published stable MathCAT version:

```sh
pnpm mathcat:ueb --update <version>
pnpm mathcat:ueb --check
pnpm build
pnpm test tests/actions/ueb.test.ts
```

The maintenance command uses curl and tar to read the official crate. It verifies
the archive against the crates.io checksum, records the version and regenerates
the Unicode map. Review the map diff and verify changed braille output against
native MathCAT for that release. The importer uses the fallback of contextual
character rules because SRE handles context in its own rule engine.

The command flags changes to MathCAT's UEB structural rules and definitions.
Review those YAML changes against [SRE's UEB rules](rules/ueb.json) and its UEB
post-processing in [braille_store.ts](../../ts/rule_engine/braille_store.ts).
Port applicable changes and add regression cases in the existing UEB fixtures.

MathCAT is distributed under the MIT licence. See [NOTICE](../../NOTICE) for
attribution and licence text.
