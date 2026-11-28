# Pocket Pulse on Android + web: setup

```
iPhone Shortcut (bank SMS / Apple Pay) ──HTTPS──▶ Google Apps Script ──▶ Google Sheet
                                                          ▲
                        Pocket Pulse web app (any browser)┤
                        Pocket Pulse Android app (Galaxy Tab, with notifications)
```

Everything lives in **your own Google account**. There's no third-party server and nothing to pay for.

---

## 1. Create the backend (about 5 minutes, on a computer or the tab)

1. Go to **sheets.google.com**, create a blank spreadsheet and name it **Pocket Pulse**.
2. In the sheet, open **Extensions ▸ Apps Script**.
3. Delete everything in `Code.gs`. Paste the whole of
   [`web/dist/Code.gs`](web/dist/Code.gs), which you can open on GitHub and use the **Raw** / copy button. Press **Save** (💾).
4. In the function menu at the top, choose **`setup`** and press **▶ Run**.
   Allow the permissions (*Advanced ▸ Go to Pocket Pulse (unsafe) ▸ Allow*, which is normal for your own scripts).
5. Open **Execution log** and copy the **Secret key** it prints.
6. **Deploy ▸ New deployment ▸** ⚙️ **Web app**
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - **Deploy**, then copy the **Web app URL** (ends with `/exec`).
7. Your personal link is the **Web app URL + `?k=` + secret key**, e.g.
   `https://script.google.com/macros/s/AKfy…/exec?k=3f9a…`
   Open it in a browser and you should see Pocket Pulse. Keep this link private.

> **Updating later:** paste the new `Code.gs`, Save, then **Deploy ▸ Manage deployments ▸ ✏️ ▸ Version: New version ▸ Deploy**.
> The URL stays the same.

## 2. iPhone Shortcuts: send each bank SMS to Pocket Pulse

Edit each of your message automations (or create one with **Message contains `BHD`**):

1. Remove the old *Log Expense from Message* action.
2. Add **Get Contents of URL**:
   - **URL**: your Web app URL (the `/exec` one, **without** `?k=`)
   - **Method**: `POST`
   - **Request Body**: `JSON`, with these fields (type *Text* unless noted):

     | Key | Value |
     |---|---|
     | `k` | your secret key |
     | `text` | the trigger's **Message** variable |
     | `sender` | the trigger's **Sender** variable (optional) |
     | `bank` | a label such as `KFH` (optional; detected automatically when possible) |
     | `recordAs` | `expense` for spending-only rules, or `auto` |

**Apple Pay (Wallet "When Any Card is tapped")**: use the same action with
`k`, `kind` = `wallet`, `amount` = the trigger's **Amount**, `merchant` = **Merchant**, `card` = the card **Name**.

The automation still needs **Shortcuts notifications allowed** on the iPhone. You can hide them: keep *Allow Notifications* on and untick Lock Screen, Notification Centre and Banners.

**Test**: send yourself `BHD 0.100 has been debited from your account at TEST SHOP`. It should appear in the web app within seconds.

## 3. Galaxy Tab app

1. On the tab, open GitHub ▸ **Actions** ▸ **Android + Web** ▸ latest green run ▸ **Artifacts ▸ PocketPulse-android**
   and download it (it's a zip containing `PocketPulse.apk`).
2. Open `PocketPulse.apk`. If asked, allow installing apps from your browser / My Files (*Install unknown apps*).
3. Open **Pocket Pulse**, paste your personal link (`…/exec?k=…`) and tap **Connect**. Allow notifications.

New transactions and budget alerts show as notifications. The app checks every 15 minutes, which is the shortest interval Android allows for background work, and immediately whenever you open it.
Press **Back** on the main screen for *Reload / Change web app link*.

## What you can do in the web app (tab or any browser)

- **Overview**: net this month, income vs expenses, budget, safe-to-spend per day, categories, recent entries
- **Transactions**: category-first list with bank and time; search; filter by category, bank and dates; edit; delete;
  add manually or **paste a bank SMS**; attach a photo (saved to Drive in *Pocket Pulse attachments*)
- **Insights**: month / year / custom range; net, income, spent, per day; spending pace vs last month; breakdown by
  category, merchant, bank or weekday; monthly summary
- **Budgets**: daily, weekly, monthly, yearly or custom; this vs previous period; budget vs actual chart; alerts at your
  warning level and at 100%
- **Settings**: main currency (BHD), **PIN lock**, custom categories, CSV export, and your Shortcut details

**PIN lock** (Settings ▸ PIN lock ▸ Set a PIN, 4–8 digits): the web app then asks for the PIN when it opens and
after 5 minutes in the background, on every device. The server checks it, and only a salted hash is stored. Five
wrong tries lock PIN entry for 5 minutes. Your iPhone Shortcuts and the Android app's notifications keep working
without it. Forgot it? In Apps Script choose **`resetPin`** ▸ **▶ Run**, then set a new one in Settings.

The data is an ordinary Google Sheet, so you can also open it directly, filter it or build pivot tables.
