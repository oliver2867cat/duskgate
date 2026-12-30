#pragma once
#include "../pieces.h"

// The inside of the gate you were left in: a black tunnel, an enormous door that is shut, and the light that gets round it.
// On the screen +x is to the left.
static void door(Sculpt& S, Look& L, Cam& C) {
  C.cx = -.06f; // the door stands a little to the right, to leave the left wall room
  const float Z = 8, A = 2.45f, Y = 4.6f, T = Y + A; // the face of the door, half its width, where its round top begins, and its top
  int rock = mats(S, 0x3a3b40, 0x0e0f12, ROCK, .075f, .7f, .42f), chip = mats(S, 0x3c3d42, 0x0f1013, ROCK, .05f, 1.7f, .45f), dressed = mats(S, 0x5a5c60, 0x1f2023, ROCK, .03f, 1.3f, .6f), wet = mats(S, 0x2c2d31, 0x0b0c0e, ROCK, .035f, 1.0f, .3f);
  int oak = mats(S, 0x3a3530, 0x141210, BARK, .012f, 1.2f, .62f), iron = S.mat(steel(0x605e5b, 0x1c1b1b, .55f, .004f)), bare = mats(S, 0xd0d2d6, 0x8c8e92, SMOOTH, .001f, 2, .35f), worn = mats(S, 0x74767a, 0x4c4e52, SMOOTH, .001f, 2, .4f), face = mats(S, 0x67696d, 0x3c3e42, GROUND, .012f, 2.1f, .7f), deep = mats(S, 0x08080a, 0x040405, SMOOTH, .002f, 6, .9f);
  int faint = S.mat(eyeMat(rgb(0xe8f0ff), 1.1f)), day = S.mat(eyeMat(rgb(0xf0f5ff), 3.2f)), hot = S.mat(eyeMat(rgb(0xf8fbff), 5.5f));
  auto rim = [&](float x) { return Y + std::sqrt(std::max(0.f, A * A - x * x)); }; // height of the opening at x

  // floor, back walls and roof, so that nothing outside is ever seen
  S.group(); S.box(wet, {0, -.3f, .2f}, {4.8f, .3f, 9}, .01f); for (int s : {-1, 1}) S.box(rock, {s * 4.8f, 4.4f, .2f}, {.5f, 4.8f, 9}, .1f); S.box(rock, {0, 9.4f, .2f}, {5, .5f, 9}, .1f); S.box(rock, {0, 4.4f, Z + 1}, {5, 4.8f, .4f}, .1f);

  // the door: boards, iron edges, straps, and a plate at the height of a person's hands
  for (int s : {-1, 1}) {
    S.group(.004f); for (int i = 0; i < 10; i++) { float x = .125f + i * .245f, h = rim(x - .1f) + .06f; S.box(oak, {s * x, h * .5f + .06f, Z + .16f + S.rng.r(-.014f, .014f)}, {.117f, h * .5f, .14f}, .012f); }
    S.group(.008f); S.box(iron, {s * .13f, T * .5f, Z}, {.1f, T * .5f - .06f, .035f}, .012f); S.box(iron, {s * (A - .15f), Y * .5f, Z}, {.11f, Y * .5f - .04f, .035f}, .012f);
    for (int i = 0; i < 9; i++) { float a = (i + .5f) * .1712f; V d{s * std::cos(a), std::sin(a), 0}; S.box(iron, V{0, Y, Z} + d * (A - .15f), {.198f, .11f, .035f}, .012f, {-d.y, d.x, 0}, d); }
    for (float y : {.34f, 2.5f, 3.3f, 4.1f, 4.9f, 5.7f}) {
      float r = A - .15f, w = std::sqrt(std::max(0.f, r * r - std::max(0.f, y - Y) * std::max(0.f, y - Y))); S.group(.01f); S.box(iron, {s * (w * .5f + .28f), y, Z - .02f}, {w * .5f - .28f, .085f, .03f}, .01f); S.box(iron, {s * .56f, y, Z - .02f}, {.1f, .1f, .03f}, .01f, {1, 1, 0});
      S.group(); for (int i = 0; i < 7; i++) { float x = .72f + i * .27f; if (x < w - .15f) S.ell(iron, {s * x, y, Z - .052f}, {.03f, .03f, .026f}); }
    }
    S.group(.01f); S.box(iron, {s * 1.25f, 1.42f, Z - .02f}, {1.0f, .72f, .03f}, .012f); S.group();
    for (int i = 0; i < 27; i++) S.ell(iron, {s * .13f, .2f + i * .26f, Z - .04f}, {.028f, .028f, .026f});
    for (int i = 0; i < 18; i++) S.ell(iron, {s * (A - .15f), .2f + i * .26f, Z - .04f}, {.028f, .028f, .026f});
    for (int i = 0; i < 9; i++) for (float y : {.77f, 2.07f}) S.ell(iron, {s * (.3f + i * .238f), y, Z - .055f}, {.026f, .026f, .024f});
  }
  // three days of trying: nails, four fingers at a time; then something hard; and stabs at the seam, where the two halves meet
  S.group(); for (int i = 0; i < 16; i++) {
    int s = i % 2 ? 1 : -1; float x = s * (.08f + 1.7f * std::pow(S.rng.u(), 1.8f)), y = S.rng.r(1.55f, 2.1f), l = S.rng.r(.3f, .8f); V d = norm(V{S.rng.r(-.4f, .4f), -1, 0}), o{d.y, -d.x, 0};
    for (int j = 0; j < 4; j++) { float e = l * S.rng.r(.4f, 1); V p = V{x, y - S.rng.r(0, .09f), Z - .055f} + o * (j * .05f); S.tube(worn, {p, p + d * (e * .5f) + o * S.rng.r(-.03f, .03f), p + d * e}, {.002f, S.rng.r(.003f, .006f), .0015f}, 3, .5f, {0, 0, 1}); }
  }
  for (int i = 0; i < 17; i++) { int s = i % 2 ? 1 : -1; V p{s * (.07f + 1.1f * std::pow(S.rng.u(), 2.4f)), S.rng.r(1.5f, 2.14f), Z - .055f}, d = norm(V{S.rng.r(-.35f, .35f), -1, 0}); float e = S.rng.r(.35f, 1.15f); S.tube(bare, {p, p + d * (e * .4f) + V{S.rng.r(-.04f, .04f), 0, 0}, p + d * e}, {.002f, S.rng.r(.005f, .01f), .0015f}, 5, .5f, {0, 0, 1}); }
  for (int i = 0; i < 16; i++) { int s = i % 2 ? 1 : -1; V p{s * .035f, S.rng.r(1.25f, 2.05f), Z - .055f}; S.horn(bare, p, {s * 1.f, S.rng.r(-.5f, .3f), 0}, {s * 1.f, S.rng.r(-.7f, .2f), 0}, S.rng.r(.08f, .24f), S.rng.r(.006f, .012f), 3, .5f); }

  // the light that gets round it: uneven, because nothing that old fits, and widest where somebody pulled
  S.group(); auto open = [&](V p) { return clamp(.42f + 1.1f * noise(p * .7f + V{2, 0, 0}) + .8f * noise(p * 2.9f + V{5, 5, 5}), .02f, 1) + (std::fabs(p.x) < .1f ? 1.3f * std::exp(-(p.y - 1.75f) * (p.y - 1.75f) * 9) : 0); };
  auto leak = [&](V p, V q) { float a = open(p), b = open(q), m = (a + b) * .5f; S.cone(m < .28f ? faint : m < .95f ? day : hot, p, q, .005f + .0075f * a, .005f + .0075f * b); };
  auto line = [&](V a, V b, int n) { for (int i = 0; i < n; i++) leak(mix(a, b, i / float(n)), mix(a, b, (i + 1.f) / n)); };
  line({0, .02f, Z - .02f}, {0, T + .03f, Z - .02f}, 44); line({-A, .03f, Z - .02f}, {A, .03f, Z - .02f}, 30); for (int s : {-1, 1}) { line({s * A, .02f, Z}, {s * A, Y, Z}, 28); for (int i = 0; i < 22; i++) { float a = i * PI / 44, b = (i + 1) * PI / 44; leak({s * A * std::cos(a), Y + A * std::sin(a), Z}, {s * A * std::cos(b), Y + A * std::sin(b), Z}); } }

  // the frame: dressed blocks set at a slant, so the light runs along them
  auto block = [&](V d, V foot, float half) { V x = norm(d * .62f + V{0, 0, -.8f}), n = norm(d * -.8f + V{0, 0, -.62f}), t{-d.y, d.x, 0}; float w = S.rng.r(.36f, .44f); S.box(dressed, foot + d * .025f + V{0, 0, .04f} + x * w - n * (.3f + S.rng.r(-.02f, .03f)), {w, half, .3f}, .025f, x, t); S.box(dressed, foot + d * (1.02f + S.rng.r(-.04f, .04f)) + V{0, 0, -.62f}, {S.rng.r(.4f, .5f), half * 1.02f, .3f}, .05f, d, t); };
  S.group(.008f); for (int s : {-1, 1}) for (int i = 0; i < 8; i++) block({float(s), 0, 0}, {s * A, .29f + i * .575f, Z}, .28f); for (int i = 0; i < 15; i++) { float a = (i + .5f) * PI / 15; V d{std::cos(a), std::sin(a), 0}; block(d, V{0, Y, Z} + d * A, .285f); }

  // the tunnel: raw black rock in rough ribs, closing in towards you
  auto rib = [&](float z, float w, float h, float s, int n) {
    S.group(.04f); for (int k = 0; k < 2; k++) for (int i = 0; i < n; i++) {
      float a = ((i + S.rng.r(.2f, .8f)) / n * 2 - 1) * PI * .5f, sx = std::sin(a), cy = std::cos(a), q = s * S.rng.r(.7f, 1.25f), out = k * s * 1.1f; V d{(sx < 0 ? -1.f : 1.f) * std::pow(std::fabs(sx), .55f), std::pow(std::max(cy, 0.f), .7f), 0};
      V p{d.x * (w + q * .8f + out), d.y * (h + q * .8f + out), z + S.rng.r(-.6f, .6f) * s + k * .5f}; float D = p.z + 7.4f, X = p.x / D, W = (p.y - 1.9f) / D, e = q * 1.3f / D;
      if (p.z < -1 && X + e > .18f && X - e < .36f && W + e > -.24f && W - e < .2f) continue; // the wall with the marks stays free
      if ((W < .175f ? std::fabs(X) : len({X, W - .175f, 0})) < .176f + e * .9f) continue; // and so does the line of light
      S.box(rock, p, {q, q * S.rng.r(.7f, 1.2f), q * S.rng.r(.8f, 1.2f)}, .05f, V{1, .3f, 0} + S.rng.ball() * .7f, V{-.2f, 1, 0} + S.rng.ball() * .6f);
    }
  };
  S.rng = Rng(23); rib(-2.4f, 1.3f, 4.15f, .3f, 19); rib(-.2f, 1.95f, 5.3f, .38f, 19); rib(2.2f, 2.65f, 6.3f, .46f, 19); rib(4.6f, 3.25f, 7.5f, .5f, 19);
  S.rng = Rng(31); S.group(.01f); for (int i = 0; i < 44; i++) { float z = S.rng.r(-2, 7), x = edge(z, S.rng.r(.55f, .9f)) * (i % 2 ? 1 : -1), s = S.rng.r(.05f, .2f); boulder(S, chip, {x, s * .3f, z}, s); } for (int i = 0; i < 12; i++) { float s = S.rng.r(.04f, .1f); boulder(S, chip, {S.rng.r(-2.3f, 2.3f), s * .3f, Z - S.rng.r(.15f, .8f)}, s); }

  S.group(.01f); for (int i = 0; i < 95; i++) { float z = -4.6f + 12.2f * (i + S.rng.u()) / 95, D = z + 7.4f, s = S.rng.r(.28f, .62f) * (.55f + .06f * D), a = S.rng.r(0, PI); S.box(wet, {edge(z, S.rng.r(-.95f, 1.0f)), S.rng.r(-.05f, .03f) - .05f * smooth(5.4f, 7, z), z}, {s, .07f, s * S.rng.r(.5f, .9f)}, .025f, {std::cos(a), S.rng.r(-.07f, .07f), std::sin(a)}, V{S.rng.r(-.07f, .07f), 1, S.rng.r(-.05f, .09f)}); }

  // the wall where you counted: three days, and under the third a chair
  V c{1.40f, 1.80f, -1.75f}, n = norm(V{-.76f, .16f, -.63f}), u = norm(cross({0, 1, 0}, n)), v = cross(n, u); auto at = [&](float a, float b, float d = 0) { return c + u * a + v * b + n * d; };
  S.group(.03f, .004f); S.box(face, at(-.06f, -.35f, -.2f), {.6f, 1.55f, .2f}, .05f, u + v * .05f, v); S.box(face, at(-.5f, -.2f, -.17f), {.22f, 1.5f, .2f}, .04f, u - n * .07f, v + u * .10f); S.box(face, at(.2f, -.95f, -.18f), {.3f, .5f, .2f}, .04f, u + n * .05f - v * .3f, v + n * .05f);
  auto groove = [&](float ax, float ay, float bx, float by, float w) { V a = at(ax, ay), b = at(bx, by), d = b - a; S.ell(0, (a + b) * .5f, {len(d) * .56f, w * 1.25f, .055f}, d, cross(n, d), true); };
  for (int i = 0; i < 3; i++) groove(-.235f + i * .165f, .83f - .03f * i, -.225f + i * .15f, .36f + .02f * i, .025f);
  { // a plain chair with a high back
    const float x = .03f, y = -.52f, w = .0185f, k = .84f; auto g = [&](float a, float b, float c1, float d) { groove(x + a * k, y + b * k, x + c1 * k, y + d * k, w); };
    g(0, 0, .005f, .83f); g(.21f, .05f, .205f, .88f); g(-.01f, .80f, .22f, .85f); g(0, .6f, .21f, .65f); g(0, .33f, .21f, .38f); g(.21f, .38f, .41f, .28f); g(0, .33f, .19f, .22f); g(.19f, .22f, .41f, .285f); g(.19f, .23f, .185f, -.13f); g(.4f, .28f, .405f, -.05f);
  }
  S.group(); S.box(deep, at(-.06f, -.35f, -.238f), {.54f, 1.45f, .2f}, .05f, u + v * .05f, v); S.rng = Rng(47);
  S.group(.03f); for (int i = 0; i < 9; i++) { float s = S.rng.r(.16f, .26f); S.box(rock, at(-.75f + i * .16f, 1.12f + S.rng.r(-.05f, .22f) + .04f * i, S.rng.r(-.1f, .06f)), {s, s * .8f, s}, .04f, u + S.rng.ball() * .6f, v + S.rng.ball() * .6f); } // the raw rock it is part of
  for (int i = 0; i < 16; i++) { float s = S.rng.r(.06f, .12f); S.box(chip, at(.51f + S.rng.r(-.03f, .03f) + .004f * i, 1.12f - i * .185f, S.rng.r(-.13f, -.03f)), {s, s * 1.3f, s}, .03f, u + S.rng.ball() * .7f, v + S.rng.ball() * .5f); }
  for (int i = 0; i < 18; i++) { float s = S.rng.r(.1f, .22f), a = -.7f + i * .075f; S.box(chip, at(a, (a < .05f ? -1.15f : -1.55f) + S.rng.r(-.3f, .08f), S.rng.r(-.06f, .22f)), {s, s * .8f, s * .9f}, .04f, u + S.rng.ball() * .8f, v + S.rng.ball() * .8f); }

  // your lantern, which went out on the first day, on a flat stone under the marks
  int tin = S.mat(steel(0x55534f, 0x1a1918, .42f));
  { V p = at(-.06f, -.92f, .22f); S.group(.02f); S.box(chip, p - V{0, .28f, 0}, {.19f, .1f, .17f}, .04f, u + V{0, .04f, 0}, {.05f, 1, 0}); S.group(.003f);
    for (int i = 0; i < 6; i++) { V q = polar(i * PI / 3 + .3f, .078f, 0); S.cone(tin, p + q + V{0, .1f, 0}, p + q * 1.1f - V{0, .14f, 0}, .0075f, .0075f); }
    for (float h : {.1f, -.02f, -.145f}) S.ring(tin, p + V{0, h, 0}, {0, 1, 0}, .083f, .0105f); S.ring(tin, p + V{0, .108f, 0}, {0, 1, 0}, .095f, .008f); S.cone(tin, p + V{0, .105f, 0}, p + V{0, .225f, 0}, .078f, .016f); S.cone(tin, p + V{0, .2f, 0}, p + V{0, .225f, 0}, .03f, .026f); S.box(tin, p - V{0, .165f, 0}, {.095f, .016f, .095f}, .01f);
    S.cone(face, p - V{0, .15f, 0}, p - V{0, .085f, 0}, .026f, .022f); S.ring(tin, p + V{0, .27f, 0}, u * .9f + n * .3f, .06f, .007f); }

  // light: only what the door lets through
  V cold{.94f, .97f, 1.03f};
  for (float y : {1.7f, 3.9f, 6.2f}) lampAt(L, {0, y, Z - .55f}, cold * 2, 1.0f, .5f);
  for (int s : {-1, 1}) { for (float y : {.9f, 2.6f, 4.2f}) lampAt(L, {s * (A - .12f), y, Z - .28f}, cold * 7, .4f, .4f); for (float a : {.35f, .85f, 1.35f}) lampAt(L, {s * (A - .12f) * std::cos(a), Y + (A - .12f) * std::sin(a), Z - .28f}, cold * 7, .4f, .4f); lampAt(L, {s * 1.2f, .3f, Z - .5f}, cold * 4, 1.0f, .3f); }
  lampAt(L, {-.4f, 4, 4.6f}, cold * 1.8f, 2.6f, .6f); lampAt(L, {-.2f, 3.2f, .2f}, cold * .7f, 1.8f, .5f); lampAt(L, at(.34f, .34f, .42f), cold * 26, .30f, .08f); lampAt(L, {.2f, 4.3f, -.6f}, cold * .6f, 1.4f, .4f); moon(L, {-.35f, .3f, -1}, V{.075f, .078f, .084f}, .3f);
  // one ray comes in over the top of the door and falls on the wall where you counted
  V top{0, T - .02f, Z - .15f}; for (int i = 0; i < 7; i++) { float k = (i - 3) / 3.f; S.shaft(top + V{S.rng.r(-.03f, .03f), 0, 0}, at(.1f + .28f * k * S.rng.r(.5f, 1), .12f + .5f * k, .05f), .03f, .2f, rgb(0xecf0f8), S.rng.r(.12f, .3f)); }
  for (int i = 0; i < 5; i++) S.shaft(at(.06f + S.rng.r(-.08f, .08f), -.36f + .22f * i, -.35f), top, .15f, .05f, rgb(0xecf0f8), S.rng.r(.35f, .6f));
  for (int i = 0; i < 18; i++) { float t = S.rng.r(.15f, .95f); S.halo(mix(top, at(.1f, .1f), t) + S.rng.ball() * (.05f + .3f * t), .013f, rgb(0xf2f6ff), 1.6f); }
  for (int i = 0; i < 18; i++) { float z = S.rng.r(-1, 7.5f); S.halo({edge(z, S.rng.r(-.6f, .6f)), S.rng.r(.3f, 5.5f), z}, .015f, rgb(0xe4ecfa), .8f); }
  S.halo({0, 3.6f, Z - 1.2f}, 2.6f, rgb(0xdfe8f6), .004f);
  L.haze = V{.014f, .0152f, .017f}; L.mist = V{.004f, .0046f, .0052f}; L.mistTop = .8f; L.skyTop = {.024f, .0252f, .0272f}; L.skyLow = {.010f, .0105f, .0115f}; L.bloom = .7f;
}
