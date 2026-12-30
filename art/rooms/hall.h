#pragma once
#include "../pieces.h"

// The great hall of Duskhall at night. It runs away from you along x, so that the grain of boards and beams lies the right way:
// x is depth, y is up, z is across. The hearth is on the left (-z), the windows are on the right (+z).
static void hall(Sculpt& S, Look& L, Cam& C) {
  const float yaw = 2.2f * PI / 180; C.eye = {-7.4f, 1.9f, -.6f}; C.at = C.eye + V{std::cos(yaw), 0, std::sin(yaw)} * 7.4f;
  int oak = mats(S, 0x54412f, 0x1c140e, BARK, .016f, 1.1f, .66f), board = mats(S, 0x5a4532, 0x20160f, BONE, .0028f, 1, .42f), plank = mats(S, 0x6a5038, 0x33231a, BONE, .0026f, 1.2f, .5f), stone = mats(S, 0x655e56, 0x2a2622, ROCK, .026f, 1.2f, .8f), plaster = mats(S, 0x6c645a, 0x4c453d, HIDE, .014f, .7f, .9f);
  int iron = S.mat(steel(0x3c3834, 0x14120f, .45f)), st = S.mat(steel(0x9a9ca6, 0x5b5d66, .3f, .0015f)), wax = S.mat(skin(0xe4d6b8, 0xa89470, SMOOTH, .004f, 3, .4f)), wick = S.mat(eyeMat(HOT, 9)), soot = mats(S, 0x4a4038, 0x1c1714, ROCK, .02f, 1.5f, .9f), ember = S.mat(lit(skin(0x20120c, 0x0a0605, BARK, .02f, 1.6f, .8f), EMBER * 6, 1.4f, 7, .1f)), cloth = S.mat(skin(0x7a211d, 0x4a1412, CLOTH, .010f, 1.5f, .8f, .6f)), clay = mats(S, 0x6a5442, 0x33261c, SMOOTH, .004f, 3, .5f), trim = S.mat(skin(0x9a7c44, 0x5a431f, CLOTH, .006f, 2, .7f, .5f));
  const float W = 2.8f, far = 12.9f;
  // floor boards, laid in uneven lengths
  S.group(); for (int i = 0; i < 21; i++) { float z = -W + (i + .5f) * 2 * W / 21, x = -5 - S.rng.r(0, 2); while (x < far) { float l = S.rng.r(2.6f, 5); S.box(board, {x + l * .5f, -.05f + S.rng.r(-.008f, .006f), z}, {l * .5f - .006f, .05f, W / 21 - .005f}, .012f, {1, 0, 0}, {0, 1, S.rng.r(-.012f, .012f)}); x += l; } }
  // walls: stone to the sills, plaster above, tall windows cut through on the right
  S.group(0, .02f); S.box(stone, {4, .95f, W + .07f}, {9, .98f, .08f}, .02f); S.box(plaster, {4, 3.7f, W + .07f}, {9, 1.8f, .07f}, .02f);
  for (int i = 0; i < 4; i++) { float x = 1.9f + i * 3; S.box(0, {x, 3.1f, W + .1f}, {.75f, 1.25f, .6f}, .01f, {1, 0, 0}, {0, 1, 0}, true); S.cut({x, 4.35f, W + .1f}, {.75f, .55f, .6f}); }
  S.group(); for (int i = 0; i < 4; i++) { float x = 1.9f + i * 3; for (int j = 0; j < 5; j++) S.cone(iron, {x - .76f, 2.35f + j * .5f, W + .08f}, {x + .76f, 2.35f + j * .5f, W + .08f}, .015f, .015f); S.box(stone, {x, 1.87f, W - .02f}, {.86f, .06f, .1f}, .02f); }
  S.group(); S.box(stone, {4, .95f, -W - .2f}, {9, .98f, .2f}, .02f); S.box(plaster, {4, 3.7f, -W - .2f}, {9, 1.8f, .16f}, .02f); S.box(plaster, {far + .2f, 4, 0}, {.2f, 4.4f, W + .14f}, .02f);
  // the roof: boards, purlins and a row of old trusses
  S.mirrorOn = true; S.group();
  V sl = norm(V{0, 3.0f, -W}), up = norm(V{0, W, 3.0f}); for (int i = 0; i < 11; i++) S.box(board, V{4, 5.36f, W + .1f} + sl * (.2f + i * .4f) + up * .24f, {9.2f, .1f, .194f}, .01f, {1, 0, 0}, up);
  for (float t : {.36f, .7f}) { S.group(); V p = V{0, 5.2f, W} + sl * (t * 4.1f); S.cone(oak, p + V{-5, 0, 0}, p + V{far, 0, 0}, .08f, .08f); }
  for (int i = 0; i < 6; i++) {
    float x = -2.6f + i * 3; S.group(.04f);
    S.box(oak, {x, 2.6f, W - .1f}, {.13f, 2.7f, .14f}, .03f); S.cone(oak, {x, 5.16f, W}, {x, 5.08f, 0}, .17f, .15f); S.cone(oak, {x, 5.2f, W + .1f}, {x, 8.2f, 0}, .13f, .11f); S.cone(oak, {x, 5.2f, .1f}, {x, 6.8f, 1.35f}, .08f, .08f);
    S.tube(oak, {{x, 3.1f, W - .16f}, {x, 4.1f, W - .42f}, {x, 4.8f, W - 1.0f}, {x, 5.05f, W - 1.7f}}, {.1f, .11f, .1f, .08f}, 7);
    S.mirrorOn = false; S.cone(oak, {x, 5.1f, 0}, {x, 8.2f, 0}, .12f, .1f); S.mirrorOn = true;
  }
  S.mirrorOn = false;
  // the hearth: a great stone hood on two short pillars, open on the near side
  const float h0 = 3.95f, h1 = 6.1f, hz = -1.05f, sill = .4f, lint = 1.95f; S.group(.01f);
  for (int i = 0; i < 5; i++) S.box(stone, {h0 - .1f + (i + .5f) * .48f, sill * .5f, (hz + .2f - W) * .5f}, {.235f, sill * .5f, (hz + .2f + W) * .5f + S.rng.r(-.02f, .02f)}, .04f);
  for (float x : {h0 + .16f, h1 - .16f}) { S.cone(stone, {x, sill, hz - .17f}, {x, lint - .1f, hz - .17f}, .12f, .11f); S.box(stone, {x, sill + .08f, hz - .17f}, {.17f, .09f, .17f}, .03f); S.box(stone, {x, lint - .1f, hz - .17f}, {.2f, .1f, .2f}, .03f); }
  S.box(oak, {(h0 + h1) * .5f, lint + .1f, hz - .14f}, {(h1 - h0) * .5f + .1f, .11f, .14f}, .03f); S.box(oak, {h0 + .14f, lint + .1f, (hz - W) * .5f}, {.14f, .11f, (hz + W) * .5f}, .03f);
  for (int j = 0; j < 12; j++) { float y = lint + .16f + j * .3f, t = clamp((j - 1) / 8.f), x0 = mix(h0, h0 + .6f, t), x1 = mix(h1, h1 - .6f, t), z1 = mix(hz, -1.9f, t); int n = 4; for (int i = 0; i < n; i++) { float a = mix(-W, z1, float(i) / n), b = mix(-W, z1, float(i + 1) / n), k = i && i < n ? (j % 2 ? .06f : -.06f) : 0; S.box(stone, {(x0 + x1) * .5f + S.rng.r(-.02f, .02f), y + .1f, (a + b) * .5f + k * .5f}, {(x1 - x0) * .5f, .143f, (b - a) * .5f - .008f}, .03f); } }
  S.group(); S.box(soot, {(h0 + h1) * .5f, 1.1f, -W + .03f}, {(h1 - h0) * .5f, .9f, .06f}, .02f); for (int j = 0; j < 5; j++) S.box(soot, {h1 - .1f, sill + .16f + j * .31f, -2.05f}, {.12f, .15f, .74f}, .03f);
  V fire{5.1f, sill, -1.9f}; S.group(.02f); for (int i = 0; i < 7; i++) { float a = i * .5f; V p = fire + V{S.rng.r(-.3f, .3f), .07f + .08f * (i / 3), S.rng.r(-.12f, .12f)}, d = norm(V{std::cos(a), .1f, std::sin(a)}); S.cone(ember, p - d * .38f, p + d * .38f, .065f, .055f); }
  for (int i = 0; i < 9; i++) { V p = fire + V{S.rng.r(-.35f, .35f), .1f, S.rng.r(-.4f, .4f)}; S.flame(p, p + V{S.rng.r(-.05f, .05f), S.rng.r(.35f, .9f), 0}, .17f, .04f, HOT * 1.8f, EMBER, 2.2f); } S.halo(fire + V{0, .35f, 0}, .8f, EMBER, .5f);
  S.group(.02f, .02f); { V p{4.75f, 1.42f, -2.15f}; S.ell(iron, p, {.2f, .17f, .2f}); S.ring(iron, p + V{0, .1f, 0}, {0, 1, 0}, .17f, .022f); chain(S, iron, p + V{0, .28f, 0}, p + V{0, 1, 0}, 0, .035f); S.group(); S.tube(iron, {p + V{0, .1f, -.17f}, p + V{0, .28f, 0}, p + V{0, .1f, .17f}}, {.012f, .012f, .012f}, 8); } // the pot
  // the table, with what is left of supper
  const float ty = .8f, tz = -1.45f; S.group(0, .004f); for (int i = 0; i < 3; i++) S.box(plank, {-.9f, ty - .04f, tz + (i - 1) * .33f}, {3.8f, .04f, .16f}, .012f);
  for (int i = 0; i < 46; i++) { float a = i % 5 == 0 ? S.rng.r(.9f, 1.9f) : S.rng.r(-.45f, .45f); S.cut({S.rng.r(-3.2f, 2.4f), ty, tz + S.rng.r(-.44f, .44f)}, {S.rng.r(.05f, .26f), S.rng.r(.01f, .02f), S.rng.r(.004f, .009f)}, {std::cos(a), 0, std::sin(a)}); } // scars
  S.cut({-1.6f, ty, tz + .5f}, {.09f, .05f, .05f}); S.cut({.5f, ty, tz + .5f}, {.05f, .04f, .04f}); S.group(); for (int i = 0; i < 5; i++) { float r = S.rng.r(.045f, .08f); S.ell(soot, {S.rng.r(-2.6f, 1.6f), ty - .0035f, tz + S.rng.r(-.4f, .4f)}, {r * 1.2f, .006f, r}); } // burns
  S.group(.01f); for (float x : {-3.6f, -.9f, 2.2f}) { for (int s : {-1, 1}) S.cone(oak, {x, .02f, tz + s * .42f}, {x, ty - .1f, tz + s * .22f}, .055f, .05f); S.cone(oak, {x, ty - .11f, tz - .42f}, {x, ty - .11f, tz + .42f}, .05f, .05f); }
  for (int s : {-1, 1}) { S.group(.01f); S.box(plank, {-.8f, .45f, tz + s * .85f}, {3.3f, .03f, .15f}, .012f); for (float x : {-3.4f, -.8f, 1.9f}) S.box(oak, {x, .21f, tz + s * .85f}, {.05f, .21f, .12f}, .01f); S.box(oak, {-.8f, .34f, tz + s * .85f}, {3.1f, .08f, .02f}, .008f); }
  auto candle = [&](V p, float h, float r) { S.group(.012f); S.cone(iron, p, p + V{0, .012f, 0}, r * 2.6f, r * 2.4f); S.cone(wax, p + V{0, .01f, 0}, p + V{0, h, 0}, r * 1.1f, r); S.group(); S.horn(wick, p + V{0, h + r + .012f, 0}, {0, 1, 0}, {.1f, 1, 0}, .085f, .017f, 4); S.halo(p + V{0, h + .06f, 0}, .13f, V{1, .5f, .15f}, .8f); };
  candle({-1.3f, ty, tz + .05f}, .26f, .026f); candle({-1.1f, ty, tz - .14f}, .15f, .028f); candle({.9f, ty, tz - .04f}, .3f, .026f); candle({2.4f, ty, tz + .05f}, .2f, .028f);
  auto mug = [&](V p, float s) { S.group(.008f, .01f); S.cone(clay, p + V{0, .05f * s, 0}, p + V{0, .13f * s, 0}, .05f * s, .045f * s); S.cut(p + V{0, .19f * s, 0}, {.034f * s, .1f * s, .034f * s}); S.ring(clay, p + V{.02f * s, .09f * s, .055f * s}, {1, 0, 0}, .034f * s, .009f * s); };
  mug({-2.2f, ty, tz + .3f}, 1); mug({-.5f, ty, tz + .33f}, 1); mug({.3f, ty, tz - .3f}, 1.1f); mug({1.7f, ty, tz + .28f}, 1);
  S.group(.01f, .01f); S.ell(clay, {-.4f, ty + .06f, tz - .12f}, {.15f, .07f, .15f}); S.cut({-.4f, ty + .12f, tz - .12f}, {.125f, .07f, .125f}); // a bowl
  { int crust = S.mat(skin(0xb87f42, 0x6a4120, HIDE, .009f, 2.2f, .75f)), crumb = S.mat(skin(0xdcc498, 0xb89c6c, HIDE, .004f, 5, .9f)); V p{-1.86f, ty + .062f, tz - .2f}, d = norm(V{1, 0, .55f}), u{0, 1, 0}, w = cross(d, u); S.group(.02f, .012f); S.ell(crust, p, {.2f, .085f, .105f}, d); for (int i = 0; i < 4; i++) S.cut(p + d * (-.03f + .06f * i) + V{0, .085f, 0}, {.012f, .022f, .06f}, d + w * .4f); S.box(0, p - d * .19f, {.09f, .2f, .2f}, .002f, d, u, true); S.group(); S.ell(crumb, p - d * .094f, {.008f, .07f, .088f}, d); S.group(.01f); S.ell(crumb, {-2.12f, ty + .012f, tz - .33f}, {.08f, .011f, .06f}, {1, .02f, -.3f}); } // half a loaf and a slice
  S.group(.012f, .01f); S.cone(clay, {1.35f, ty + .07f, tz - .24f}, {1.35f, ty + .2f, tz - .24f}, .085f, .05f); S.cone(clay, {1.35f, ty + .2f, tz - .24f}, {1.35f, ty + .27f, tz - .24f}, .04f, .05f); S.ring(clay, {1.35f, ty + .19f, tz - .16f}, {1, 0, 0}, .05f, .01f); // a jug
  S.group(); int paper = S.mat(skin(0xc8b48c, 0x8a7550, CLOTH, .004f, 2, .8f)); S.box(paper, {-2.35f, ty + .006f, tz + .06f}, {.17f, .004f, .12f}, .002f, {1, 0, .35f}); S.box(paper, {-2.2f, ty + .013f, tz + .1f}, {.16f, .004f, .11f}, .002f, {1, .01f, -.2f}); // letters
  blade(S, st, oak, {-1.75f, ty + .17f, tz + .22f}, {.12f, -1, .1f}, {1, 0, 0}, .2f, .016f, .03f, .1f); // a knife left standing in the wood
  // the torn banner, hung from the second truss
  { const float bx = 3.4f - .2f, z0 = -1.62f, z1 = -.42f; const int n = 17; for (int e = 0; e < 1; e++) { S.group(.016f, .02f); for (int i = 0; i < n; i++) { float u = (i + .5f) / n, z = mix(z0, z1, u), l = 1.9f + .45f * std::cos((u - .4f) * 5) + (i % 3 == 1 ? S.rng.r(-.5f, -.1f) : S.rng.r(-.12f, .12f)); std::vector<V> p; std::vector<float> r; for (int j = 0; j <= 6; j++) { float t = j / 6.f, wv = .055f * std::sin(u * 15 + t * 1.3f) * (.5f + t) + .035f * std::sin(u * 6 + 2 + t); p.push_back({bx + wv, 4.98f - l * t, z + .01f * std::sin(t * 5 + u * 9)}); r.push_back(j == 6 ? .02f : .062f); } S.tube(i == 0 || i == n - 1 ? trim : cloth, p, r, 9, .18f, {1, 0, -.8f * std::cos(u * 15)}); } } S.group(); S.cone(oak, {bx, 5.0f, z0 - .15f}, {bx, 5.0f, z1 + .15f}, .035f, .035f); }
  // crates and the weapon rack, under the windows
  auto crate = [&](V p, float s, float turn) { V f{std::cos(turn), 0, std::sin(turn)}, r{-f.z, 0, f.x}; S.group(.004f); S.box(plank, p + V{0, s, 0}, {s * .94f, s * .94f, s * .94f}, .01f, f); for (int a : {-1, 1}) { for (int b : {-1, 1}) { S.box(oak, p + V{0, s, 0} + f * (a * s * .93f) + r * (b * s * .93f), {s * .1f, s, s * .1f}, .01f, f); S.box(oak, p + V{0, s + b * s * .9f, 0} + f * (a * s * .95f), {s * .07f, s * .1f, s}, .01f, f); S.box(oak, p + V{0, s + b * s * .9f, 0} + r * (a * s * .95f), {s, s * .1f, s * .07f}, .01f, f); } } };
  crate({.2f, 0, 2.2f}, .4f, .1f); crate({1.25f, 0, 2.25f}, .36f, -.2f); crate({.3f, .8f, 2.25f}, .3f, -.3f);
  const float rx = 5.3f; S.group(.01f); for (float z : {1.0f, 2.45f}) { S.box(oak, {rx, .85f, z}, {.05f, .85f, .05f}, .012f); S.box(oak, {rx, .05f, z}, {.3f, .05f, .05f}, .012f); S.cone(oak, {rx - .26f, .08f, z}, {rx, .5f, z}, .03f, .03f); } for (float y : {.34f, 1.4f}) S.cone(oak, {rx - .05f, y, .92f}, {rx - .05f, y, 2.53f}, .045f, .045f);
  auto pole = [&](float z, float h, float lean) { V a{rx - .2f, .03f, z}, b{rx - .1f, h, z + lean}; S.group(.004f); S.cone(oak, a, b, .022f, .019f); return b; };
  { const V up1{0, 1, 0}, face{1, 0, 0}; V b = pole(1.14f, 2.45f, -.04f); S.horn(st, b, up1, up1, .46f, .06f, 6, .25f, face); b = pole(2.3f, 2.3f, .05f); S.horn(st, b, up1, up1, .42f, .055f, 6, .25f, face); S.cone(st, b + V{0, .04f, -.1f}, b + V{0, .04f, .1f}, .014f, .014f); // two spears
    b = pole(1.5f, 2.3f, .02f); S.horn(st, b, up1, up1, .34f, .03f, 5); S.group(.01f, .01f); S.cone(st, b + V{0, -.16f, 0}, b + V{0, .02f, 0}, .034f, .034f); S.ell(st, b + V{0, -.09f, -.12f}, {.014f, .13f, .15f}); S.ell(st, b + V{0, -.13f, -.2f}, {.012f, .21f, .1f}); S.cut(b + V{0, .1f, -.06f}, {.05f, .13f, .1f}); S.cut(b + V{0, -.34f, -.06f}, {.05f, .16f, .11f}); S.horn(st, b + V{0, -.07f, .02f}, {0, 0, 1}, {0, -.6f, 1}, .19f, .034f, 4); // a poleaxe
    blade(S, st, oak, {rx - .14f, 1.5f, 1.95f}, {0, -1, .02f}, {0, 0, 1}, .95f, .034f, .12f, .15f); }
  S.group(.01f); { V p{rx - .5f, .44f, 1.62f}, n = norm(V{-1, .32f, -.12f}); S.ell(plank, p, {.07f, .47f, .47f}, n); S.ring(iron, p, n, .46f, .028f); S.ell(st, p + n * .06f, {.07f, .12f, .12f}, n); for (int i = 0; i < 8; i++) { V u, v; basis(n, u, v); S.ell(st, p + n * .03f + (u * std::cos(i * PI / 4) + v * std::sin(i * PI / 4)) * .37f, {.02f, .02f, .02f}); } } // a round shield
  // the door at the end, barred
  S.group(.004f); for (int i = 0; i < 8; i++) S.box(oak, {far - .06f, 1.45f, -1.05f + i * .3f}, {.06f, 1.45f, .146f}, .01f); for (float y : {.7f, 2.2f}) S.box(iron, {far - .14f, y, 0}, {.02f, .05f, 1.15f}, .01f); S.box(oak, {far - .24f, 1.35f, 0}, {.07f, .1f, 1.5f}, .02f); for (int s : {-1, 1}) S.box(oak, {far - .1f, 1.5f, s * 1.3f}, {.12f, 1.6f, .12f}, .02f); S.box(oak, {far - .1f, 3.08f, 0}, {.14f, .14f, 1.55f}, .02f);
  // light
  V blue{.36f, .64f, 1.35f}, dir = norm(V{.22f, .66f, .78f});
  const float beam[4][3][3] = {{{2.35f, .26f, .4f}, {3.3f, .3f, .34f}, {4.35f, .26f, .4f}}, {{3.35f, .26f, .4f}, {4.1f, .3f, .4f}, {4.6f, .2f, .3f}}, {{2.5f, .3f, .3f}, {3.3f, .3f, .3f}, {4.4f, .3f, .3f}}, {{2.6f, .4f, .2f}, {3.4f, .4f, .2f}, {4.2f, .4f, .2f}}};
  for (int i = 0; i < 4; i++) for (auto& q : beam[i]) { V a{1.9f + i * 3, q[0], W + .1f}, b = a - dir * ((a.y - .02f) / dir.y); S.shaft(a, b, q[1], q[1] * 1.3f, blue, q[2] * 1.5f); }
  for (int j = 0; j < 6; j++) S.shaft({-1, 1.9f + j * .55f, W + .62f}, {17, 1.9f + j * .55f, W + .58f}, .42f, .42f, blue, 9);
  lampAt(L, V{4, 0, 0} + dir * 80, blue * 18, 1e4f, 1.6f);
  lampAt(L, fire + V{-.1f, .85f, .1f}, V{9, 2.9f, .7f} * 3.f, 2.2f, .14f); lampAt(L, {4.4f, .5f, .3f}, V{9, 2.9f, .7f} * .3f, 2.6f, .1f);
  lampAt(L, {-1.2f, ty + .36f, tz}, V{9, 4, 1.2f} * .5f, .9f, .05f); lampAt(L, {.9f, ty + .42f, tz}, V{9, 4, 1.2f} * .5f, .9f, .05f); lampAt(L, {2.4f, ty + .5f, tz}, V{9, 4, 1.2f} * .5f, .9f, .05f);
  lampAt(L, {-3.1f, 1.35f, -2.3f}, V{9, 4, 1.2f} * .22f, 1.1f, .08f); // another candle, out of sight
  { V p{far - .32f, 2.35f, 1.45f}; S.group(.004f); S.cone(iron, p + V{0, .16f, 0}, p + V{0, .5f, 0}, .012f, .012f); S.cone(iron, p + V{0, .12f, 0}, p + V{0, .2f, 0}, .11f, .03f); S.cone(iron, p - V{0, .14f, 0}, p - V{0, .11f, 0}, .09f, .09f); S.group(); S.ell(wick, p, {.05f, .09f, .05f}); S.halo(p, .22f, V{1, .5f, .15f}, .8f); lampAt(L, p - V{.3f, 0, .1f}, V{9, 4, 1.2f} * .5f, 1.1f, .05f); } // the light by the door
  for (float x : {1.9f, 4.9f, 9.4f}) lampAt(L, {x, 3.9f, 2.1f}, blue * 3.f, 2, .4f);
  int mote = S.mat(eyeMat(blue, .55f)); S.group(); for (int i = 0; i < 34; i++) { auto& q = beam[i % 3][i % 9 / 3]; float t = S.rng.r(.1f, .9f); V a{1.9f + (i % 3) * 3, q[0], W}, p = a - dir * ((a.y - .1f) / dir.y * t) + S.rng.ball() * (q[1] * .9f); S.ell(mote, p, {.004f, .004f, .004f}); } // dust
  L.haze = V{.022f, .042f, .09f}; L.hazeFrom = 9; L.hazeDeep = 12; L.skyTop = {.02f, .028f, .05f}; L.skyLow = {.01f, .007f, .006f}; L.steps = 130;
}
