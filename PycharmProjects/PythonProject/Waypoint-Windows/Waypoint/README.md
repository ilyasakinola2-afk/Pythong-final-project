# Waypoint for Windows

Waypoint is a personal planning and learning app. It runs locally in a browser and keeps data in a SQLite file beside the application. It works offline after Python is installed.

## Start Waypoint

1. Extract the whole ZIP to a folder you can write to. Keep the files together.
2. If Python is missing, install Python 3.10 or newer from [Python for Windows](https://www.python.org/downloads/windows/). No Python packages are required.
3. Double-click **Start Waypoint.cmd**. Keep its window open while you work. The app opens in your default browser.
4. On the first launch, open **Settings & data** to choose the **Mathematics 9709 route**. The initial route shows all papers while you decide which ones your school uses.

You can also start Waypoint with this command in PowerShell from the extracted folder.

    py -3 server.py

Use this command if Python is installed without the Windows launcher.

    python server.py

The default address is http://127.0.0.1:8765. If it does not open automatically, copy that address into Edge or Chrome. If the port is occupied, run **py -3 server.py --port 8766** and open the printed address. For a separate practice workspace, use **py -3 server.py --port 8766 --data-dir waypoint-practice**. Close the server with Ctrl+C to stop it.

## Included

- **USER-GUIDE.md** covers the six modules and file formats.
- **BACKUP.md** covers portable backups, checkpoints, migration and recovery.
- **TESTING.md** explains the automated checks.
- **ARCHITECTURE.md** describes the implementation and data model.
- **templates/** contains CSV and Markdown import examples and templates.
- **samples/** contains fictional example data. You can also choose **Explore fictional demo** on the overview to try the app in a temporary workspace.

Keep the **waypoint-data/** directory if you move the app. Your real records live in **waypoint-data/waypoint.sqlite3**. See **BACKUP.md** for the safe way to move the database.

## Cambridge syllabus sources

The catalog covers the official section and topic headings in paraphrased form, with dedicated rows for Physics practical skills. Use each subject's official syllabus and update PDF for full learning outcomes, exam details, and marking criteria.

- [Mathematics 9709, 2026–2027](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-mathematics-9709/)
- [Further Mathematics 9231, 2026–2027](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-mathematics-further-9231/)
- [Physics 9702, 2025–2027](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-physics-9702/)
