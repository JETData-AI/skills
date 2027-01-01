# Changelog

## [1.0.2] - 2027-01-01

Fixed: a button that leads to another page of the app opened a new window that asked to sign in again. It now opens in the same window, also in the local preview. For an app built with 1.0.0 or 1.0.1: install this version, put its kit in `jet-kit`, and run `node jet-kit/kit.mjs <spec>.mjs --pages` once for each app. Records and specs stay as they are. Also: when JET refuses a save, the page now says which field and why.

## [1.0.1] - 2026-12-16

JET is described as a managed data platform that keeps your data secure while you use AI to build apps; Claude works with the rights of the person signed in.

## [1.0.0] - 2026-12-09

First release of JET Starter as a skill package. Same guide and the same build kit as `JET-Starter-1.0.0.md`.
