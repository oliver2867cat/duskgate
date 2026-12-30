#pragma once
#include "../pieces.h"

// The end: a room with no walls, a black mirror for a floor, a plain chair under three crowns of light, and a gate at the end of the world.
// The mirror is not a surface: everything that stands on it is built a second time, darker, upside down below it.
// What is far away is built at half size and half the distance, about the eye: it looks the same, and the shadows on the steps stay fine.
static void throne(Sculpt& S, Look& L, Cam& C) {
  const float EYE = 1.25f, K = .5f, GX = 1.12f, WALL = 6.4f; C.eye = {0, EYE, -7.4f}; C.at = {0, EYE, 0};
  const V PALE = rgb(0xdfe8ff), COLD{.62f, .74f, 1.f}, VIO = rgb(0x8a50ff), INDIGO = rgb(0x4a34ff), c{1.08f, 0, 1.6f}, slant{1.25f, 14, 1.1f};
  Mat none = skin(0x000000, 0x000000, SMOOTH, 0, 1, 1); none.metal = 1; const int black = S.mat(none); // takes no light at all
  for (int m : {1, -1}) { // the thing itself, then its reflection
    const float k = m > 0 ? 1 : .45f; auto F = [&](V p) { return V{p.x, p.y * m, p.z}; }; auto dark = [&](Mat a) { a.c1 = a.c1 * k; a.c2 = a.c2 * k; return S.mat(a); };
    int slab = dark(skin(0x5a5b64, 0x2b2c33, GROUND, .006f, 1.3f, .5f)), wood = dark(skin(0x8e6d50, 0x3e2b1e, BARK, .004f, 2.2f, .55f)), wet = dark(skin(0x6a6c78, 0x3a3c48, SMOOTH, 0, 1, .22f));
    // three low round steps, each a ring of worn slabs
    for (int i = 0; i < 3; i++) {
      float R = 1.46f - i * .33f, y = .115f * (i + 1); S.group(.012f, .003f); S.robe(slab, F(c + V{0, m > 0 ? y - .012f : y - .115f, 0}), .115f, R * .5f, R * .5f, 0, 1, 1, 0, 1, 0, R * .5f / .02f); S.ring(slab, F(c + V{0, y - .02f, 0}), {0, 1, 0}, R - .012f, .02f);
      const int N = 13 - i * 3; for (int j = 0; j < N; j++) { float t = (j + .3f * std::sin(j * 5.f + i * 2.f)) * 2 * PI / N + i; S.box(0, F(c + polar(t, R - .13f, y - .02f)), {.20f, .11f, .005f}, .001f, polar(t, 1, 0), {0, 1, 0}, true); }
    }
    S.group(); S.ring(wet, c, {0, 1, 0}, 1.468f, .006f); // where they meet the mirror
    // the chair
    const V o = c + V{0, .345f, 0}, f = norm(V{-.70f, 0, .71f}), r = norm(cross(f, {0, 1, 0})), u{0, 1, 0}; const float s = 1.14f;
    auto P = [&](float a, float y, float b) { return F(o + (r * a + u * y + f * b) * s); }; auto D = [&](V d) { return V{d.x, d.y * m, d.z}; };
    auto bar = [&](V a, V b, float w, float t, V up) { S.box(wood, (a + b) * .5f, {len(b - a) * .5f, w * s, t * s}, .006f, b - a, D(up)); };
    S.group(.004f); for (float b : {-.17f, -.055f, .06f, .175f}) S.box(wood, P(S.rng.r(-.006f, .006f), .455f, b + .01f), {.245f * s, .016f * s, .054f * s}, .006f, D(r), D(u)); // seat boards
    for (int e : {-1, 1}) { bar(P(e * .205f, 0, .19f), P(e * .205f, .44f, .19f), .021f, .021f, f); bar(P(e * .205f, 0, -.21f), P(e * .205f, .5f, -.19f), .022f, .022f, f); bar(P(e * .205f, .48f, -.19f), P(e * .205f, 1.42f, -.33f), .022f, .02f, f); S.ell(wood, P(e * .205f, 1.44f, -.333f), {.026f * s, .032f * s, .026f * s}); bar(P(e * .205f, .15f, -.2f), P(e * .205f, .15f, .19f), .014f, .010f, u); bar(P(e * .205f, .41f, -.2f), P(e * .205f, .41f, .19f), .03f, .010f, u); }
    bar(P(-.2f, .24f, .19f), P(.2f, .24f, .19f), .014f, .010f, u); bar(P(-.2f, .41f, .19f), P(.2f, .41f, .19f), .03f, .010f, u); bar(P(-.2f, .2f, -.2f), P(.2f, .2f, -.2f), .014f, .010f, u);
    for (int i = 0; i < 4; i++) { float y = .66f + i * .205f, b = -.19f - (y - .48f) * .149f; for (int e : {-1, 1}) bar(P(0, y, b - .022f), P(e * .205f, y + .004f * i, b), i == 3 ? .055f : .038f, .009f, u); }
    // three thin crowns, hanging: flat bands with small points, bright on one side and all but gone on the other
    int band[6]; for (int i = 0; i < 6; i++) band[i] = S.mat(eyeMat(mix(VIO, PALE, .35f + .13f * i), (m > 0 ? 1.5f : .42f) * std::pow(.52f, 5 - i)));
    for (int j = 0; j < 3; j++) {
      const float R = .68f - .14f * j, y = 2.60f + .52f * j, lit0 = 1.9f + j * 2.2f; const V n = norm(V{(j - 1) * .10f, 1, .05f - .05f * j}), h = c + V{0, y, 0}; V a, b; basis(n, a, b); const int N = 44, points = 11 - 2 * j; S.group(); auto at = [&](float t) { return a * std::cos(t) + b * std::sin(t); }; auto how = [&](float t) { return band[int(5.99f * std::pow(.5f + .5f * std::cos(t - lit0), .8f))]; };
      for (int i = 0; i < N; i++) { float t0 = i * 2 * PI / N, t1 = (i + 1) * 2 * PI / N; S.cone(how(t0), F(h + at(t0) * R), F(h + at(t1) * R), .009f, .009f, 0, 1, .2f, D(at((t0 + t1) * .5f))); }
      for (int i = 0; i < points * 2; i++) { float t = i * PI / points + j; V p = h + at(t) * R; S.cone(how(t), F(p), F(p + n * (i % 2 ? .05f : .13f)), i % 2 ? .006f : .009f, .0012f); }
    }
    // the light it stands in: a lamp very high up behind it, seen through a round hole just above the picture, and a little cold light from the side
    S.group(); S.ring(black, F(c + slant * (6.9f / 14)), {0, 1, 0}, 1.18f, .50f); lampAt(L, F(c + slant), COLD * (m > 0 ? 40.f : 18.f), 10, .22f); lampAt(L, F(V{3.4f, 2.7f, -3.2f}), COLD * (m > 0 ? 1.7f : .8f), 4, .4f);
    lampAt(L, F(V{-.4f, 1.9f, 3.5f}), VIO * (m > 0 ? 6.f : 2.f), 1.6f, .12f); if (m > 0) lampAt(L, V{3.9f, 3.0f, 3.3f}, COLD * 9, 2.2f, .15f);
    const V top = c + slant * (9.f / 14), low = c + V{0, .3f, 0}; S.shaft(F(top), F(low), .45f, 1.05f, COLD, m > 0 ? .30f : .08f); S.shaft(F(low), F(top), .95f, .40f, COLD, m > 0 ? .30f : .09f);
    // far off, the outline of a gate
    auto G = [&](float x, float y, float z) { return V{GX + x * K, EYE + y * m * K, -7.4f + (22.9f + z) * K}; }; auto block = [&](float x, float y0, float y1, float w, float z, float d) { S.box(black, G(x, (y0 + y1) * .5f, z), V{w, (y1 - y0) * .5f, d} * K, .006f); };
    const float w = 2.35f, sp = 3.1f; int rimL = S.mat(eyeMat(VIO, m > 0 ? .045f : .02f)); S.group();
    for (int e : {-1, 1}) {
      block(e * 3.2f, 0, 8.7f, .86f, 0, .5f); block(e * 4.3f, 0, 5.9f, .36f, 0, .45f); block(e * 4.85f, 0, 3.7f, .28f, 0, .4f); block(e * 5.3f, 0, 1.9f, .25f, 0, .35f); block(e * 3.2f, 0, 1.1f, 1.05f, -.2f, .5f);
      for (float x : {-.62f, .62f}) S.cone(black, G(e * 3.2f + x, 8.6f, 0), G(e * 3.2f + x, 9.7f, 0), .2f * K, .01f); S.cone(black, G(e * 3.2f, 8.6f, 0), G(e * 3.2f, 10.3f, 0), .42f * K, .01f); S.cone(black, G(e * 4.3f, 5.9f, 0), G(e * 4.3f, 6.9f, 0), .24f * K, .01f); S.cone(black, G(e * 4.85f, 3.7f, 0), G(e * 4.85f, 4.5f, 0), .2f * K, .01f); S.cone(black, G(e * 5.3f, 1.9f, 0), G(e * 5.3f, 2.5f, 0), .16f * K, .01f);
      for (int i = 0; i < 10; i++) { float a = (i + .5f) * PI / 30, R = 2 * w; auto at = [&](float q) { return G(e * (-w + q * std::cos(a)), sp + q * std::sin(a), 0); }; V fw{-e * std::sin(a), std::cos(a) * m, 0}, up{e * std::cos(a), std::sin(a) * m, 0}; S.box(black, at(R + .28f), V{.27f, .28f, .45f} * K, .004f, fw, up); S.box(rimL, at(R - .06f) + V{0, 0, .12f}, V{.26f, .06f, .05f} * K, .002f, fw, up); }
      for (int i = 0; i < 8; i++) { float x = (i + .5f) * w / 8; block(e * x, sp + std::sqrt(4 * w * w - (x + w) * (x + w)) + .32f, 7.9f, w / 15.5f, .1f, .4f); } S.box(rimL, G(e * (w - .06f), sp * .5f, .24f), V{.06f, sp * .5f, .05f} * K, .002f);
      for (int i = 0; i < 4; i++) block(e * (.3f + i * .56f), 7.8f, 8.15f, .15f, 0, .3f);
    }
    // and what little light there is behind it
    const float zg = m > 0 ? 7.5f : 5.25f, q = (zg + 7.4f) / 14.9f, gx = GX * (zg + 7.4f) / (22.9f * K), pw = m > 0 ? 1 : .75f;
    for (int i = -4; i <= 4; i++) S.shaft({gx + i * .95f * q, EYE - .55f * m, zg}, {gx + i * 1.05f * q, EYE + (4.6f - .35f * std::abs(i)) * m * q, m > 0 ? zg : 4.6f}, .85f * q, 1.0f * q, mix(VIO, INDIGO, .4f), pw * .24f * std::exp(-i * i * .12f));
    for (int e : {-1, 1}) S.shaft({gx - e * .9f, EYE + .12f * m, zg}, {gx + e * 6.f, EYE + .02f * m, zg}, .75f * q, .45f * q, VIO, pw * .60f); S.shaft({gx - 6.4f, EYE + .02f * m, zg}, {gx + 1, EYE + .02f * m, zg}, .55f * q, .40f * q, VIO, pw * .34f);
  }
  // the edge of the world, sharp, with the light behind it
  S.group(); S.box(black, {0, EYE - 4.13f, WALL - .36f * 4.1f}, {5.2f, 4.36f, .1f}, .004f, {1, 0, 0}, {0, 1, .36f}); S.box(black, {GX, 0, 8.5f}, {.1f, .1f, .1f}, .01f); // it leans, so that it ends below the picture
  // thin fog: banks of it far off, a little lying about the steps
  for (int i = 0; i < 9; i++) { float Z = 13 + i * i * .75f, q = 11.05f / Z, x = edge(3.65f, S.rng.r(-.9f, .9f)), w = S.rng.r(.8f, 2.2f); V a{x - w, EYE - EYE * q, 3.65f}, b{x + w, EYE - EYE * q + S.rng.r(-.02f, .02f), 3.65f}; if (i % 2) std::swap(a, b); S.shaft(a, b, .24f * q, .34f * q, mix(COLD, VIO, .6f), .55f); }
  S.shaft({c.x + 3.4f, .02f, 3.2f}, {c.x - 5.2f, .02f, 3.4f}, .18f, .36f, mix(COLD, VIO, .35f), .42f); S.shaft({c.x - 5.0f, .0f, 3.6f}, {c.x + 1.6f, .06f, 2.9f}, .30f, .16f, mix(COLD, VIO, .5f), .34f); S.shaft({c.x + 2.6f, .0f, .1f}, {c.x - 4.6f, .0f, -.5f}, .10f, .24f, mix(COLD, VIO, .3f), .30f);
  // dust in the shaft
  int mote[3]; for (int i = 0; i < 3; i++) mote[i] = S.mat(eyeMat(PALE, .25f + .35f * i)); S.group();
  for (int i = 0; i < 54; i++) { float h = S.rng.r(.8f, 5.2f); V p = c + slant * (h / 14) + S.rng.ball() * (.72f - .07f * h); p.y = h; float q = S.rng.r(.0025f, .006f); S.ell(mote[i % 3], p, {q, q, q}); }
  L.skyTop = {.006f, .007f, .014f}; L.skyLow = {.004f, .003f, .009f}; L.haze = V{.040f, .021f, .092f}; L.hazeFall = 5; L.hazeFrom = 10.6f; L.hazeDeep = 3.6f; L.bloom = .6f; L.steps = 100;
}
