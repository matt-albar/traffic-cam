# Intersection Watch: traffic & pedestrian stats

Public stats page for [Intersection Watch](https://matt-albar.github.io/personal.html#intersection), an AI traffic camera app.

**Live site:** https://matt-albar.github.io/traffic-cam/

## How to update the stats (about 2 minutes)

1. In the Intersection Watch app, export the data (**4. Traffic stats** tab → **Export to spreadsheet (CSV)...**). It makes a new folder in `Data\Exports`.
2. On GitHub, open this repo, click the **data** folder, then **Add file → Upload files**.
3. Drag in the four CSV files from the **For the website** folder inside that new export folder (those have your private notes removed). Click **Commit changes**.
4. Wait about a minute, then refresh the site.

## How to add a clip

1. In the app's **Clips** tab, click the clip and then **Show the file (to share it)**.
2. On GitHub, open the **clips** folder → **Add file → Upload files** → drag the `.mp4` file in → **Commit changes**.
3. The site picks it up automatically and labels it with the incident type and time.

To remove a clip, open it in the **clips** folder, click the **⋯** menu → **Delete file** → **Commit changes**.

## Before you upload

- Each clip's title bar shows **Name shown on clips** from the app's Settings tab, not your real intersection name. Clips saved before Dec 16, 2026 still show the real name, so only upload newer ones.
- Everything here is public. Incidents are flagged by software and can be wrong.

## Limits

GitHub's upload page takes files up to 25 MB. If `cars_through_intersection.csv` gets bigger than that after a few months, export a shorter date range.

`sample/` holds made-up data so the layout works before the first upload.
