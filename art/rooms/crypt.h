#pragma once
#include "../pieces.h"

// The crypt under the hall: banks of candles in the bays on both sides, one candle by itself in the middle.
static void crypt(Sculpt& S, Look& L, Cam& C) {
  const V GOLD = rgb(0xffaa3c), EMB = rgb(0xff6a18), WARM{8, 3.3f, .85f}; const float A = 1.9f, Y0 = 1.35f, B = 1.6f, RD = std::sqrt(A * A + B * B), Z0 = -2.5f;
  C.eye = {-.1f, 1.36f, -7.4f}; C.at = {-.1f, 1.36f, 0}; C.cx = .06f;
  auto seen = [&](V p, float k) { float d = p.z + 7.4f, x = (p.x - C.eye.x) * 1.664f / d + C.cx, y = (p.y - C.eye.y) * 1.664f / d; return d > .5f && std::fabs(x) < .5f + k / d && y < .74f + k / d; }; // left of the picture is +x
  int stone = mats(S, 0x55483b, 0x1c1612, ROCK, .03f, 1.1f, .82f), web = mats(S, 0x4a3f34, 0x1e1713, ROCK, .012f, 1.9f, .88f), rib = mats(S, 0x7a6852, 0x32271d, ROCK, .014f, 2.2f, .7f), flag = mats(S, 0x332c26, 0x14100d, GROUND, .007f, 1.6f, .38f), cut = mats(S, 0x64574a, 0x2e2620, GROUND, .010f, 2.4f, .76f), wood = mats(S, 0x4a3422, 0x1d130c, BARK, .004f, 2, .6f), dirt = mats(S, 0x14100d, 0x080605, GROUND, .03f, 1, .9f);
  int wax = S.mat(lit(skin(0xd8c39a, 0x94764c, SMOOTH, .006f, 2, .35f), EMB * 1.1f, 0, 4, .01f, .8f)), run = mats(S, 0xcdb88e, 0x8f7048, SMOOTH, .008f, 3, .34f), plate = mats(S, 0xd8ccb0, 0x9a8a6c, METAL, .002f, 2, .4f), fire = S.mat(eyeMat(GOLD, 7)), far = S.mat(eyeMat(GOLD, 5)), wick = mats(S, 0x120c08, 0x080503, SMOOTH, 0, 1, .9f);

  // floor of worn flags
  S.group(); S.box(dirt, {0, -.35f, 2}, {2.7f, .3f, 13}, .01f); S.group(.004f);
  for (int i = 0; i < 20; i++) { float z = -5.6f + i * .84f, x = -1.75f + S.rng.r(-.2f, .1f); while (x < 1.7f) { float w = S.rng.r(.42f, .95f); S.box(flag, {x + w * .5f, -.05f + S.rng.r(-.014f, .012f), z + S.rng.r(-.01f, .01f)}, {w * .5f - .01f, .055f, .407f}, .022f, {1, S.rng.r(-.012f, .012f), S.rng.r(-.012f, .012f)}, {S.rng.r(-.006f, .006f), 1, S.rng.r(-.010f, .010f)}); x += w; } }

  // the vault: a low dome of cut stones over every bay, in courses, with round ribs where they meet
  for (int i = -1; i < 4; i++) {
    const float zc = Z0 + i * 3.2f + B, bm = std::asin(1.6f / RD); const bool deep = i > 1; const int nx = deep ? 13 : 19, nz = deep ? 4 : 6; S.group();
    for (int j = 0; j < nx; j++) for (int k = 0; k <= nz; k++) {
      float a = (-1 + 2 * (j + .5f) / nx) * 1.5f, t0 = clamp((k - (j % 2 ? .5f : 0)) / nz), t1 = clamp((k + (j % 2 ? .5f : 1)) / nz), b0 = mix(-bm, bm, t0), b1 = mix(-bm, bm, t1), b = (b0 + b1) * .5f; if (b1 - b0 < .02f) continue;
      V n{std::sin(a) * std::cos(b), std::cos(a) * std::cos(b), std::sin(b)}, p = V{0, Y0, zc} + n * (RD + .09f + S.rng.r(-.014f, .010f)); if (std::fabs(p.x) > 2.5f || !seen(p, 1.2f)) continue;
      S.box(web, p, {(b1 - b0) * .5f * RD + .004f, .1f, RD * 1.5f / nx * std::cos(b) + .006f}, .018f, {-std::sin(a) * std::sin(b), -std::cos(a) * std::sin(b), std::cos(b)}, n);
    }
  }
  S.group(.012f, .01f);
  for (int i = 1; i < 5; i++) { float z = Z0 + i * 3.2f; S.ring(rib, {0, Y0, z}, {0, 0, 1}, A - .07f, .1f); for (int e : {-1, 1}) S.ring(rib, {0, Y0, z + e * .12f}, {0, 0, 1}, A, .055f); }
  for (int i = 0; i < 4; i++) { float z = Z0 + i * 3.2f + B; for (int e : {-1, 1}) { S.ring(rib, {0, Y0, z}, {B, 0, A * e}, RD - .05f, .065f); S.ring(rib, {e * A, Y0, z}, {1, 0, 0}, B - .03f, .075f); } S.ell(rib, {0, Y0 + RD - .07f, z}, {.17f, .1f, .17f}); }
  S.box(rib, {0, Y0 - 3, 2}, {6, 3, 18}, .001f, {1, 0, 0}, {0, 1, 0}, true);

  // squat pillars and the walls behind the candle banks
  auto post = [&](V p, float r) {
    S.group(.02f); S.box(cut, p + V{0, .08f, 0}, {r * 1.55f, .1f, r * 1.55f}, .025f); S.ring(cut, p + V{0, .24f, 0}, {0, 1, 0}, r * 1.15f, .07f); S.ring(cut, p + V{0, .34f, 0}, {0, 1, 0}, r * 1.02f, .04f); S.cone(cut, p + V{0, .2f, 0}, p + V{0, .95f, 0}, r, r * .9f);
    S.ring(cut, p + V{0, .92f, 0}, {0, 1, 0}, r * .95f, .04f); S.group(.03f); S.ell(cut, p + V{0, 1.10f, 0}, {r * 1.42f, .15f, r * 1.42f}); S.box(cut, p + V{0, 1.27f, 0}, {r * 1.62f, .075f, r * 1.62f}, .015f);
  };
  for (int s : {-1, 1}) { S.group(); S.box(stone, {s * 2.75f, 1.4f, 2}, {.3f, 1.8f, 13}, .02f); for (int i = 1; i < 5; i++) { V p{s * A, 0, Z0 + i * 3.2f}; S.group(.03f); S.box(stone, p + V{s * .35f, .6f, 0}, {.4f, .8f, .22f}, .03f); post(p, .28f); } }
  // the end of it: a blank wall
  S.group(); S.box(stone, {0, 1.6f, Z0 + 13.1f}, {3, 2.4f, .3f}, .02f);
  // close by, a pillar and its arch, dark against the lights
  V q{-1.5f, 0, -2.5f}; post(q, .27f); S.group(.008f); for (int i = 0; i <= 17; i++) { float t = i * PI / 17; V n{-std::cos(t), std::sin(t), 0}; for (int e : {-1, 1}) S.box(cut, V{.2f, Y0 + .02f, q.z + e * .13f} + n * (1.86f + S.rng.r(-.01f, .01f)), {.155f, .2f, .12f + S.rng.r(-.008f, .008f)}, .022f, {std::sin(t), std::cos(t), 0}, n); } S.group(); S.ring(dirt, {.2f, Y0 + .02f, q.z}, {0, 0, 1}, 1.88f, .17f); S.box(rib, {.2f, Y0 - 3, q.z}, {3, 3, 1}, .001f, {1, 0, 0}, {0, 1, 0}, true);
  // the shelves are full: more of them stand on the floor round its foot
  for (int i = 0; i < 8; i++) { float a = -1.75f + i * .3f; V p = V{q.x, .01f, q.z} + polar(a, .56f + .09f * (i % 2) + S.rng.r(-.02f, .02f), 0); float h = S.rng.r(.05f, .22f), r = S.rng.r(.026f, .04f), f = r * .5f + .004f; S.group(); S.cone(wax, p, p + V{0, h, 0}, r * 1.1f, r * .92f); S.cone(fire, p + V{0, h + r + f * .6f, 0}, p + V{S.rng.r(-.01f, .01f), h + r + f * 4.4f, 0}, f, f * .2f); S.group(.025f); S.ell(run, p, {r * 2.4f, .014f, r * 2.2f}); }
  lampAt(L, q + V{.6f, .34f, -.45f}, WARM * .6f, .3f, .1f);
  // the keeper's stool, with a box of new candles on it
  V t{.86f, 0, -2.6f}; S.group(.008f); S.ell(wood, t + V{0, .42f, 0}, {.19f, .028f, .19f}); for (int i = 0; i < 3; i++) S.cone(wood, t + polar(i * 2.1f + .4f, .09f, .42f), t + polar(i * 2.1f + .4f, .18f, .0f), .019f, .014f); S.group(.004f); S.box(wood, t + V{0, .48f, 0}, {.12f, .035f, .07f}, .006f, {1, 0, .4f}); S.group(); for (int i = 0; i < 6; i++) { V u = t + V{-.05f + .02f * i, .515f, -.03f + .012f * (i % 3)}; S.cone(run, u - V{.07f, 0, .028f}, u + V{.09f, .012f * (i % 2), .036f}, .015f, .014f); }

  // banks of candles: steps inside every bay
  auto candle = [&](V p, float h, float r, int detail, int s) {
    float f = r * S.rng.r(.4f, .52f) + .005f; V up{S.rng.r(-.1f, .1f), 1, S.rng.r(-.08f, .08f)}; if (detail > 0 && S.rng.u() < .07f) { S.cone(run, p, p + V{0, h * .5f, 0}, r * 1.1f, r * .9f); S.cone(wick, p + V{0, h * .5f + r, 0}, p + V{.004f, h * .5f + r + .02f, 0}, .004f, .003f); return; } S.cone(wax, p, p + V{0, h, 0}, r * 1.06f, r * .92f);
    S.cone(detail > 1 ? fire : far, p + V{0, h + r + f * .6f, 0}, p + V{0, h + r + f * .6f, 0} + up * (f * 3.6f), f, f * .2f);
    if (detail > 1) S.box(plate, p + V{-s * (r + .03f), .036f, -.03f}, {.036f, .03f, .004f}, .003f, {.62f, 0, s * -.78f}, {-s * .2f, 1, -.25f});
  };
  for (int s : {-1, 1}) for (int i = 0; i < 4; i++) for (int j = 0; j < 7; j++) {
    float zc = Z0 + i * 3.2f + B, y = .2f + j * .3f, x = 1.25f + j * .16f, half = y < Y0 ? 1.2f : std::sqrt(std::max(0.f, RD * RD - (y - Y0 + .3f) * (y - Y0 + .3f) - (x + .2f) * (x + .2f))) - .04f; if (half < .25f || (s < 0 && i == 0 && j > 3)) continue;
    S.group(.01f); S.box(stone, {s * (x + .4f), y - .15f, zc}, {.4f, .15f, half + .1f}, .02f);
    int n = int(half * 2 / (i < 2 ? .27f : i == 2 ? .32f : .38f)); 
    for (int k = 0; k < n; k++) {
      if (S.rng.u() < .1f) continue; V p{s * (x + S.rng.r(.05f, .12f)), y - .01f, zc - half + (k + S.rng.r(.2f, .8f)) * 2 * half / n}; if (!seen(p, .2f)) continue; float h = S.rng.r(.05f, .19f), r = S.rng.r(.022f, .036f); S.group(); candle(p, h, r, i == 0 ? 2 : i < 3 ? 1 : 0, s);
      if (i < 2 && S.rng.u() < .6f) { S.group(.025f); S.ell(run, p + V{0, .008f, 0}, {r * 2, .012f, r * 2.2f}); float e = s * (x - .004f), z = p.z + S.rng.r(-.03f, .03f); S.cone(run, {p.x, y + .004f, z}, {e, y - .004f, z}, .014f, .013f); S.cone(run, {e, y - .004f, z}, {e, y - S.rng.r(.05f, .2f), z}, .012f, .007f); }
    }
    if (i == 0) for (int e : {-1, 1}) lampAt(L, {s * (x + .05f), y + .17f, zc + e * half * .5f}, WARM * .5f, .17f, .06f); else if (i == 1 || j % 2) lampAt(L, {s * (x + .04f), y + .17f, zc - half * .3f}, WARM * .55f, .24f, .08f);
  }
  for (int s : {-1, 1}) for (int i = 0; i < 4; i++) { lampAt(L, {s * 1.5f, 1.62f, Z0 + i * 3.2f + .55f}, WARM * .95f, .42f, .2f); lampAt(L, {s * 1.5f, 1.62f, Z0 + i * 3.2f + 2.65f}, WARM * .7f, .42f, .2f); }

  // one candle by itself
  V c{.22f, 0, 2.4f}; S.group(.02f); S.box(rib, c + V{0, .42f, 0}, {.27f, .46f, .25f}, .03f, {1, .01f, .12f}); S.box(rib, c + V{0, .05f, 0}, {.4f, .1f, .38f}, .03f, {1, 0, .12f});
  S.group(.03f); S.cone(wax, c + V{0, .87f, 0}, c + V{0, 1.2f, 0}, .06f, .05f); S.ell(run, c + V{0, .885f, 0}, {.15f, .025f, .14f}); for (int i = 0; i < 11; i++) { float x = -.21f + i * .042f + S.rng.r(-.012f, .012f), d = i % 3 ? S.rng.r(.05f, .15f) : S.rng.r(.18f, .27f), w = S.rng.r(.012f, .02f); V a = c + V{x, .875f, -.253f + .12f * x}; S.cone(run, c + V{x * .5f, .885f, -.1f}, a, .024f, w); S.cone(run, a, a - V{0, d, 0}, w, w * .6f); S.ell(run, a - V{0, d, .002f}, {w * .85f, w * 1.2f, w * .8f}); }
  S.group(); S.cone(wick, c + V{0, 1.24f, 0}, c + V{.004f, 1.285f, 0}, .005f, .004f); S.cone(fire, c + V{0, 1.29f, 0}, c + V{.004f, 1.39f, 0}, .026f, .005f); S.halo(c + V{0, 1.33f, 0}, .13f, GOLD, 1.5f); S.halo(c + V{0, 1.3f, 0}, .5f, EMB, .10f);
  S.group(.002f); S.box(plate, c + V{.02f, .47f, -.257f}, {.13f, .075f, .010f}, .006f, {1, .02f, .12f}); for (int e : {-1, 1}) S.ell(wick, c + V{.02f + e * .108f, .47f + e * .002f, -.270f + e * .013f}, {.011f, .011f, .008f}); lampAt(L, c + V{.42f, 1.0f, -1.0f}, WARM * .62f, .5f, .15f);
  lampAt(L, q + V{.6f, .8f, .75f}, WARM * .6f, .4f, .1f); lampAt(L, q + V{.5f, 2.2f, .5f}, WARM * .5f, .6f, .2f);
  lampAt(L, c + V{0, 1.4f, -.05f}, V{9, 4.2f, 1.4f} * 1.7f, 1.1f, .12f);

  moon(L, {-.5f, .7f, -1}, V{.085f, .11f, .19f}); L.skyTop = {.006f, .007f, .012f}; L.skyLow = {.003f, .003f, .004f}; L.bloom = .55f;
  L.haze = V{.004f, .002f, .001f}; L.hazeFall = 2; L.hazeFrom = 8; L.hazeDeep = 12;
}
