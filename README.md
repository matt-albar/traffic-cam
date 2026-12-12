# Intersection Watch: traffic & pedestrian stats

Public stats page for [Intersection Watch](https://matt-albar.github.io/personal.html#intersection), an AI traffic camera app.

**Live site:** https://matt-albar.github.io/traffic-cam/

## How to update the stats (about 2 minutes)

1. In the Intersection Watch app, export the data (**4. Traffic stats** tab → **Export to spreadsheet (CSV)...**). It makes a new folder in `Data\Exports`.
2. On GitHub, open this repo, click the **data** folder, then **Add file → Upload files**.
3. Drag in the four CSV files from the **For the website** folder inside that new export folder (those have your private notes removed). Click **Commit changes**.
4. Wait about a minute, then refresh the site.

## How to add a clip

1. In the app, open the clip and click **Make a shareable copy** (blurs licence plates and faces). It saves next to the original as `..._shareable.mp4`.
2. On GitHub, open the **clips** folder → **Add file → Upload files** → drag the `_shareable.mp4` file in → **Commit changes**.
3. The site picks it up automatically and labels it with the incident type and time.

To remove a clip, open it in the **clips** folder, click the **⋯** menu → **Delete file** → **Commit changes**.

## Before you upload

- Only upload the blurred `_shareable` copies.
- Shareable copies and highlight reels show **Name on shared videos** (app's Settings tab) in their title bar instead of your real intersection name. Leave it empty to show no place at all.
- Everything here is public. Incidents are flagged by software and can be wrong.

## Limits

GitHub's upload page takes files up to 25 MB. If `cars_through_intersection.csv` gets bigger than that after a few months, export a shorter date range.

`sample/` holds made-up data so the layout works before the first upload.
