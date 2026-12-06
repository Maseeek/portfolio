---
slug: keep-safe
title: Keep Safe
tagline: Mobile browser handoff for AI coding agents.
summary: When a coding agent hits a login, 2FA or OAuth page, Keep Safe pauses it, streams the agent's browser to your phone over an end-to-end encrypted WebSocket, and hands the authenticated session back once you sign in.
card: Sign in to websites for your coding agents from your phone.
kind: Personal project
year: 2026
group: products
order: 3
facts:
  - [Role, Solo build]
  - [Security, "P-256 ECDH + AES-256-GCM E2EE, WebAuthn PRF vault"]
  - [Status, Live on Vercel (v0.15.4)]
stack: [TypeScript, React 19, Vite, Playwright, CDP, MCP, WebSockets, WebAuthn, Web Push, Vitest]
live: https://keep-safe-eight.vercel.app
repo: https://github.com/Maseeek/keep-safe
---

## The problem

Coding agents break down the moment a workflow hits a sign-in wall. You do not want to paste passwords into chat, and you do not want to give an agent your personal browser profile with every logged-in session already open.

Keep Safe splits the job in two. The agent pauses and asks for a login over MCP; you sign in on your phone against the agent's browser; the browser stays on your computer with the new session cookies, and the agent carries on without ever seeing your password.

## How the handoff works

Keep Safe is a five-package TypeScript monorepo (`apps/web`, `packages/bridge`, `packages/cli`, `packages/mcp`, `packages/shared`):

- An agent calls `request_login` over MCP (or HTTP) and waits on `wait_for_login`.
- The local Node.js bridge opens an isolated Chromium context (or attaches to a loopback `cdp_url` the agent passed) and sends a request to your phone, with optional Web Push notifications.
- You approve it on the hosted React 19 PWA, sign in, and tap **Done, hand back**.
- The bridge drains in-flight input, clears any leftover password fields across frames and popups, and returns the local debugging endpoint (`cdpUrl`) to the agent.

The Vercel app is static assets only. It holds no website cookies, no passwords and no agent keys.

## End-to-end encryption and pairing

A phone connects over a Cloudflare quick tunnel or Tailscale, so the transport itself cannot be trusted with login input or browser frames.

Pairing uses a single-use, ten-minute code shown as a QR code on the developer's machine. The QR link also carries a 128-bit SHA-256 fingerprint of the bridge's P-256 public key in the URL fragment, so the phone pins the key off the screen instead of trusting the tunnel on first use, and receives its revocable device key (30-day rolling expiry, stored on the bridge as a SHA-256 digest) sealed under ECDH.

Every WebSocket session derives forward-secret AES-256-GCM keys via HKDF-SHA-256 with monotonic nonces and AAD binding across both JSON control messages and binary screencast frames. Owner, paired-phone and agent keys are kept separate: an agent can request a login and poll for completion, never approve it or steer the browser.

## Signing in from a phone

Typing into a streamed desktop page on a phone is awkward, so Keep Safe opens login pages into a native form first. That works with mobile password managers and an optional phone-only vault encrypted under a key derived from a WebAuthn PRF passkey.

When a site needs a fuller view — CAPTCHAs, consent screens or OAuth flows — you can switch to the live browser stream. It runs CDP `Page.startScreencast` over binary WebSocket frames with RTT-aware pacing, crisp still frames when the page settles, off-thread decoding outside React state, and timestamped touch gesture forwarding.

## Getting past bot checks on Linux

Sites like Google reject sign-ins from Chromium launched with `--remote-debugging-port`. On Linux, when Chrome, `ffmpeg` and `Xvfb` or `Xephyr` are available, the bridge starts installed Chrome without debugging flags on a private X display (`MIT-MAGIC-COOKIE-1`), streams MJPEG frames, injects input over a minimal X11/XTEST client, and reads focused field types and origins over a private `dbus-daemon` + AT-SPI2 bus. It only reopens the temporary profile with CDP at handback.

## Boundaries and limits

Managed browsers route traffic through a local proxy that resolves DNS and blocks private and loopback addresses (including unwrapping NAT64 `64:ff9b::/96` addresses on DNS64 networks), disable downloads, and close at the handoff deadline (10 minutes default, 30 minutes max).

The repo ships with 500+ automated Vitest and Chromium tests covering auth role separation, E2EE replay/downgrade rejection, DNS blocking, password clearing and end-to-end sign-in flows. Full threat-model notes live in [docs/architecture.md](https://github.com/Maseeek/keep-safe/blob/main/docs/architecture.md).
