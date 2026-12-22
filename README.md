# FlowBridge

Companion controls · by Mudassir Abbas

Practice mode runs everywhere. For a real phone use your own Windows PC and trusted Android device. The receiver remains on loopback and only sends four fixed shortcuts per supported app. There is no arbitrary command or text input.

## Connect

1. Stop practice mode. In PowerShell in this folder run $env:FLOW_DESKTOP='yes' then node server.mjs. Keep the printed code private. If your device policy blocks PowerShell scripts, use practice mode.
2. With Android platform tools installed and an already authorized USB debugging connection, run adb reverse tcp:4319 tcp:4319. On that phone open http://127.0.0.1:4319 and enter the pairing code. Do not expose this port over Wi-Fi.
3. Focus a PowerPoint slideshow, Chrome, Edge, Firefox, VS Code, Notepad or VLC on the PC. Tap Detect active app on the phone to update the deck. The receiver checks focus again before sending a key. Avoid typing fields. Shortcuts depend on the app's current mode and keymap.
4. Disconnect and stop the receiver. Run adb reverse --remove tcp:4319. Codes expire on disconnect, after six failed attempts or after a 30-minute paired session. Restart for another session.

The browser stores the session only in memory. This is designed for one connected client. Practice simulates actions without invoking Windows. See [USB port forwarding](https://developer.chrome.com/docs/devtools/remote-debugging/local-server/).

## Launch

Use Node.js 24 or newer. No package downloads are required. Extract the folder first. On Windows double-click **Start.cmd**, or run `node server.mjs` from this folder and open [the workspace](http://127.0.0.1:4319). Stop with Ctrl+C. Change the PORT environment variable when launching manually to pick another port.

## Verification and internals

Run `node --test test.mjs`. The suite checks the engine, a real HTTP round trip, local origin controls and storage behavior. The front end is in index.html, style.css and ui.js. The server calls run(input) in engine.mjs. See the sample object in test.mjs for a request. POST /api/run accepts JSON up to 8 MiB, with the X-Session value from the local page. Responses provide a title and project-specific fields.

Automatic result storage is off. Protect any files you export. This single-user tool listens on loopback. Do not expose it through a public tunnel or share the session token.
