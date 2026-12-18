# Security model

## Threat model

ToolBox runs entirely in the visitor's browser. The realistic risks are:

| Risk | Mitigation |
| --- | --- |
| User text rendered as HTML (XSS) | Output goes into `<textarea>`/`<pre>`/`textContent` only; formatted HTML/XML is never injected |
| Formatting tools executing user code | No `eval`, `new Function`, `innerHTML` with user input, or `dangerously`-style rendering |
| Malicious file input | Files are parsed as data; size caps (5–50 MB) bound memory; decode failures surface as errors |
| Secret leakage | Keys never leave memory; AES keys are generated locally; nothing is logged or stored |
| Third-party data exposure | Only `external-api` tools call out, each names its provider on the page |
| Regex DoS | The tester aborts matching after a 50 ms budget |
| Diff blowup | 4000-line cap per side, documented in the UI |
| Storage tampering | Corrupt `localStorage` payloads fall back to defaults instead of throwing |

## What is deliberately absent

- No `v-html` anywhere in the codebase.
- No analytics, no ad scripts, no third-party fonts or CDNs.
- No server, so no request logs and no server-side data store.
- No fabricated network results: CORS-blocked probes report "status hidden (CORS)" rather than
  inventing a 200.

## Cryptography

All primitives come from Web Crypto (`crypto.subtle`, `crypto.getRandomValues`):

- Hashing: SHA-1/256/384/512. SHA-1 is labelled **unsafe** in the UI and is present only for legacy
  comparisons.
- HMAC-SHA while the key stays in a non-extractable `CryptoKey`.
- AES-256-GCM with a fresh 96-bit IV per encryption; decrypt failures are reported as failures
  (GCM verifies the auth tag, so tampering cannot silently succeed).
- Passwords/UUIDs use `getRandomValues` with rejection sampling so there is no modulo bias.

MD5 is intentionally not offered.

## Deployment headers

GitHub Pages does not allow custom response headers, so hardening relies on the markup itself:

- no inline event handlers, no `javascript:` URLs
- `rel="noopener"` on generated download links
- assets are same-origin only (no external scripts to whitelist)

If you later move to a host that supports headers, add:

```
Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://ipwho.is https://cloudflare-dns.com; object-src 'none'; base-uri 'self'; form-action 'none'
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
```

`connect-src` must list the two network providers used by `services/network.ts`, or those tools will
stop working.

## Reporting

Security issues should be reported privately to the maintainers rather than in a public issue.
