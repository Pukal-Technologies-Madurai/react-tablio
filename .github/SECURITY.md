# Security Policy

## Supported versions

Before 1.0, only the latest published minor version gets security fixes.

| Version | Supported |
|---|---|
| Latest 0.x minor | Yes |
| Older 0.x | No |

## Reporting a vulnerability

**Do not open a public issue.** Report it privately through [GitHub security advisories](https://github.com/Pukal-Technologies-Madurai/react-tablio/security/advisories/new).

Please include the affected version, a description of the problem, and steps or code that reproduce it. You can expect an acknowledgement within 3 working days and a plan within 10. We will credit you in the release notes unless you ask us not to.

## Scope

Areas that handle untrusted input are the most relevant:

- Rendering cell values. The grid renders values as text, not HTML, unless your own `render` function does otherwise.
- CSV export: `toCsv` can protect against formula injection with `protectFormulas`.
- Formulas (`@tablio/react/formulas`) evaluate numeric expressions without `eval`.
- Worker input (`@tablio/react/worker`) accepts data and field names only, never functions.
