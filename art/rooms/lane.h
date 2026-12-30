#pragma once
#include "../pieces.h"

// A narrow street in the rain, seen from under an archway: one lamp, and its light stops short of you.
static void lane(Sculpt& S, Look& L, Cam& C) {
  C.eye = {-.35f, 1.45f, -7.4f}; C.at = {-.35f, 1.45f, 0}; C.cx = .05f; const V SICK = rgb(0xffe27a), GLIM2 = rgb(0x8a4aff);
  int cobble = mats(S, 0x56575c, 0x1e1f25, SCALE, .034f, .96f, .24f), water = mats(S, 0x0a0d14, 0x05070b, SMOOTH, .008f, 2.6f, .12f), stone = mats(S, 0x3a3b42, 0x131419, ROCK, .02f, 1.7f, .55f), plaster = mats(S, 0x8a8570, 0x4a463a, GROUND, .006f, 1.5f, .8f), wood = mats(S, 0x1c1510, 0x0a0705, BARK, .006f, 1.6f, .5f), brick = mats(S, 0x4a4038, 0x1d1815, ROCK, .014f, 2.6f, .6f);
  int glass = mats(S, 0x0b0e14, 0x05060a, SMOOTH, .002f, 3, .08f), iron = S.mat(steel(0x34353a, 0x131417, .36f)), tile = mats(S, 0x2a2b33, 0x0d0e12, SCALE, .02f, 1.1f, .3f);
  // wet cobbles, with water standing between them
  S.group(); S.box(cobble, {0, -.3f, 2}, {3.2f, .3f, 11}, .01f); S.box(water, {0, -.306f, 2}, {3.2f, .3f, 11}, .01f);

  // a crooked house: O is a bottom corner of its front, U runs along the front, N points into the street
  auto house = [&](V O, V U, V N, float w, int nf, float h, float lean, float sway, float jet, bool fine) {
    U = norm(U); N = norm(N); V Y = norm(V{0, 1, 0} + N * lean + U * sway); auto P = [&](float u, float v, float n) { return O + U * u + Y * v + N * n; };
    for (int f = 0; f < nf; f++) {
      float v0 = f * h, n0 = f * jet; const int np = std::max(2, int(w / .72f)); const float pw = w / np;
      S.group(); S.box(f ? plaster : brick, P(w / 2, v0 + h / 2, n0 - .9f), {w / 2, h / 2, .9f}, .01f, U, Y); S.group(.004f);
      for (float v : {.08f, h - .08f}) S.box(wood, P(w / 2, v0 + v, n0 + .02f), {w / 2 + .05f, .085f, .075f}, .015f, U + Y * S.rng.r(-.012f, .012f), Y);
      for (int k = 0; k <= np; k++) S.box(wood, P(k * pw, v0 + h / 2, n0 + .01f), {.065f, h / 2, .06f}, .014f, U, Y + U * S.rng.r(-.03f, .03f));
      if (f) for (int k = 0; k <= int(w / .36f); k++) S.box(wood, P(k * .36f + .02f, v0 - .05f, n0 - .06f), {.05f, .065f, .16f}, .012f, U, Y); // joist ends under the overhang
      if (f) for (int k = 0; k <= np; k += 1) S.cone(wood, P(k * pw, v0 - .62f, n0 - jet + .03f), P(k * pw, v0 - .1f, n0 - .02f), .045f, .05f);
      for (int k = 0; k < np; k++) {
        bool win = (k + f) % 2 == 0; float u = (k + .5f) * pw, v = v0 + h * .56f;
        if (win) { S.group(); S.box(glass, P(u, v, n0 + .012f), {pw * .33f, h * .24f, .02f}, .004f, U, Y); S.group(.003f); for (int e : {-1, 1}) { S.box(wood, P(u + e * pw * .35f, v, n0 + .03f), {.03f, h * .27f, .045f}, .008f, U, Y); S.box(wood, P(u, v + e * h * .25f, n0 + .035f), {pw * .4f, .03f, .055f}, .008f, U, Y); } S.box(wood, P(u, v, n0 + .035f), {.012f, h * .25f, .016f}, .004f, U, Y); for (int e = -1; e <= 1; e++) S.box(wood, P(u, v + e * h * .12f, n0 + .035f), {pw * .33f, .010f, .014f}, .004f, U, Y); }
        else if (f) S.box(wood, P(u, v0 + h * .5f, n0 + .012f), {len(V{pw, h * .8f, 0}) * .47f, .05f, .045f}, .012f, U * (S.rng.u() < .5f ? pw : -pw) + Y * (h * .8f), N);
      }
    }
    // the gable
    float v1 = nf * h, n1 = nf * jet - jet * .4f, top = w * .82f; S.group(); S.tri(plaster, P(0, v1, n1), P(w, v1, n1), P(w / 2, v1 + top, n1 + top * lean), .06f); S.group(.004f);
    for (int e : {-1, 1}) { V a = P(w / 2 + e * (w / 2 + .3f), v1 - .28f, n1 - .7f), b = P(w / 2, v1 + top + .06f, n1 - .7f); S.box(tile, (a + b) * .5f, {len(b - a) * .5f, .05f, 1.0f}, .015f, b - a, norm(cross(N, b - a)) * -e); V c = P(w / 2 + e * (w / 2 + .3f), v1 - .3f, n1 + .3f), d = P(w / 2, v1 + top + .02f, n1 + .3f); S.box(wood, (c + d) * .5f, {len(d - c) * .5f, .10f, .03f}, .012f, d - c, norm(cross(N, d - c)) * -e); V f0 = P(w / 2 + e * .05f, v1 + .1f, n1 + .05f), f1 = P(w / 2 + e * w * .24f, v1 + top * .5f, n1 + .05f); S.box(wood, (f0 + f1) * .5f, {len(f1 - f0) * .5f, .05f, .05f}, .012f, f1 - f0, N); }
    S.box(wood, P(w / 2, v1 + top * .45f, n1 + .05f), {.06f, top * .45f, .06f}, .012f, U, Y);
  };
  house({1.62f, 0, -2.4f}, {0, 0, 1}, {-1, 0, 0}, 3.0f, 3, 2.25f, .06f, .04f, .26f, true); house({1.75f, 0, 1.0f}, {.04f, 0, 1}, {-1, 0, 0}, 2.7f, 2, 2.4f, .02f, -.06f, .3f, true); house({2.2f, 0, 4.3f}, {.12f, 0, 1}, {-1, 0, 0}, 3.0f, 3, 2.2f, .07f, .05f, .28f, true);
  house({-1.7f, 0, -2.8f}, {0, 0, 1}, {1, 0, 0}, 2.8f, 2, 2.35f, .02f, .07f, .28f, true); house({-1.62f, 0, .5f}, {-.03f, 0, 1}, {1, 0, 0}, 2.9f, 3, 2.15f, .09f, -.05f, .27f, true); house({-1.5f, 0, 3.9f}, {.02f, 0, 1}, {1, 0, 0}, 2.7f, 2, 2.3f, .03f, .05f, .3f, true);
  house({.7f, 0, 6.3f}, {-1, 0, .1f}, {-.1f, 0, -1}, 2.8f, 2, 1.95f, .05f, .05f, .22f, true);

  for (int i = 0; i < 3; i++) { V o{2.9f - 1.5f * i, 0, 11.f + 1.2f * i}; float w = 1.6f, h = 3.4f + .8f * (i % 2); S.group(); S.box(plaster, o + V{0, h / 2, 0}, {w / 2, h / 2, .5f}, .02f, {1, .03f * (i - 1), 0}); S.tri(tile, o + V{-w * .62f, h - .15f, -.4f}, o + V{w * .62f, h - .15f, -.4f}, o + V{.15f, h + 1.5f, -.3f}, .12f); S.box(brick, o + V{.4f, h + 1.2f, .2f}, {.16f, .7f, .16f}, .02f); }

  // the lamp
  V b{.60f, 0, 2.9f}, t{.55f, 2.35f, 2.86f}, g = t + V{-.02f, .44f, 0}; const float q1 = 1.45f; S.group(.01f); S.tube(iron, {b, mix(b, t, .5f) + V{.02f, 0, 0}, t}, {.05f, .038f, .032f}, 8); S.cone(iron, b, b + V{0, .5f, 0}, .10f, .06f); S.ring(iron, b + V{0, .5f, 0}, {0, 1, 0}, .055f, .025f); S.ring(iron, t - V{0, .18f, 0}, {0, 1, 0}, .035f, .02f); S.cone(iron, t - V{.2f, .1f, 0}, t + V{.2f, -.1f, 0}, .013f, .013f);
  auto at = [&](int i, float r, float y) { return g + polar(i * PI / 2 + .35f, r * q1, y * q1); };
  for (int i = 0; i < 4; i++) { S.cone(iron, at(i, .10f, -.22f), at(i, .17f, .16f), .013f, .013f); S.cone(iron, at(i, .10f, -.22f), at(i + 1, .10f, -.22f), .016f, .016f); S.cone(iron, at(i, .17f, .16f), at(i + 1, .17f, .16f), .018f, .018f); S.cone(iron, at(i, .19f, .165f), at(i, .03f, .33f), .02f, .02f); S.tri(iron, at(i, .19f, .165f), at(i + 1, .19f, .165f), at(i, .02f, .34f), .010f); }
  S.cone(iron, g - V{0, .24f * q1, 0}, t, .06f, .035f); S.cone(iron, g + V{0, .33f * q1, 0}, g + V{0, .43f * q1, 0}, .03f, .008f); S.group(); int core = S.mat(eyeMat(SICK, 9)); S.cone(core, g - V{0, .13f, 0}, g + V{0, .08f, 0}, .05f, .018f); S.halo(g, .2f, SICK, 1.0f); S.halo(g, .95f, rgb(0xffd060), .10f);
  // its light dies quickly: several short lamps in one place, each with an end
  for (float r : {.28f, .36f, .44f}) lampAt(L, g - V{0, .02f, .03f}, V{8, 6.0f, 1.5f} * (.62f / (r * r)), r, .1f); lampAt(L, g, V{8, 6.0f, 1.5f} * .11f, 1.6f, .12f);

  lampAt(L, {.50f, 1.5f, 2.2f}, V{8, 5.8f, 1.6f} * .8f, .55f, .35f); S.shaft({.56f, .02f, 2.7f}, {.12f, .02f, -2.0f}, .10f, .26f, SICK, .16f); // the pool on the stones, and its long reflection
  V w{-.62f, 2.62f, .9f}; S.group(.006f); S.cone(iron, {-1.6f, 2.95f, .9f}, {-.35f, 2.95f, .9f}, .016f, .013f); S.tube(iron, {{-1.5f, 2.4f, .9f}, {-1.2f, 2.5f, .9f}, {-1.0f, 2.9f, .9f}}, {.012f, .012f, .012f}, 6); for (int e : {-1, 1}) S.cone(iron, w + V{e * .17f, .33f, 0}, w + V{e * .19f, .17f, -.04f}, .008f, .008f); S.box(wood, w + V{0, -.02f, -.06f}, {.25f, .19f, .018f}, .012f, {1, .06f, .1f}, {0, 1, .25f}); S.ring(iron, w + V{0, -.02f, -.08f}, {0, .25f, -1}, .11f, .012f);

  // rain, seen only where the light catches it
  int wet[5]; for (int i = 0; i < 5; i++) wet[i] = S.mat(eyeMat(rgb(0xffe6a0), .07f * std::pow(2.f, i))); S.group();
  for (int i = 0; i < 170; i++) { V o = S.rng.ball() * V{1.5f, 2.0f, 1.2f}, p = g + o + V{0, .2f, 0}; float d = len(o), k = 1 / (1 + d * d * 3.2f); if (p.y < .1f || d < .3f) continue; int m = clamp(int(k * 5.5f * S.rng.r(.5f, 1.3f)), 0, 4); float l = S.rng.r(.10f, .42f); S.cone(wet[m], p, p + V{-.09f, -1, .03f} * l, .0015f, .0008f); }
  int blue = S.mat(eyeMat(rgb(0x7f95c8), .035f)); for (int i = 0; i < 90; i++) { float z = S.rng.r(-2.6f, 3); V p{edge(z, S.rng.r(-1, 1)) - .35f, S.rng.r(.4f, 4.6f), z}; S.cone(blue, p, p + V{-.09f, -1, .03f} * S.rng.r(.25f, .6f), .0014f, .0010f); }
  for (int i = 0; i < 40; i++) { float z = S.rng.r(-1, 4.6f), x = S.rng.r(-1.3f, 1.5f); S.ell(wet[S.rng.u() < .3f ? 3 : 2], {x, S.rng.r(.02f, .06f), z}, {.005f, .008f, .005f}); } // drops leaping off the stones

  // the archway over your head
  V q{-.45f, 2.0f, -3.2f}; const float R = 1.12f; S.group(.01f);
  for (int i = 0; i <= 13; i++) { float a = i * PI / 13; V n{-std::cos(a), std::sin(a), 0}; S.box(stone, q + n * (R + .2f + S.rng.r(-.015f, .015f)), {.135f, .2f, .3f}, .025f, {std::sin(a), std::cos(a), 0}, n + S.rng.ball() * .02f); }
  for (int s : {-1, 1}) for (int j = 0; j < 6; j++) S.box(stone, q + V{s * (R + .3f), -.18f - j * .36f, 0}, {.3f + S.rng.r(-.02f, .02f), .172f, .3f + S.rng.r(-.02f, .02f)}, .025f, {1, S.rng.r(-.02f, .02f), S.rng.r(-.02f, .02f)}); S.box(stone, q + V{0, R + 1.0f, 0}, {3, .72f, .28f}, .02f);

  // a barrel under the arch, with a few little bottles left on it
  V k{.44f, 0, -3.75f}; int stave = mats(S, 0x2a2018, 0x100b08, BARK, .010f, 1.1f, .46f); S.group(.004f, .012f); S.ell(stave, k + V{0, .5f, 0}, {.285f, 1.02f, .285f}); S.box(stave, k + V{0, 1.5f, 0}, {.5f, .5f, .5f}, .001f, {1, 0, 0}, {0, 1, 0}, true); S.ell(stave, k + V{0, 1.0f, 0}, {.215f, .035f, .215f}, {1, 0, 0}, {0, 1, 0}, true);
  for (int i = 0; i < 18; i++) { float a = i * PI / 9; S.box(stave, k + polar(a, .287f, .5f), {.05f, 1.0f, .004f}, .002f, polar(a, 1, 0), {0, 1, 0}, true); } S.group(); for (float y : {.10f, .30f, .70f, .92f}) S.ring(iron, k + V{0, y, 0}, {0, 1, 0}, .287f * std::sqrt(1 - (y - .5f) * (y - .5f) / 1.04f), .013f);
  int vial = S.mat(lit(skin(0x120d1c, 0x07050c, SMOOTH, 0, 1, .1f), GLIM2 * .42f, 0, 4, .03f, 1));
  auto bottle = [&](V p, V up, float h, float r) { up = norm(up); S.group(.012f); S.cone(vial, p + up * h, p + up * r, r, r); S.cone(vial, p + up * h, p + up * (h + r + .03f), r * .42f, r * .38f, 0, 0); S.group(.003f); S.cone(vial, p + up * (h + r + .026f), p + up * (h + r + .03f), r * .5f, r * .5f, 0, 0); S.cone(stave, p + up * (h + r + .03f), p + up * (h + r + .05f), r * .33f, r * .3f); S.halo(p + up * (h * .45f), .034f, GLIM2, .5f); };
  bottle(k + V{.12f, .992f, .02f}, {.02f, 1, 0}, .10f, .027f); bottle(k + V{.05f, .992f, -.08f}, {0, 1, .03f}, .062f, .023f); bottle(k + V{.0f, .992f, .07f}, {-.03f, 1, 0}, .12f, .025f); bottle(k + V{-.06f, .992f, -.05f}, {.02f, 1, 0}, .075f, .026f); bottle(k + V{-.125f, .992f, .03f}, {-.05f, 1, 0}, .095f, .022f); bottle(k + V{-.05f, 1.016f, -.150f}, {-1, .02f, -.25f}, .06f, .022f);
  lampAt(L, k + V{0, 1.10f, -.2f}, V{1.6f, .7f, 4} * .35f, .2f, .05f);

  lampAt(L, {-.35f, 2.75f, -2.1f}, V{.55f, 1.15f, 2.9f} * 1.1f, .7f, .4f); lampAt(L, {-.2f, .9f, -2.0f}, V{.5f, 1.05f, 2.7f} * .45f, .7f, .4f); // what little falls from the sky, just outside the arch
  moon(L, {.3f, .8f, .8f}, V{.05f, .09f, .20f}, .2f); moon(L, {-.4f, .8f, -1}, V{.03f, .045f, .09f}); L.skyTop = {.010f, .015f, .032f}; L.skyLow = {.003f, .004f, .008f};
  L.mist = V{.0022f, .0034f, .0070f}; L.mistTop = 1.1f; L.haze = V{.008f, .018f, .044f}; L.hazeFall = 1.6f; L.hazeFrom = 8; L.hazeDeep = 14; L.bloom = .8f; L.exposure = 1.5f;
}
