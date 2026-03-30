### [ntfy](https://github.com/warren-bank/crx-ntfy/tree/userscript/es6)

[Userscript](https://github.com/warren-bank/crx-ntfy/raw/userscript/es6/userscript/ntfy.user.js) to run in:
* the [WebMonkey](https://github.com/warren-bank/Android-WebMonkey) application
  - for Android
* the [Tampermonkey](https://www.tampermonkey.net/) web browser extension
  - for [Firefox/Fenix](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
  - for [Chrome/Chromium](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
* the [Violentmonkey](https://violentmonkey.github.io/) web browser extension
  - for [Firefox/Fenix](https://addons.mozilla.org/firefox/addon/violentmonkey/)
  - for [Chrome/Chromium](https://chrome.google.com/webstore/detail/violent-monkey/jinjaccalgkegednnccohejagnlnfdag)

#### Purpose

* support any instance of the [ntfy](https://github.com/binwiederhier/ntfy) open-source HTTP-based pub-sub notification service
  - by default, the following instances are enabled:
    * [https://ntfy.sh](https://ntfy.sh/)
    * [https://warren-bank-ntfy.onrender.com](https://warren-bank-ntfy.onrender.com/)
      - deployed to the [https://render.com](https://render.com/) [free-tier](https://render.com/docs/free) using [this recipe](https://github.com/warren-bank/render-web-services/tree/ntfy)
* automatically encrypt (sent) and decrypt (received) messages with a shared secret
  - all users authorized to read messages for a given topic should agree out-of-band to use the same passphrase
  - when a topic is configured to use a passphrase:
    * all messages are encrypted before being sent to the notification service
    * all encrypted messages received from the notification service are decrypted before being displayed

#### Legal

* copyright: [Warren Bank](https://github.com/warren-bank)
* license: [GPL-2.0](https://www.gnu.org/licenses/old-licenses/gpl-2.0.txt)
