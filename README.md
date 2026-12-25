# Ballion

Free daily sports trivia where rarer answers score more. Play it at **[playballion.com](https://playballion.com)**.

![Ballion](ballion-social.png)

You get seven prompts, 25 seconds each. "Name a Super Bowl MVP" pays 10 for Tom Brady and 100 for Chuck Howley. Every point moves you up the stadium.

## What's in it

- **Modes:** daily climb, Archive, Unlimited, and Fumble Party (live multiplayer by room code)
- **Rarity scoring:** ranks athletes by how many language Wikipedias cover them, boosted for recent players, with career stats as a floor
- **Answer matching:** surnames, aliases and typos all count (edit distance)
- **Daily picker:** seeded by date, so everyone gets the same seven prompts in a balanced mix of sports
- **Stadium:** a retro 3D bowl in Three.js with custom crowd and firework shaders

## Stack

Vanilla JavaScript, Three.js, PeerJS, Supabase, Netlify

## What's in this repo

`src/` has the game engine and page. The answer data and backend config are stripped so nobody can look up today's board, which means this copy won't run on its own.
