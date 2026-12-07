# UBI AI Sandbox – Proof of Concept

A clickable demo of the AI Sandbox. Plain HTML, CSS and JavaScript: no server code, no database, no real AI calls.
All customers and data are fake, and AI answers are pre-written samples.

## Hosting
Upload the whole folder to any web server (e.g. AHY dev) and open `index.html`. Keep all files in one folder.

## Demo codes
- User sign-in code: **246810**
- Admin sign-in code: **135790**

## Access-code gate (whole demo)
Every page is covered by `gate.js`, which shows a code screen before any page content is shown.
It is not a real security control (anyone with the file can read the hash and brute-force offline) —
it's only meant to keep the demo link from being casually stumbled on.

**To change the access code:**
1. Pick a new code and compute its SHA-256 hash. In a terminal:
   ```
   printf '%s' 'your-new-code' | shasum -a 256
   ```
   (or, in a browser console: `crypto.subtle.digest('SHA-256', new TextEncoder().encode('your-new-code')).then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('')))`)
2. Open `gate.js` and replace the value of `CODE_HASH` near the top with the new hash.
3. That's it — no other file needs to change. Visitors who unlocked with the old code will be asked
   again next time their `ahy_gate` localStorage key is cleared or they use a different browser/device.

## Before presenting
Open the Admin portal (footer link "Admin portal", or `admin-login.html`) → **Reset demo** → **Reset demo data**.

## Demo flow (about 10 minutes)

**Sandbox user (e.g. a fintech partner)**
1. **Overview** – what the sandbox is: the five banking areas and the AI gateway checks.
2. **Request access** – fill in the form, pick the banking areas to test, tick the no-real-data promise. Leave one area unticked to show step 9.
3. **Waiting for approval** – approve it from the Admin portal, or use the demo shortcut on the page.
4. **My workspace** – enter code 246810. Shows your area, access key, end date and daily AI limit.
5. **Test data** – create fake data (IDs start with SYN-), then try the file with a real-looking Aadhaar: it is quarantined.
6. **Chat assistant** – ask a question, then click "Try: share an Aadhaar number" (blocked). Click "Simulate: customer opts out" to show the AI is not used.
7. **Mobile assistant** – switch between Normal, AI is slow (fallback shown) and Phone offline (nothing sent).
8. **Unusual activity**, **Fraud scoring**, **Collections** – click the AI button on each page to see results with reasons.
9. Open an area you were not given access to – access is suspended and an alert is raised.

**Admin portal** (footer link, code 135790)
1. Access requests – approve or reject, reinstate a suspended user, simulate expiry, revoke and wipe.
2. Alerts – personal data in a request, real-looking data in a file, attempts to open another area.
3. Audit log – filter by AI requests, blocked, access changes, or the archive of users who have left.
4. AI settings – change the model per use case; set the daily limit to 3 to show the gateway blocking.
5. Security, Customer data (consent record, erasure) and Reports (example results, access review).

**Offboarding**
"End my access" in the workspace, or "Simulate expiry" in Admin → the user fills in the written confirmation → Admin shows "Confirmation received".

## Notes
- Demo data is kept in each viewer's browser only.
- Figures in Reports and the Overview are example values for the demo.
