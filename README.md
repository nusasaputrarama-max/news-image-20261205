# The World in One Day — 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/nusasaputrarama-max/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard)
[![reward](https://make.fun/badge/news-image-20261205/nusasaputrarama-max/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205)

A make.fun bounty entry for
[news-image-20261205](https://make.fun/bounty/news-image-20261205):
a program that draws one image summing up the world's news of
Saturday 5 December 2026.

## What it does

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper
front page — masthead, date band, a lead story on the F-16 down near the
Strait of Hormuz, six story panels and a Fort Hood execution strip — and
writes it to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png`
when run outside the grader).

The image is drawn entirely in code: a small PNG encoder (zlib + CRC32),
a 3×5 bitmap font designed for this page, and geometric pictograms. No
network, no clock, no randomness — two runs write byte-identical files.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The day's news in the image

- **Strait of Hormuz (lead)** — A US F-16 goes down near the strait;
  the pilot ejects off Oman and is rescued in under an hour by a drone
  boat, in good condition. No single cause is printed: Iran first
  claimed a shoot-down, then said friendly fire; WSJ and Pentagon
  sources suspect an Iranian missile; US Central Command says it is
  under investigation.
- **Ukraine** — Russia's overnight barrage fires 123 attack drones and
  25 cruise missiles at Kyiv, Kaniv and Zaporizhzhia; 4 are killed in
  Kyiv and Kaniv. A separate Friday-evening strike on Kyiv killed 2 and
  injured at least 11 — the two tolls are kept apart.
- **Washington** — John Bolton, 78, is sentenced to 6 months for
  mishandling classified information; a $2.25m fine is agreed and he
  reports to prison on 8 February 2027.
- **Cyber** — Hackers tied to China are suspected of using an AI tool
  called Artex to breach the CIA, FBI and Agriculture Department
  networks, NYT reports via Reuters.
- **Pakistan** — Militants storm Barrick's Reko Diq copper and gold camp
  in Balochistan, killing 5, wounding 14 and taking about 30 hostages.
- **China** — A semi-trailer catches fire in a highway tunnel in Fujian
  on Friday evening; 26 are killed.
- **Russia** — An explosion at the Sarov nuclear weapons research centre
  kills 5.
- **Fort Hood** — Nidal Hasan, who killed 13 at Fort Hood in 2009, is
  executed by firing squad, the first US military execution by firing
  squad since 1961.
- **Also** — Trump names Mike Waltz press secretary from 1 January;
  Nvidia misses an SEC deadline citing material weaknesses, shares down
  about 8 percent; Trump defends the Iran war at the Reagan Library;
  France halves Russian tourist visas from 2027; an Indian tanker is
  struck off Fujairah with all 33 crew safe; TSMC breaks ground on a
  fifth Arizona fab; OECD lifts its 2026 world GDP forecast to 3.2
  percent.

Headlines were verified against wire reports of 5 December 2026.

## License

MIT — see [LICENSE](LICENSE).
