# Frequently asked questions

## Is Verdict available now?
An alpha source candidate exists, but no verified release or public instance is available. See [ALPHA.md](ALPHA.md).

## What is Verdict?
A specialized Discord disciplinary moderation bot: warnings, sanctions, case histories, appeals, evidence, logs and staff tools.

## Is Verdict open source?
Yes, under the MIT License. Keep the copyright and permission notices when copying or redistributing substantial portions.

## What is a case ID?
A unique reference within a server for a recorded disciplinary action.

## Can warnings expire?
The intended design supports configurable expiration and revocation.

## Mute or timeout?
Mute uses configured role/channel permissions; timeout uses Discord's native restrictions.

## Can a banned member appeal?
A DM-based or other authenticated out-of-server workflow is planned, subject to Discord interaction availability. Closed DMs must not be treated as delivered.

## Can a moderator erase cases?
Normal staff workflows should revoke or archive, not silently delete audit history. Authorized retention and privacy deletion remain separate.

## Can punishments be automatic?
Optional escalation is planned. High-impact sanctions can require approval.

## Why might a command fail?
Missing staff or bot permissions, hierarchy restrictions, invalid arguments, rate limits or unavailable services.

## Will the bot support English and Spanish?
Both are planned, with per-server language settings.

## Does Verdict collect all messages?
No general message surveillance is planned. Evidence should be case-specific and access-controlled.

## Where do I report bugs?
Use GitHub Issues for non-sensitive reports. See the security policy for vulnerabilities.

## Can I host my own copy?
Yes, once the alpha passes build and integration checks. See [SETUP.md](SETUP.md).
