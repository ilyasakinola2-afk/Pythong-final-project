# Backup and restoration

## Download a portable backup

Open **Settings & data → Download backup**. The JSON contains all collections and workspace settings. Save copies with distinct names in another location, such as an external drive. The fictional demo exports its own data and labels the file accordingly.

## Restore a JSON backup

1. Download a backup of the workspace currently open, if you want to keep a separate copy.
2. Use **Settings & data → Restore backup** and choose the Waypoint JSON file.
3. Choose **Check file**. Waypoint validates the workspace, references, schedule and dependencies before showing the restore confirmation.
4. Choose **Restore workspace**. This replaces the current workspace. The live database keeps a checkpoint of the previous state.
5. Verify a few records and the selected 9709 route.

## Restore an automatic checkpoint

Open **View checkpoints**, choose an entry by date and select **Inspect**, then **Restore workspace** if you want to apply it. The checkpoints record the previous state before the first eligible save each UTC day and before a restore. The most recent 30 are kept in the same SQLite file. A separate downloaded backup can survive loss of the database.

## Move to another computer

Extract the app on the destination Windows computer, start it and restore your JSON backup. To carry the local checkpoints too, close Waypoint on both machines and copy the complete **waypoint-data/** directory to the same location relative to **server.py**. Copy the whole directory with the server stopped so the SQLite database and its companion files are consistent.

If an import file is rejected, correct the reported record using the template and try again. If the database has errors, preserve a copy of the entire data directory with the server stopped. Start Waypoint with a different **--data-dir** and restore your last usable JSON export there.
