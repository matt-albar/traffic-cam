# Intersection Watch: traffic & pedestrian stats

Public stats page for [Intersection Watch](https://matt-albar.github.io/personal.html#intersection), an AI traffic camera app.

**Live site:** https://matt-albar.github.io/traffic-cam/

## How to update the stats (about 2 minutes)

1. In the Intersection Watch app, export the data (**4. Traffic stats** tab → **Export to spreadsheet (CSV)...**). It makes a new folder in `Data\Exports`.
2. On GitHub, open this repo, click the **data** folder, then **Add file → Upload files**.
3. Drag in the four CSV files from the **For the website** folder inside that new export folder (those have your private notes removed). Click **Commit changes**.
4. Wait about a minute, then refresh the site.

## How to add a clip (YouTube)

1. In the app's **Clips** tab, click the clip, then **Get ready for YouTube...**. It puts a copy in `Data\For YouTube` (cutting off the old title bar that older clips have) and opens a helper with a title and description to copy.
2. Click **Open YouTube**, drag the video onto the upload page, paste the title and description. Trim it in YouTube Studio (Editor → Trim) if you like.
3. Add the video to your playlist. Everything in that playlist shows on the site automatically.

**One-time setup:** on YouTube, make a playlist (Public or Unlisted), click **Share → Copy**, then on GitHub open **youtube.txt** → pencil icon → replace the example link with yours → **Commit changes**.

You can still drop `.mp4` files (up to 25 MB) into the **clips** folder; they show under the playlist.

## Before you upload

- Clips no longer have a title bar. Clips saved before Dec 17, 2026 have one with the real intersection name; **Get ready for YouTube** cuts it off.
- Everything here is public. Incidents are flagged by software and can be wrong.

## Limits

GitHub's upload page takes files up to 25 MB. If `cars_through_intersection.csv` gets bigger than that after a few months, export a shorter date range.

`sample/` holds made-up data so the layout works before the first upload.
