# Import templates

Start with the corresponding CSV in this folder or download a fresh template from **Settings & data → Import & export**. Keep the header row and export as UTF-8 comma-separated CSV. Dates use YYYY-MM-DD. Times use HH:MM in 24-hour format. Use a period for decimal marks or costs, without currency symbols. Enter several prerequisites or weekdays separated by a vertical bar. Weekdays are 0 for Sunday through 6 for Saturday.

Use the values shown in a matching app form for any selection field. Booleans accept **true** or **false**. Keep references as exact IDs. Import topics before sessions and mistakes, and projects before engineering records. References within an engineering file can point to other rows in that same import. Export existing topics or projects to look up their IDs.

For admissions the minimum CSV field is **title**. The defaults are Scholarship, Researching and Estimated. Add **institution**, **deadline**, **certainty**, **eligibility**, **documents**, **currency**, **cost**, **contact** and **url** as available. The app recognizes several alternative headers such as Scholarship Name, Application deadline and University. Enter a three-letter code such as THB or USD whenever a cost is present. Leave an unknown date blank.

For notes, use **title**, **folder**, **tags** and **body**. Use a quoted CSV cell for multiline Markdown. For ordinary .md imports, the note title comes from the first level-one heading or filename. Waypoint lets you move the note to a folder after importing.

Leave the ID blank to add a new record. Reuse an ID to update an existing record. Blank CSV cells are omitted on import. To clear an existing field through import, put an empty string in JSON. For examples, see the **samples/** folder.
