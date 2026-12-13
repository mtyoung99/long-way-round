# The Long Way Round for Android

The Long Way Round as a real Android app. It runs fully offline, and settings, rooms in progress, the Workshop and results stay on the phone.

## Install or update
GitHub builds the app every time the game or this folder changes.

1. On your phone, open **https://github.com/mtyoung99/long-way-round/releases/latest**.
2. Tap **LongWayRound.apk** to download it, then open it.
3. The first time, Android asks you to allow installs from your browser. Allow it, then tap **Install**.

Later builds install over the old one and keep your progress.

## How it works
The game is the web app at the top of the repo. The build copies `index.html`, `js/` and `fonts/` into the app, and `MainActivity.kt` shows it in a WebView with the back button and long-press shortcuts for the next room, the house map and the Workshop.

The signing key (`app/longwayround.keystore`) is kept in the repo so that every build can update the installed app. That's fine for a personal app; it would need to move to a private GitHub secret before publishing on the Play Store.

A small bridge (window.LongWayApp) gives a soft vibration as the chain grows and when a chore is done. Leaving the app saves the room in progress.
