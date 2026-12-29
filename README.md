# RetroAchievements for Steam Deck

See your RetroAchievements profile and what you have left to unlock, without leaving Game Mode. A
[Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin with a React and TypeScript
panel and a small Python backend.

**[Try the live demo](https://mariowork.github.io/retroachievements-decky/)** (sample data, in your browser)

| Dashboard                                                                                                             | Your games                                                                                                          | One game                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| <img src="docs/screenshots/dashboard.png" alt="Profile, points, rank, recent unlocks and recent games" width="260" /> | <img src="docs/screenshots/library.png" alt="The game list with its title, console and sort filters" width="260" /> | <img src="docs/screenshots/game.png" alt="A game's progress bar and its unlocked and locked achievements" width="260" /> |

_Made-up data, shown in the browser dev harness. Steam draws the buttons and menus a little differently._

## Features

- **Dashboard:** points, rank, recent unlocks and recently played games.
- **Your games:** filter by title or console, and sort by closest to finish.
- **Achievements:** unlocked and locked in one list, or only what's left.
- **Unlock notifications:** an optional Steam toast, within about two minutes of an unlock.
- **Works offline:** shows saved data and how old it is.

It only reads your progress. Unlocking still happens in your emulator.

## Install

You need [Decky Loader](https://decky.xyz) and a [RetroAchievements](https://retroachievements.org) account. The plugin
is not on the Decky store.

1. In Decky's settings, open **General** and turn on **Developer mode**.
2. Open the new **Developer** tab and find **Third-Party Plugins**.
3. Paste this URL and press **Install**:

   ```
   https://github.com/MarioWork/retroachievements-decky/releases/latest/download/retroachievements.zip
   ```

4. Open the plugin and enter your username and web API key (on retroachievements.org: **Settings** → **Keys**).

To update, install it again the same way. Your login is kept.

## Limits

- It lists only games you have progress on: the public API has no search across all games.
- It doesn't know which game is running, so you pick it yourself.

## Development

Needs Node 22+. Yarn is included in the repo.

```bash
yarn install
yarn dev      # the real UI in your browser
yarn check    # types, lint, format, tests and build (also needs Python 3.11, ruff and pytest)
```

Deploying to a Deck, architecture, tests and troubleshooting are in the [development notes](docs/development.md).

## License

BSD 3-Clause, see [LICENSE](LICENSE). Not affiliated with or endorsed by RetroAchievements. The RetroAchievements name,
API and image assets belong to them.
