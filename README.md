<img src="apps/server/public/favicon.svg" width="64" alt="Undoom logo">

# Undoom

<img src="apps/server/public/og.png" alt="Undoom: Stop the doom, keep the scroll.">

Undoom limits how long each session on a site or
app can last and requires a rest before the next one, synced across your Firefox,
Chrome and Android devices.

[Firefox](https://github.com/seriaati/undoom/releases/latest/download/undoom-firefox.xpi) | [Chrome](https://github.com/seriaati/undoom/releases/latest/download/undoom-chrome.zip) | [Android](https://github.com/seriaati/undoom/releases/latest/download/undoom.apk)

## Installing on Chrome

Undoom isn't on the Chrome Web Store, so Chrome has to load it from a folder:

1. Download `undoom-chrome.zip` and extract it to a folder you'll keep. Chrome runs the
   extension from that folder, so deleting it removes Undoom.
2. Open `chrome://extensions` and turn on **Developer mode** in the top right.
3. Click **Load unpacked** and select the extracted folder (the one with `manifest.json` in it).

Chrome won't update Undoom by itself. To update, extract the new zip over the same folder,
then click the reload button on Undoom's card in `chrome://extensions`. You stay signed in
and keep your limits.

## Motive

I scroll social medias occasionally, but algorithms today are so well-designed, that your brain just can't stop your eyes from sticking on to the apps. I don't think banning the apps completely is a good solution, because that just makes you want to scroll even more. For me, scrolling for a little while is fine, but not scrolling for 1~2 hours and waste my precious time. Hence Undoom's mechanism: You can scroll, but you will be cut off after a set amount of time, then you can keep scrolling once you took a break (to do other more meaningful things).

I've tried other blocking apps before, but they have problems:

1. They work by setting an amount of time you can use the app per day, but what happens is that you just use up all the quota in one long scrolling session. The point of Undoom is that you can scroll, for a short period of time. You can practically use the apps for infinite number of times, as long as you take the break in-between.
2. I don't really trust third-party apps to have accessibility permission on my phone.
3. They have paywalls for features that I want to use (like grouping apps).
4. They don't have cross-platform sync of sites and usage time.

## Screenshots

<table>
  <tr>
    <th colspan="2">Android</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/android.png" width="260" alt="Android app with a resting, an active and two ready limits"></td>
    <td align="center"><img src="docs/screenshots/android-blocked.png" width="260" alt="Android screen shown while YouTube is resting"></td>
  </tr>
  <tr>
    <th colspan="2">Firefox</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/extension-popup.png" width="300" alt="Firefox extension popup"></td>
    <td align="center"><img src="docs/screenshots/extension-blocked.png" width="400" alt="Firefox page shown while YouTube is resting"></td>
  </tr>
</table>
