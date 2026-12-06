# Enrich button through vArc

The Enrich action now sends `ferma.enrich.requested` via the public `varc runtime publish --input JSON` command, with a fresh UUID and one worker / one batch (500 candidate budget). The existing Zero launcher is selected under the owner home. The button reports publication acceptance, not execution success. Other job actions retain the scheduler path. Existing PM2 status/logs are read-only and may not describe event-triggered work; known scheduler hold/cooldown and current running status still gate the button. No automatic retry, scheduler mutation or private data committed. Requires running Zero with the Ferma brick selected and ready. Mac journey NOT_VERIFIED.

## Portable SDK cutover
SDK 0.15.0 30e960d and Self Zero flat CLI replace the former shell route. Hammerspoon composes the direct Publisher and bundled Seeds API. The generated SDK bundle is build output and is not committed; no Node SDK runtime in Hammerspoon. The existing Ferma event contract is unchanged. Device acceptance pending.
