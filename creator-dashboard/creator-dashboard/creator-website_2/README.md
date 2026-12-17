# Your website

- `index.html`: your website. Edit its text in `site.js` and replace pictures in `photos`.
- `dashboard.html`: the plain number board for any creator in `creators.js`.

Until the Instagram token works, the website shows the numbers saved in `site.js`, with their date.
Live numbers refresh by themselves, at most every 15 minutes.

## Put it online
1. Unzip this folder on your computer.
2. On github.com, create a new **private** repository called `creator-dashboard`.
3. Click **uploading an existing file**, then drag in everything *inside* this folder, including the `api` and `fonts` folders. Click **Commit changes**.
4. On vercel.com, sign in with GitHub, then **Add New > Project** and import `creator-dashboard`.
5. Before deploying, open **Environment Variables** and add:
   - Name: `YOUTUBE_API_KEY`
   - Value: your key
6. Click **Deploy** and open the link.

Never put the key inside any of these files.

## Connect Instagram
1. On developers.facebook.com open your app, then Use cases > Manage messaging & content on Instagram > Customize > API setup with Unified login. The app needs a business portfolio.
2. Create a configuration that includes `instagram_basic` and `instagram_manage_insights`.
3. Under Generate access tokens, add the Instagram account, accept the tester invite on instagram.com, then click Generate token. It is shown only once.
4. In Vercel, add an Environment Variable named `INSTAGRAM_TOKEN` with the token as its value.
5. Redeploy, then open `your-site.vercel.app`.

Check the token's expiry in the configuration preview. If it expires, generate a new one and replace it in Vercel.
For a second Instagram creator, use another setting name, such as `INSTAGRAM_TOKEN_PRIYA`, in `creators.js` and in Vercel.

## Private panel
Brands, commercials, reels, carousels and speaker sessions are edited in a private panel.
1. Create a Supabase project, open SQL Editor, paste all of `setup.sql` and click Run.
2. In Vercel add `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `PANEL_PASSWORD` (at least 12 characters), then redeploy.
3. Open the page whose file name starts with `studio-` and bookmark it. Nothing on the website links to it.

Keep this repository private, because the panel's address can be read from its file name.

## Connect YouTube Analytics
Watch time, age, gender, countries, cities, traffic and devices need the channel owner's permission. Until then the website shows dashes.
Add these in Vercel, then redeploy: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`. `YOUTUBE_API_KEY` must be there too.
Open `your-site.vercel.app/api/analytics` to see which one is missing or what is wrong. It never shows the values.

## Add a creator
Edit `creators.js`. Each creator gets a link such as `your-site.vercel.app/dashboard.html?c=demo`.
Saving the change on GitHub updates the site automatically.

## How the refresh works
The page checks for new numbers every minute. The server asks YouTube at most about once every
15 minutes per creator, when somebody has the page open. Each refresh uses 3 of your 10,000 free daily units.
YouTube rounds subscriber counts (335,420 shows as 335,000).

## If something is wrong
- "YOUTUBE_API_KEY is missing": add it in Vercel under Settings > Environment Variables, then redeploy.
- "No YouTube channel found": check the handle in `creators.js`.
- "YouTube did not answer": check that the key allows YouTube Data API v3.
- "The Instagram connection has expired": generate a new token and replace it in Vercel.
- "Views not ready": Instagram can take up to 48 hours to supply views.
- YouTube problems are explained in plain words at `your-site.vercel.app/api/stats`.
