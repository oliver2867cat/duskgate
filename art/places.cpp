// places <out folder> <width> <height> <aa> name ...
// The dungeons you fight in (one per element), the Last Gate, and the title picture's background.
// Portrait frames: the horizon sits a little over a third of the way down, and light comes from the back,
// so whatever stands in the middle is rimmed by it and the lower half stays dark enough for text.
#include "core.h"
#include "pieces.h"
#include "rooms.h"

/* ---------- places ---------- */

static void flame(Sculpt& S, Look& L) {
  int rock = S.mat(lit(skin(0x3a3230, 0x120e0e, ROCK, .05f, .9f, .62f), rgb(0xff5a14) * 4, .10f, .8f)), floor = S.mat(lit(skin(0x2c2422, 0x0d0a0a, GROUND, .07f, .8f, .5f), rgb(0xff4a0c) * 5, 1.1f, .5f));
  int lava = S.mat(lit(skin(0x401408, 0x1c0602, SMOOTH, .06f, 1.6f, .6f), rgb(0xff5410) * 2.6f, 1.6f, 1.1f, .5f)); ground(S, floor);
  for (int s : {-1, 1}) { basalt(S, rock, {s * edge(-1.4f, 1.12f), 0, -1.4f}, .7f, 16, .2f, 1.5f, .24f); basalt(S, rock, {s * edge(2.6f, 1.06f), 0, 2.6f}, 1.2f, 32, .5f, s < 0 ? 4.6f : 3.4f, .28f); basalt(S, rock, {s * edge(7.5f, .98f), 0, 7.5f}, 1.7f, 40, 1.4f, s < 0 ? 5.6f : 7.6f, .34f); basalt(S, rock, {s * edge(13, .8f), 0, 13}, 2.4f, 44, 1.6f, 8, .44f); }
  basalt(S, rock, {.4f, 0, 16}, 3, 50, .8f, 4.4f, .5f);
  for (int i = 0; i < 26; i++) { float z = S.rng.r(1.5f, 13), x = edge(z, S.rng.r(-1, 1)); fang(S, rock, {x, 2.2f + .46f * (z + 7.4f), z}, S.rng.r(.7f, 2.6f), S.rng.r(.2f, .5f)); }
  int crust = S.mat(lit(skin(0x2a100a, 0x0e0504, ROCK, .05f, 1.6f, .7f), rgb(0xff5410) * 3, .9f, 1.7f, .06f)), core = S.mat(lit(skin(0x401408, 0x1c0602, SMOOTH, .03f, 2, .6f), rgb(0xff7a1c) * 2.2f, .8f, 2, .8f));
  for (float x : {-2.4f, 2.9f}) { // each fall is a braid of thin streams, some already cooling
    float z = x < 0 ? 11.f : 12.6f; S.group(.05f);
    for (int i = 0; i < 9; i++) { float dx = S.rng.r(-.36f, .36f), dz = S.rng.r(-.2f, .2f), r = S.rng.r(.045f, .13f); std::vector<V> p; std::vector<float> q; for (int j = 0; j <= 6; j++) { p.push_back({x + dx * (.55f + .1f * j) + S.rng.r(-.06f, .06f), 11.f - j * 1.82f, z + dz - .05f * j}); q.push_back(r * (.7f + .1f * j)); } S.tube(i % 3 == 0 ? crust : i % 3 == 1 ? core : lava, p, q, 14); }
    S.group(.25f); S.ell(lava, {x, 0, z - .8f}, {1.3f, .13f, .8f}); S.group(.02f); for (int i = 0; i < 9; i++) boulder(S, crust, {x + S.rng.r(-1.3f, 1.3f), .06f, z - S.rng.r(.7f, 1.7f)}, S.rng.r(.12f, .3f)); S.halo({x, .5f, z - .7f}, .55f, rgb(0xff5a14), .5f);
  }
  S.group(.12f); for (int i = 0; i < 9; i++) S.ell(lava, {-3.4f + i * .85f, -.06f, 7.4f + .7f * std::sin(i * 1.1f)}, {.72f, .12f, .4f}); rubble(S, rock, 34, .5f, 1, -2.4f, 10, .08f, .34f);
  for (int i = 0; i < 26; i++) { float z = S.rng.r(-2, 10); S.halo({edge(z, S.rng.r(-.9f, .9f)), S.rng.r(.3f, 6), z}, .022f, rgb(0xff7a20), 2); }
  lampAt(L, {-2.2f, 1.6f, 9.6f}, V{9, 2.3f, .4f} * 3.4f, 3.4f, .8f); lampAt(L, {2.8f, 1.6f, 11}, V{9, 2.3f, .4f} * 3.4f, 3.6f, .8f); lampAt(L, {0, .7f, 7.2f}, V{9, 2.1f, .35f} * 1.5f, 2.4f, .9f); moon(L, {-.4f, .8f, -1}, V{.17f, .2f, .34f}); moon(L, {0, -1, .2f}, V{.5f, .1f, .02f}, .7f);
  L.haze = V{.17f, .032f, .008f}; L.mist = V{.03f, .006f, .0015f}; L.mistTop = 1.2f;
}

static void thorn(Sculpt& S, Look& L) {
  int bark = mats(S, 0x3a332a, 0x14110d, BARK, .06f, .7f, .8f), moss = S.mat(lit(skin(0x2c3a24, 0x10170e, GROUND, .1f, .9f, .85f), rgb(0x58d83a) * 2, .22f, .9f)), stone = mats(S, 0x4e5450, 0x1c201e, ROCK, .05f, 1, .8f), spike = mats(S, 0x4a4030, 0x1a150f, BONE, .01f, 1, .5f); ground(S, moss);
  auto root = [&](std::vector<V> p, float r) { std::vector<float> q; for (size_t i = 0; i < p.size(); i++) q.push_back(r * (1 - .55f * i / (p.size() - 1.f))); S.group(.09f); S.tube(bark, p, q, 16); S.group(.02f); thorns(S, spike, p, q, int(p.size() * 7), r * .95f, r * .17f); };
  root({{-2.9f, -.3f, .4f}, {-2.0f, 2.0f, .8f}, {-2.35f, 3.8f, 1.4f}, {-1.2f, 5.2f, 2}, {1.1f, 5.6f, 2.5f}}, .4f); root({{3.5f, -.3f, 2.2f}, {2.55f, 2.1f, 2.5f}, {2.95f, 4.3f, 2.9f}, {1.8f, 6.2f, 3.3f}, {-.7f, 6.9f, 3.7f}}, .5f);
  root({{-4.4f, -.2f, 6}, {-3.3f, 3, 6.4f}, {-2, 5.8f, 7}, {1, 6.9f, 7.6f}, {3.3f, 4.8f, 8}, {4.4f, -.2f, 8.4f}}, .5f); root({{-3.4f, -.3f, 11}, {-3.1f, 4, 11.4f}, {-.8f, 7.8f, 12}, {2.6f, 6, 12}, {3.8f, -.3f, 12.4f}}, .5f);
  root({{-2.3f, -.1f, -2.4f}, {-1.7f, .36f, -2}, {-1.2f, .1f, -1.2f}, {-1.7f, -.2f, -.3f}}, .15f); root({{2.4f, -.1f, -1.8f}, {1.8f, .5f, -1.4f}, {1.3f, .1f, -.5f}, {1.7f, -.2f, .8f}}, .17f);
  pillar(S, stone, {-2.7f, 0, 10}, 5.2f, .42f); pillar(S, stone, {2.7f, 0, 10}, 2.6f, .42f, true); pillar(S, stone, {-3.1f, 0, 4.2f}, 1.7f, .36f, true); pillar(S, stone, {3.9f, 0, 6.4f}, 4.8f, .4f); arch(S, stone, {-2.4f, 0, 15}, {2.4f, 0, 15}, 4, .36f); for (int s : {-1, 1}) pillar(S, stone, {s * 2.4f, 0, 15}, 4, .4f); rubble(S, stone, 30, .5f, 1, -2.4f, 11, .08f, .3f);
  S.group(); int fern = S.mat(skin(0x46603a, 0x1a2816, SMOOTH, 0, 1, .7f, .8f)), cap = S.mat(eyeMat(rgb(0x7dff5a), 3.4f));
  for (int i = 0; i < 40; i++) { float z = S.rng.r(-2.6f, 8), x = edge(z, S.rng.r(.55f, 1.05f)) * (i % 2 ? 1 : -1); for (int j = 0; j < 7; j++) { float a = j * .9f + i; S.horn(fern, {x, 0, z}, polar(a, .7f, 1), polar(a, 1, -.3f), S.rng.r(.26f, .52f), .026f, 4, .4f, {0, 1, 0}); } }
  for (int i = 0; i < 24; i++) { float z = S.rng.r(-2, 9); V p{edge(z, S.rng.r(.45f, .95f)) * (i % 2 ? 1 : -1), S.rng.r(.05f, .18f), z}; S.ell(cap, p, {.04f, .025f, .04f}); S.halo(p, .08f, rgb(0x4fe02a), .5f); }
  for (int i = 0; i < 18; i++) { float z = S.rng.r(-1, 9); S.halo({edge(z, S.rng.r(-.9f, .9f)), S.rng.r(.5f, 5), z}, .02f, rgb(0x9cff6a), 1.6f); }
  S.shaft({1.4f, 10, 11}, {-.8f, 0, 7}, .5f, 1.6f, V{.30f, .62f, .26f}, .11f); S.shaft({-1.8f, 10, 11}, {-3, 0, 8}, .3f, 1, V{.3f, .62f, .26f}, .10f);
  lampAt(L, {0, 4.4f, 16.4f}, V{2.2f, 8, 2.4f} * 7, 5, 1); lampAt(L, {.6f, 7.2f, 9}, V{2.6f, 6, 2.2f} * 2.6f, 4, .7f); moon(L, {.35f, 1, .5f}, V{.18f, .4f, .17f}); moon(L, {-.4f, .8f, -1}, V{.15f, .19f, .26f});
  L.haze = V{.022f, .085f, .03f}; L.mist = V{.006f, .022f, .009f}; L.mistTop = 1.5f;
}

static void stone(Sculpt& S, Look& L) {
  int rock = mats(S, 0x5c5046, 0x211b17, ROCK, .05f, .8f, .8f), floor = mats(S, 0x40372f, 0x181411, GROUND, .06f, .8f, .8f), slab = mats(S, 0x51483f, 0x1f1a16, ROCK, .02f, 1.4f, .7f), iron = S.mat(steel(0x3c3734, 0x16130f, .45f)), rune = S.mat(lit(skin(0x51483f, 0x1f1a16, ROCK, .02f, 1.4f, .75f), rgb(0xff9a30) * 4, .55f, 1.2f)); ground(S, floor); paving(S, slab, 120, 4.6f, -5, 12);
  for (int i = 0; i < 5; i++) for (int s : {-1, 1}) {
    float z = -.6f + i * 3.4f, x = s * edge(z, .97f); bool br = (i + (s > 0)) % 4 == 1; S.group(.02f); float h = br ? 2.2f + .3f * i : 10; S.box(i % 2 ? rock : rune, {x, h * .5f, z}, {.5f, h * .5f, .5f}, .05f); S.box(rock, {x, .3f, z}, {.7f, .34f, .7f}, .06f);
    if (!br) { for (float y : {3.4f, 6.2f}) S.box(rock, {x, y, z}, {.64f, .16f, .64f}, .04f); } else for (int j = 0; j < 6; j++) boulder(S, rock, {x + S.rng.r(-.6f, .6f), S.rng.r(.1f, .5f) + (j < 2 ? h : 0), z - S.rng.r(.4f, 1.6f)}, S.rng.r(.2f, .44f));
  }
  // a buried king: only the crowned head of the statue is still above ground
  int face = S.mat(lit(skin(0x5c5046, 0x211b17, ROCK, .035f, .7f, .8f), rgb(0xff9a30) * 4, .3f, .7f)), eye = S.mat(eyeMat(rgb(0xffb45a), 8)); S.group(.3f, .12f);
  S.ell(face, {0, 3.55f, 15}, {2.2f, 2.9f, 2}); S.ell(face, {0, 1.35f, 14.6f}, {1.6f, 1.9f, 1.6f}); S.cone(face, {0, 4.05f, 13.2f}, {0, 2.55f, 12.5f}, .2f, .36f); S.box(face, {0, 1.87f, 13.0f}, {.62f, .1f, .26f}, .09f); S.box(face, {0, 1.53f, 13.02f}, {.5f, .11f, .26f}, .1f); S.ell(face, {0, 0.75f, 13.2f}, {.62f, .5f, .5f});
  for (int s : {-1, 1}) { S.cone(face, {s * .25f, 4.07f, 12.95f}, {s * 1.7f, 4.3f, 13.7f}, .27f, .24f); S.ell(face, {s * 1.2f, 2.75f, 13.5f}, {.55f, .42f, .5f}); S.cone(face, {s * .36f, 2.65f, 12.95f}, {s * .95f, 1.45f, 13.3f}, .12f, .1f); S.cut({s * .82f, 3.57f, 12.95f}, {.56f, .27f, .62f}); } S.cut({0, 1.7f, 12.75f}, {.66f, .045f, .4f});
  S.group(); for (int s : {-1, 1}) { S.box(eye, {s * .82f, 3.53f, 13.42f}, {.3f, .055f, .08f}, .04f, {1, s * .12f, 0}); S.halo({s * .82f, 3.53f, 13.1f}, .26f, rgb(0xff9a30), .5f); }
  S.group(.03f); for (int i = -5; i <= 5; i++) { float a = i * .27f; V p{2.3f * std::sin(a), 5.15f - .05f * std::fabs(i), 15 - 2.15f * std::cos(a)}; S.box(rock, p, {.36f, .3f, .2f}, .05f, {std::cos(a), 0, std::sin(a)}); if (i % 2 == 0) S.horn(rock, p + V{0, .2f, 0}, {std::sin(a) * .3f, 1, 0}, {std::sin(a) * .1f, 1, 0}, 2.1f - .13f * std::abs(i), .34f, 6); else S.ell(rune, p - V{0, 0, .2f}, {.14f, .14f, .1f}); }
  for (int s : {-1, 1}) { S.box(rock, {s * 2.7f, .5f, 14.4f}, {1.1f, 1, 1.1f}, .2f, {1, s * .3f, .2f}); S.box(rock, {s * 1.5f, .3f, 12.9f}, {.6f, .5f, .5f}, .15f, {1, s * -.2f, .3f}); }
  chain(S, iron, {-2.6f, 7.4f, 3}, {2.9f, 6.6f, 5.6f}, 1.5f, .11f); chain(S, iron, {-3.2f, 8.4f, 6}, {-1.2f, 9.8f, 9}, 1.1f, .12f); chain(S, iron, {3.4f, 7.6f, 6}, {1.6f, 10, 10}, 1.2f, .12f); rubble(S, rock, 40, .45f, 1, -2.6f, 11, .08f, .36f);
  S.shaft({2.6f, 11, 9}, {-.8f, 0, 6}, .5f, 1.5f, V{.9f, .55f, .24f}, .10f); S.shaft({.6f, 11, 12}, {-2.4f, 0, 9.4f}, .4f, 1.3f, V{.9f, .55f, .24f}, .08f);
  lampAt(L, {.6f, 9.4f, 10}, V{8, 4.6f, 1.9f} * 5, 4.6f, .8f); lampAt(L, {-2.6f, 1, 11}, V{8, 3.6f, 1} * 1.6f, 2.6f, .5f); lampAt(L, {2.8f, 1, 9}, V{8, 3.6f, 1} * 1.4f, 2.4f, .5f); moon(L, {.6f, 1, .3f}, V{.3f, .2f, .12f}, .2f); moon(L, {-.4f, .8f, -1}, V{.16f, .18f, .26f});
  L.haze = V{.085f, .045f, .018f}; L.mist = V{.017f, .010f, .005f}; L.mistTop = 1.3f;
}

static void storm(Sculpt& S, Look& L) {
  int rock = mats(S, 0x42435a, 0x151621, ROCK, .06f, .8f, .55f), slab = mats(S, 0x4a4c60, 0x191b26, ROCK, .025f, 1.3f, .34f), iron = S.mat(steel(0x6a6c7a, 0x24252f, .3f)), win = S.mat(eyeMat(rgb(0xffc850), 5));
  S.group(); S.box(slab, {0, -.3f, 1}, {2.3f, .3f, 8}, .03f); for (int i = 0; i < 40; i++) S.box(slab, {S.rng.r(-1.9f, 1.9f), .01f, S.rng.r(-5, 8)}, {S.rng.r(.3f, .6f), .05f, S.rng.r(.3f, .6f)}, .02f, {1, S.rng.r(-.015f, .015f), S.rng.r(-.06f, .06f)}); S.box(slab, {-.7f, -.4f, 11}, {1.2f, .3f, 1.4f}, .05f, {1, .06f, .1f}); S.box(slab, {.7f, -.7f, 13.6f}, {1.1f, .3f, 1}, .05f, {1, -.1f, .2f});
  for (int s : {-1, 1}) for (int i = 0; i < 6; i++) { float z = -2.4f + i * 2; if (s > 0 && i == 3) continue; S.group(.015f); S.box(slab, {s * 2.1f, .4f, z}, {.17f, .5f, .17f}, .03f); S.horn(iron, {s * 2.1f, .86f, z}, {0, 1, 0}, {s * .1f, 1, 0}, .7f, .06f, 4); if (i < 5 && !(s > 0 && i == 2)) chain(S, iron, {s * 2.1f, .75f, z}, {s * 2.1f, .75f, z + 2}, .28f, .06f); }
  for (int i = 0; i < 18; i++) { float z = S.rng.r(4, 18), x = edge(z, S.rng.r(.62f, 1.05f)) * (i % 2 ? 1 : -1), h = S.rng.r(1.6f, 6.5f); S.group(.12f); for (int j = 0; j < 4; j++) S.horn(rock, {x + S.rng.r(-.6f, .6f), -2.5f, z + S.rng.r(-.6f, .6f)}, {S.rng.r(-.12f, .12f), 1, 0}, {S.rng.r(-.14f, .14f), 1, 0}, h + 2.5f - j * .8f, .95f - .12f * j, 7); }
  S.group(.05f); S.box(rock, {0, 1.6f, 17}, {1.5f, 3.4f, 1.2f}, .1f); for (int s : {-1, 1}) { S.cone(rock, {s * 1.7f, -1, 17}, {s * 1.7f, 6.6f, 17}, .62f, .5f); S.cone(rock, {s * 1.7f, 6.6f, 17}, {s * 1.7f, 9.6f, 17}, .64f, .02f); S.cone(rock, {s * 3, -1, 17.6f}, {s * 3, 4, 17.6f}, .5f, .4f); S.cone(rock, {s * 3, 4, 17.6f}, {s * 3, 6.4f, 17.6f}, .52f, .02f); } S.cone(rock, {0, 4.6f, 17}, {0, 7.6f, 17}, .8f, .66f); S.cone(rock, {0, 7.6f, 17}, {0, 11.4f, 17}, .84f, .02f);
  S.group(); for (int s : {-1, 1}) for (int j = 0; j < 3; j++) S.box(win, {s * 1.7f, 2.6f + j * 1.3f, 16.42f}, {.06f, .2f, .05f}, .02f); S.box(win, {0, 2.4f, 15.76f}, {.24f, .5f, .05f}, .1f); S.box(win, {0, 6.4f, 16.24f}, {.07f, .26f, .05f}, .02f);
  S.bolt({-4.4f, 12, 15}, {-3.0f, 2.4f, 16}, rgb(0xe8dcff), .5f, 18, .30f, .022f); S.bolt({-3.9f, 7.8f, 15.4f}, {-5.2f, 3.6f, 16}, rgb(0xcdb8ff), .36f, 10, .16f, .013f); S.bolt({4.4f, 12, 16}, {3.2f, 6.8f, 17}, rgb(0xe8dcff), .45f, 12, .22f, .018f); S.halo({-3.8f, 9.4f, 16}, 2, rgb(0x9a86ff), .035f); S.halo({4, 10, 17}, 1.6f, rgb(0x9a86ff), .03f);
  lampAt(L, {-3.6f, 7, 13.4f}, V{5, 4.8f, 9} * 3, 4.8f, .7f); lampAt(L, {3.8f, 8.4f, 14}, V{5, 4.8f, 9} * 2, 4.6f, .7f); lampAt(L, {0, 2.2f, 14.6f}, V{8, 5, 1.6f} * 1.1f, 2.6f, .4f); moon(L, {-.6f, .9f, .5f}, V{.24f, .26f, .5f}, .16f); moon(L, {.3f, .8f, -1}, V{.15f, .17f, .3f});
  L.haze = V{.055f, .05f, .13f}; L.hazeFall = 1.6f; L.mist = V{.013f, .012f, .032f}; L.mistTop = 1;
}

static void tide(Sculpt& S, Look& L) {
  int block = mats(S, 0x455860, 0x162026, ROCK, .045f, .9f, .45f), water = S.mat(skin(0x0a2430, 0x040f16, SMOOTH, .028f, .55f, .09f)), weed = S.mat(skin(0x23463a, 0x0c1c17, SMOOTH, .006f, 1, .4f, .5f)), rune = S.mat(lit(skin(0x455860, 0x162026, ROCK, .045f, .9f, .5f), rgb(0x3ad0ff) * 4, .4f, 1)); ground(S, water);
  S.group(.03f); for (int i = 0; i < 9; i++) S.box(block, {S.rng.r(-.8f, .8f), .02f, -3.6f + i * 1.8f}, {S.rng.r(.7f, 1.1f), .1f, S.rng.r(.5f, .75f)}, .05f, {1, S.rng.r(-.04f, .04f), S.rng.r(-.15f, .15f)});
  for (int i = 0; i < 5; i++) for (int s : {-1, 1}) { float z = -.2f + i * 3.1f, x = s * edge(z, .92f), z2 = z + 3.1f; bool br = (i * 2 + (s > 0)) % 5 == 2; pillar(S, (i + s) % 2 ? block : rune, {x, -.2f, z}, br ? 2.0f : 4.4f + .3f * i, .4f + .02f * i, br); if (!br && i < 4) arch(S, block, {x, 0, z}, {s * edge(z2, .92f), 0, z2}, 4.6f + .3f * i, .26f); }
  for (int i : {2, 4}) { float z = -.2f + i * 3.1f, x = edge(z, .92f); arch(S, block, {-x, 0, z}, {x, 0, z}, 4.6f + .3f * i, .34f); } steps(S, block, 6, 2.8f, 13.4f, .2f, .4f); S.group(.05f); S.box(block, {0, 2, 16.6f}, {1.1f, 1, .6f}, .1f); S.ell(rune, {0, 3.5f, 16.6f}, {.7f, .7f, .7f}); for (int s : {-1, 1}) S.horn(block, {s * 1.1f, 1.4f, 16.6f}, {s * .6f, 1, 0}, {-s * .5f, 1, 0}, 3.6f, .34f, 9);
  S.group(); for (int i = 0; i < 70; i++) { float z = S.rng.r(-.4f, 12); V p{edge(z, S.rng.r(.72f, 1.05f)) * (i % 2 ? 1 : -1), S.rng.r(4, 5.2f) + z * .22f, z}; S.horn(weed, p, {S.rng.r(-.2f, .2f), -1, 0}, {0, -1, 0}, S.rng.r(.6f, 2.2f), .045f, 7, .4f, {0, 0, 1}); } rubble(S, block, 26, .5f, 1, -2.6f, 10, .1f, .32f);
  S.shaft({.6f, 11, 13}, {-.5f, 0, 9.4f}, .6f, 1.8f, V{.2f, .66f, 1.f}, .11f); S.shaft({-1.8f, 11, 10}, {-2.6f, 0, 6.6f}, .3f, 1.1f, V{.2f, .66f, 1.f}, .10f); S.halo({0, 3.5f, 15.6f}, .9f, rgb(0x38c8ff), .28f); for (int i = 0; i < 26; i++) { float z = S.rng.r(-1, 11); S.halo({edge(z, S.rng.r(-.9f, .9f)), S.rng.r(.3f, 5), z}, .022f, rgb(0x8af0ff), 1.5f); }
  lampAt(L, {0, 4, 14.8f}, V{1.2f, 5, 9} * 5.4f, 5, .8f); lampAt(L, {0, 8.6f, 8}, V{1.4f, 4.6f, 8} * 2.2f, 4.4f, .8f); moon(L, {-.3f, 1, .4f}, V{.12f, .3f, .46f}, .2f); moon(L, {.4f, .8f, -1}, V{.13f, .18f, .28f});
  L.haze = V{.010f, .05f, .095f}; L.mist = V{.003f, .013f, .022f}; L.mistTop = 1.3f;
}

static void lastGate(Sculpt& S, Look& L, bool title) {
  V hot = title ? rgb(0xd6f2ff) : rgb(0xf6e2ff), cool = title ? rgb(0x1470ff) : rgb(0x7a2cff);
  int rock = mats(S, 0x34343f, 0x0e0f15, ROCK, .05f, .8f, .42f), slab = S.mat(skin(0x2b2c35, 0x0c0d12, ROCK, .022f, 1.2f, .26f)), claw = S.mat(lit(skin(0x2a2934, 0x0b0a10, ROCK, .05f, .7f, .4f), cool * 4, .16f, 1)); ground(S, slab); paving(S, slab, 64, 5, -4.6f, 8);
  float gz = title ? 10.5f : 12, R = title ? 3.5f : 3.4f, cy = R + (title ? 1.5f : 1.3f); steps(S, slab, 7, title ? 3.4f : 3.6f, gz - 3.6f, .17f, .42f); ringGate(S, {0, cy, gz + .2f}, R, hot, cool, title ? .62f : .6f);
  for (int i = 0; i < 5; i++) for (int s : {-1, 1}) {
    float z = -.8f + i * 2.7f, x = s * edge(z, .95f);
    if (title) { bool br = i % 3 == (s > 0); pillar(S, rock, {x, 0, z}, br ? 1.6f + .3f * i : 7 + i * .5f, .34f + .03f * i, br); continue; }
    S.group(.05f); S.cone(claw, {x, 0, z}, {x * .98f, 3.4f + i * .5f, z}, .36f + .03f * i, .24f); S.horn(claw, {x * .98f, 3.2f + i * .5f, z}, {0, 1, 0}, {-s * .8f, 1, 0}, 2.8f + .2f * i, .28f, 8); for (int j = 0; j < 4; j++) S.horn(claw, {x, .7f + j * .9f, z}, {-s * 1.f, .5f, -.3f}, {-s * .3f, 1, 0}, .7f, .1f, 5);
    if (i % 2) { float fx = x - s * .9f; S.group(.01f); S.cone(rock, {fx, 0, z}, {fx, 1.0f, z}, .07f, .05f); S.cone(rock, {fx, .98f, z}, {fx, 1.18f, z}, .08f, .2f); S.flame({fx, 1.18f, z}, {fx, 1.8f, z}, .13f, .02f, rgb(0xf0e0ff), rgb(0x7a30ff), .8f, .7f); lampAt(L, {fx, 1.6f, z}, V{3, 1.4f, 7} * .9f, 1.3f, .2f); }
  }
  rubble(S, rock, 46, .5f, 1, -2.8f, 8, .07f, .34f);
  if (title) { S.group(.05f); for (int i = 0; i < 24; i++) { float z = S.rng.r(10, 18), x = edge(z, S.rng.r(.72f, 1.1f)) * (i % 2 ? 1 : -1); S.horn(rock, {x, -.4f, z}, {S.rng.r(-.2f, .2f), 1, 0}, {S.rng.r(-.2f, .2f), 1, 0}, S.rng.r(2.4f, 8), S.rng.r(.5f, 1.1f), 6); } for (int i = 0; i < 14; i++) { float z = S.rng.r(5, 10); boulder(S, rock, {edge(z, S.rng.r(-.95f, .95f)), S.rng.r(6.4f, 9.5f), z}, S.rng.r(.1f, .4f)); } }
  for (int i = 0; i < 11; i++) { float a = i * .571f; V d{std::cos(a), std::sin(a), 0}; S.bolt(V{0, cy, gz - .2f} + d * R, V{0, cy, gz - .9f} + d * (R * S.rng.r(1.25f, 1.65f)), title ? rgb(0x8fd0ff) : rgb(0xd0a0ff), .3f, 9, .12f, .013f); }
  for (int i = 0; i < 24; i++) { float z = S.rng.r(-1, 9); S.halo({edge(z, S.rng.r(-.95f, .95f)), S.rng.r(.3f, 6), z}, .02f, title ? rgb(0x8fd0ff) : rgb(0xd0a0ff), 1.6f); }
  lampAt(L, {0, cy, gz - 1}, cool * 34 + V{2, 2, 3}, 4.6f, 1.4f); moon(L, {-.7f, .9f, .2f}, title ? V{.13f, .17f, .30f} : V{.13f, .11f, .24f}); moon(L, {.3f, .8f, -1}, V{.12f, .14f, .22f});
  L.haze = title ? V{.012f, .042f, .13f} : V{.045f, .014f, .12f}; L.hazeFall = 2; L.mist = title ? V{.004f, .013f, .036f} : V{.013f, .005f, .034f}; L.mistTop = 1.5f;
}

int main(int n, char** v) {
  std::string out = v[1]; int W = atoi(v[2]), H = atoi(v[3]), aa = atoi(v[4]);
  for (int i = 5; i < n; i++) {
    std::string k = v[i]; Place P; ready(P, k);
    using F = void (*)(Sculpt&, Look&, Cam&); static const std::pair<const char*, F> rooms[] = {{"hall", hall}, {"crypt", crypt}, {"lane", lane}, {"registry", registry}, {"throne", throne}, {"chair", chair}, {"vacant", vacant}, {"broken", broken}, {"seated", seated}, {"dawn", dawn}, {"chapel", chapel}, {"stage", stage}, {"vault", vault}, {"door", door}}; F room = nullptr; for (auto& r : rooms) if (k == r.first) room = r.second;
    if (room) room(P.S, P.L, P.C); else if (k == "flame") flame(P.S, P.L); else if (k == "thorn") thorn(P.S, P.L); else if (k == "stone") stone(P.S, P.L); else if (k == "storm") storm(P.S, P.L); else if (k == "tide") tide(P.S, P.L); else lastGate(P.S, P.L, k == "title");
    P.S.prepare(210); Image I = render(P.S, P.L, P.C, W, H, aa, 1, 9); auto px = finish(I, P.L, true); writeRaw(out + "/" + k + ".raw", px, W, H); printf("%s %d shapes\n", k.c_str(), int(P.S.prims.size())); fflush(stdout);
  }
}
