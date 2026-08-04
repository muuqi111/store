# @muuqi/storage

Local-first persistence for muuqi apps. **Empty on purpose.**

Every app in the store makes the same promise: no account, no server, your data
stays on your device. That promise needs one shared implementation rather than
six, covering the read/write wrapper, the schema versioning and migration when an
app's shape changes, and the export to JSON/CSV that the detail pages advertise.

Nothing is written yet because no app has been migrated to it.
