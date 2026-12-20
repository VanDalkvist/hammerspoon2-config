# Ferma timed receipt cleanup

Scope: remove unreachable unscheduled receipt rendering. Both Import and Publish are timed; Enrich on the old manual catalog has always used Audit and does not read a scheduler receipt. Preserve that catalog transition, live timed validation, manual vArc action, and test export. Update the old checkout reference to managed Audit.

Acceptance: the old parser fails the timed-only negative test; the updated parser rejects it while the old manifest still shows Audit progress and manual action. Run the existing Ferma job fixture including the real panel HTML. No scheduler or Mac changes.
