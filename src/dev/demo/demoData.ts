/**
 * Made-up RetroAchievements responses for the public demo. The shapes match the
 * real API, so the shipping parsers and views run unchanged.
 */

export const DEMO_USERNAME = "PixelMarmot";

interface DemoGame {
  readonly id: number;
  readonly title: string;
  readonly consoleName: string;
  readonly achievements: readonly (readonly [title: string, description: string, points: number])[];
  readonly unlocked: number;
}

const GAMES: readonly DemoGame[] = [
  {
    id: 1,
    title: "Moonlit Harbor",
    consoleName: "SNES",
    unlocked: 5,
    achievements: [
      ["First Light", "Light the harbor lamp", 5],
      ["Night Shift", "Finish a level after midnight", 10],
      ["Full Net", "Catch every kind of fish", 10],
      ["Calm Waters", "Cross the bay without a scratch", 25],
      ["Old Friends", "Talk to everyone on the pier", 5],
      ["Storm Chaser", "Beat the storm in under two minutes", 25],
      ["Keeper of the Light", "Finish the game", 50],
      ["Hidden Cove", "Find the secret beach", 10],
    ],
  },
  {
    id: 2,
    title: "Rocket Marmot",
    consoleName: "Mega Drive",
    unlocked: 4,
    achievements: [
      ["Lift Off", "Finish the first level", 5],
      ["Spare Parts", "Collect 100 bolts", 10],
      ["No Brakes", "Finish a level without stopping", 25],
      ["Moon Burrow", "Finish the game", 50],
    ],
  },
  {
    id: 3,
    title: "Dungeon of Tea",
    consoleName: "Game Boy Advance",
    unlocked: 2,
    achievements: [
      ["First Brew", "Make a cup of tea", 5],
      ["Loose Leaf", "Find all twelve teas", 10],
      ["Kettle Knight", "Beat the kettle boss", 25],
      ["Steeped in Glory", "Finish the game", 50],
      ["Two Sugars", "Win a fight with full health", 10],
    ],
  },
  {
    id: 4,
    title: "Paper Kart 64",
    consoleName: "Nintendo 64",
    unlocked: 1,
    achievements: [
      ["Paper Trail", "Win a race", 5],
      ["Origami Master", "Unlock every kart", 25],
      ["Clean Fold", "Win a cup without a crash", 25],
    ],
  },
];

const dayOf = (offset: number): string =>
  `2026-08-${String(20 - offset).padStart(2, "0")} 20:14:00`;

const badgeOf = (game: DemoGame, index: number): string => `${String(game.id)}0${String(index)}`;

const awardOf = (game: DemoGame): string =>
  game.unlocked === game.achievements.length ? "mastered" : "";

function gameProgress(gameId: number): unknown {
  const game = GAMES.find(({ id }) => id === gameId);
  if (game === undefined) return {};

  return {
    ID: game.id,
    Title: game.title,
    ConsoleName: game.consoleName,
    ImageIcon: `/Images/${String(game.id)}.png`,
    NumAwardedToUser: game.unlocked,
    NumAwardedToUserHardcore: game.unlocked,
    NumAchievements: game.achievements.length,
    Achievements: Object.fromEntries(
      game.achievements.map(([Title, Description, Points], index) => [
        index,
        {
          ID: game.id * 100 + index,
          Title,
          Description,
          Points,
          BadgeName: badgeOf(game, index),
          DisplayOrder: index,
          ...(index < game.unlocked
            ? { DateEarned: dayOf(index), DateEarnedHardcore: dayOf(index) }
            : {}),
        },
      ]),
    ),
  };
}

function recentAchievements(): unknown {
  return GAMES.slice(0, 1).flatMap((game) =>
    game.achievements.slice(0, game.unlocked).map(([Title, Description, Points], index) => ({
      AchievementID: game.id * 100 + index,
      Title,
      Description,
      Points,
      BadgeName: badgeOf(game, index),
      GameID: game.id,
      GameTitle: game.title,
      ConsoleName: game.consoleName,
      HardcoreMode: 1,
      Date: dayOf(index),
    })),
  );
}

const gameList = (): readonly Record<string, unknown>[] =>
  GAMES.map((game, index) => ({
    GameID: game.id,
    Title: game.title,
    ConsoleName: game.consoleName,
    ImageIcon: `/Images/${String(game.id)}.png`,
    NumAchieved: game.unlocked,
    NumPossibleAchievements: game.achievements.length,
    NumAwarded: game.unlocked,
    MaxPossible: game.achievements.length,
    LastPlayed: dayOf(index),
    MostRecentAwardedDate: dayOf(index),
    HighestAwardKind: awardOf(game),
  }));

export function demoResponse(
  endpoint: string,
  params: Readonly<Record<string, string | number>>,
): unknown {
  switch (endpoint) {
    case "API_GetUserProfile.php":
      return {
        User: DEMO_USERNAME,
        UserPic: "/UserPic/demo.png",
        TotalPoints: 4820,
        TotalTruePoints: 9614,
        MemberSince: "2021-03-04 10:00:00",
        Motto: "One more try",
      };
    case "API_GetUserSummary.php":
      return { Rank: 18342, TotalRanked: 96210 };
    case "API_GetUserRecentAchievements.php":
      return recentAchievements();
    case "API_GetUserRecentlyPlayedGames.php":
      return gameList();
    case "API_GetUserCompletionProgress.php":
      return { Total: GAMES.length, Results: gameList() };
    case "API_GetGameInfoAndUserProgress.php":
      return gameProgress(Number(params.g));
    default:
      return {};
  }
}

/** A drawn tile per image, grey when locked: the demo ships no RetroAchievements art. */
export function demoImage(url: string): string {
  const isLocked = url.includes("_lock");
  const seed = [...url.replace("_lock", "")].reduce(
    (total, character) => (total * 31 + character.charCodeAt(0)) % 997,
    7,
  );
  const hue = (seed * 47) % 360;
  const saturation = isLocked ? 0 : 60;
  const color = (hueShift: number, lightness: number): string =>
    `hsl(${String((hue + hueShift) % 360)} ${String(saturation)}% ${String(lightness)}%)`;

  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">` +
      `<rect width="96" height="96" fill="${color(0, 28)}"/>` +
      `<circle cx="${String(30 + (seed % 36))}" cy="38" r="20" fill="${color(40, 62)}"/>` +
      `<path d="M0 96L${String(28 + (seed % 20))} 52l22 24 16-14 30 34z" fill="${color(0, 45)}"/></svg>`,
  )}`;
}
