# optional-env-refs-demo

Small demo for [pi issue 13451](https://github.com/earendil-works/pi/issues/13451): optional env refs in config values.

## The problem (public, from the issue)

`Authorization: Bearer ${TOKEN}` throws when `TOKEN` is unset. An MCP server in `mcp.json` that has an optional token cannot then connect anonymously.

## What this does

- `${NAME?}` is optional. `${NAME}` and `$NAME` stay required.
- Header with an unset optional ref is left out whole (no `Bearer ` with nothing after it).
- In other values an unset optional ref becomes `""`.
- Required unset ref still throws, even next to an optional one.
- Empty env value counts as unset (same as pi today).

## Run

Node 22.6+ (strip types), no dependencies:

    node --test

## What it does not do

It is a standalone sketch, not a patch to pi. It has no shell `!command` values and no pi code. I did not open a PR: pi asks for a maintainer `lgtm` first.
