#pragma once
#include "../pieces.h"

// A chapel on the bed of the river: the ribs of its vault, its leaning pews, and a great cracked bell still hanging in the light from far above.
// On the screen +x is to the left. Everything that grows leans the way the water runs, to the right.
static void chapel(Sculpt& S, Look& L, Cam&) {
  const V sun = norm(V{.36f, 1, .40f}); const float W = 3.0f, Y = 3.3f, R = 4.3f; // half the nave, where the vault springs, and the bend of its ribs
  int stone = mats(S, 0x8c9288, 0x343c39, ROCK, .032f, 1.2f, .8f), rubbleM = mats(S, 0x666c64, 0x262d2b, ROCK, .04f, 1.9f, .85f), silt = mats(S, 0x36433f, 0x111a1a, GROUND, .06f, .9f, .8f), ledger = mats(S, 0x5c6a64, 0x212b29, ROCK, .022f, 1.6f, .55f);
  int oak = mats(S, 0x4e4d42, 0x161917, BARK, .018f, 1.1f, .8f), iron = S.mat(steel(0x4c5450, 0x181c1b, .6f)), silver = S.mat(skin(0xdfe6da, 0x8d998f, SMOOTH, .001f, 2, .3f, .3f));
  Mat bz = skin(0x98aa9f, 0x2a2f2b, METAL, .018f, 1.7f, .5f, .2f); bz.metal = .3f; int bronze = S.mat(bz); Mat wd = skin(0x47544a, 0x16201c, SMOOTH, .004f, 2, .55f, .3f); wd.through = .35f; int weed = S.mat(wd);

  // the bed of the river
  S.group(); S.box(silt, {0, -.3f, 4.6f}, {8.5f, .3f, 13.2f}, .01f); S.ell(stone, {0, 13.6f, -8.4f}, {.1f, .1f, .1f}); // the second keeps the light volume tall enough
  S.box(stone, {0, 9.0f, -2}, {8, .25f, 7.2f}, .05f); // the vault over your head still stands, and keeps the foreground dark

  auto beam = [&](int m, V a, V b, float w, float h, V up = {0, 1, 0}) { S.box(m, (a + b) * .5f, {len(b - a) * .5f, h, w}, .02f, b - a, up); };
  // a clustered pillar
  auto column = [&](V p, float h) { S.group(.02f); S.box(stone, p + V{0, .14f, 0}, {.5f, .18f, .5f}, .04f); S.cone(stone, p + V{0, .3f, 0}, p + V{0, h, 0}, .26f, .25f); for (int i = 0; i < 4; i++) { V q = polar(i * PI / 2 + PI / 4, .27f, 0); S.cone(stone, p + q + V{0, .3f, 0}, p + q + V{0, h, 0}, .09f, .085f); } S.ring(stone, p + V{0, h - .1f, 0}, {0, 1, 0}, .34f, .06f); S.box(stone, p + V{0, h + .06f, 0}, {.44f, .12f, .44f}, .04f); };
  // half a rib of the vault, from the pillar on side s up to t (1 reaches the crown); a broken one ends in torn stones
  auto rib = [&](float s, float z, float t1, float r = .19f) {
    const float full = std::acos((R - W) / R); int n = 13; std::vector<V> p; std::vector<float> q; S.group(.012f); V d, c;
    for (int i = 0; i < n; i++) { float a = (i + .5f) / n; if (a > t1) break; float g = a * full; d = V{s * std::cos(g), std::sin(g), 0}; c = V{s * (W - R) + 0, Y, z} + d * R; S.box(stone, c + d * .1f, {r * 1.25f, R * full / n * .5f - .008f, r}, .03f, d, {-d.y, d.x, 0}); p.push_back(c - d * (r * 1.1f)); q.push_back(.075f); }
    if (p.size() > 1) S.tube(stone, p, q, int(p.size()) + 1);
    if (t1 < 1) for (int i = 0; i < 3; i++) S.box(stone, c + V{-s * .1f, .16f + .1f * i, 0} + S.rng.ball() * .1f, {.13f, .1f, .12f}, .03f, S.rng.ball(), {0, 1, .3f});
  };
  const float bays[] = {1.6f, 4.6f, 7.6f, 10.6f, 13.6f};
  for (int i = 0; i < 5; i++) for (int s : {-1, 1}) { column({s * (W + .12f), 0, bays[i]}, Y); if (i != 1) rib(s, bays[i], i == 0 ? 1 : i == 2 ? (s > 0 ? 1.f : .5f) : i == 3 ? (s > 0 ? .6f : 1.f) : 1); }
  S.group(.02f); for (int i = 0; i < 9; i++) if (i != 3 && i != 4 && i != 6) S.box(stone, {S.rng.r(-.02f, .02f), Y + 4.02f, 7.6f + i * .72f}, {.2f, .22f, .34f}, .03f); // what is left of the ridge

  // the gable at the far end, half fallen, with three tall lights
  S.group(.03f, .02f); S.box(stone, {0, 3, 16.6f}, {5.4f, 3.2f, .4f}, .05f); for (int i = 0; i < 22; i++) { float x = -4.2f + 8.4f * i / 21, top = 10.2f - 1.0f * std::fabs(x) - (x > .4f ? 1.6f * smooth(.4f, 1.6f, x) : 0) + S.rng.r(-.35f, .35f); S.box(stone, {x, top * .5f + 2, 16.6f}, {.24f, top * .5f - 2, .38f}, .05f); }
  for (float x : {-1.5f, 0.f, 1.5f}) { float h = x == 0 ? 2.5f : 2.0f; S.box(0, {x, 3.6f, 16.4f}, {.4f, h, 1}, .02f, {1, 0, 0}, {0, 1, 0}, true); S.box(0, {x, 3.6f + h, 16.4f}, {.283f, .283f, 1}, .02f, {1, 1.25f, 0}, {-1.25f, 1, 0}, true); }
  for (int i = 0; i < 7; i++) { float k = i / 6.f; int m = S.mat(eyeMat(V{.62f, .74f, .66f}, .05f + .10f * k)); S.group(); S.box(m, {0, 1.6f + i * .92f, 17.3f}, {3, .47f, .05f}, .01f); }
  S.group(.004f); for (float x : {-1.5f, 0.f, 1.5f}) { for (int i = 0; i < 4; i++) S.box(iron, {x, 1.9f + i * 1.0f, 16.5f}, {.42f, .025f, .02f}, .008f); S.box(stone, {x, 3.8f, 16.5f}, {.035f, 2.7f, .05f}, .01f); }

  // the bell and the frame it hangs in
  const V crown{.95f, 5.75f, 4.6f}, B = norm(V{-.17f, 1, .1f}); const float H = 2.2f; V F = norm(V{.3f, 0, -.95f}); F = norm(F - B * dot(F, B)); V Q = cross(B, F); auto ax = [&](float t) { return crown - B * (t * H); };
  const float T[] = {0, .1f, .25f, .5f, .7f, .85f, 1}, P[] = {.36f, .57f, .66f, .74f, .85f, .99f, 1.18f}; auto rad = [&](float t) { int i = 0; while (i < 5 && t > T[i + 1]) i++; return mix(P[i], P[i + 1], (t - T[i]) / (T[i + 1] - T[i])); };
  S.group(.05f, .015f); for (int i = 0; i < 6; i++) S.cone(bronze, ax(T[i]), ax(T[i + 1]), P[i], P[i + 1]);
  for (float t : {.985f, .9f, .865f, .52f, .3f, .26f, .13f}) S.ring(bronze, ax(t), B, rad(t) + (t > .95f ? -.03f : .014f), t > .95f ? .07f : .024f);
  S.box(0, ax(1) - B * 1.42f, {1.7f, 1.4f, 1.7f}, .01f, Q, B, true); S.ell(0, ax(1.02f), {1.0f, .7f, 1.0f}, Q, B, true); S.ell(0, ax(.78f), {.68f, 1.3f, .68f}, Q, B, true);
  const float ct[] = {1.05f, .94f, .85f, .74f, .655f, .55f, .47f, .38f, .32f}, cq[] = {.02f, -.05f, .035f, -.06f, .04f, -.045f, .03f, -.03f, .01f}; // the crack, open at the lip
  auto rift = [&](int i, float in) { float g = -.10f + cq[i] * 1.15f + .012f * i; return ax(ct[i]) + (F * std::cos(g) + Q * std::sin(g)) * (rad(std::min(1.f, ct[i])) - in); };
  for (int i = 0; i < 8; i++) { V a = rift(i, 0), b = rift(i + 1, 0); float w = .046f * (1 - i / 9.5f); S.box(0, (a + b) * .5f, {len(b - a) * .5f + w * .7f, w, .3f}, .004f, b - a, cross(F, b - a), true); }
  S.group(.02f); S.cone(iron, ax(.3f), ax(.3f) - V{.03f, 1.5f, 0}, .035f, .05f); S.ell(iron, ax(.3f) - V{.03f, 1.55f, 0}, {.13f, .17f, .13f}); // the clapper still hangs straight
  S.group(.01f); for (int i = 0; i < 3; i++) { float a = i * 2 * PI / 3; S.ring(bronze, crown + B * .42f + (Q * std::cos(a) + F * std::sin(a)) * .12f, Q * -std::sin(a) + F * std::cos(a), .13f, .04f); }
  S.group(.02f); beam(oak, {-3.6f, 6.95f, 4.6f}, {3.6f, 7.2f, 4.6f}, .2f, .19f); for (int s : {-1, 1}) { beam(oak, {s * 3.06f, 3.4f, 4.6f}, {s * 3.0f, 7.1f, 4.6f}, .17f, .17f, {0, 0, 1}); beam(oak, {s * 3.0f, 5.5f, 4.6f}, {s * 1.75f, 7.05f, 4.6f}, .12f, .12f, {0, 0, 1}); beam(oak, {s * 2.9f, 3.6f, 4.75f}, {s * 3.3f, 7.4f, 6.4f}, .13f, .13f, {1, 0, 0}); }
  beam(oak, {-3.6f, 7.3f, 6.3f}, {3.6f, 7.4f, 6.3f}, .17f, .17f); for (float x : {.1f, 1.85f}) beam(oak, {x, 7.32f, 4.2f}, {x, 7.5f, 6.7f}, .14f, .12f);
  chain(S, iron, {.55f, 7.05f, 4.6f}, crown + B * .5f, 0, .085f); chain(S, iron, {1.55f, 7.1f, 4.7f}, crown + B * .5f + V{.06f, 0, 0}, .02f, .085f); chain(S, iron, {-1.1f, 7.0f, 4.6f}, {-1.36f, 4.9f, 4.5f}, 0, .075f);

  // pews, thrown about by the first flood and left so
  auto pew = [&](V p, float w, float yaw, float roll, float pitch, bool broken = false) {
    V x = norm(V{std::cos(yaw), roll, std::sin(yaw)}), y = norm(V{-roll, 1, pitch}), z; y = norm(y - x * dot(x, y)); z = cross(x, y); if (z.z < 0) z = -z; auto q = [&](float a, float b, float c) { return p + x * a + y * b + z * c; };
    S.group(.006f); for (int s : {-1, 1}) { S.box(oak, q(s * w, .5f, .2f), {.045f, .52f, .24f}, .03f, x, y); S.ell(oak, q(s * w, 1.08f, .02f), {.07f, .14f, .09f}, x, y); }
    for (int i = 0; i < 4; i++) if (!broken || i != 2) S.box(oak, q(broken && i == 3 ? -w * .3f : 0, .42f + i * .155f, .02f - i * .02f), {broken && i == 3 ? w * .65f : w - .03f, .068f, .022f}, .01f, x, y); S.box(oak, q(0, .44f, .24f), {w - .03f, .025f, .2f}, .012f, x, y);
  };
  for (int i = 0; i < 7; i++) for (int s : {-1, 1}) { float z = -.4f + i * 1.65f; if (s < 0 && i == 2) continue; pew({s * S.rng.r(1.85f, 2.05f), -S.rng.r(.02f, .22f), z + S.rng.r(-.2f, .2f)}, .92f, S.rng.r(-.22f, .22f), S.rng.r(-.2f, .2f), S.rng.r(-.24f, .16f), i % 3 == 1); }
  pew({-1.5f, .28f, 2.9f}, .92f, .5f, -.55f, .1f);
  rubble(S, rubbleM, 46, .35f, 1, -1.6f, 13, .05f, .2f);
  S.group(.01f); for (int i = 0; i < 11; i++) for (int s : {-1, 1}) if (i < 2 || S.rng.u() < .85f) S.box(ledger, {s * .45f + S.rng.r(-.03f, .03f), S.rng.r(-.05f, .012f) - (i == 0 ? .05f : i == 1 ? .02f : 0), -1.7f + i * 1.3f + (s > 0 ? .5f : 0)}, {.41f, .07f, .6f}, .015f, {1, S.rng.r(-.05f, .05f), S.rng.r(-.04f, .04f)}, {0, 1, S.rng.r(-.04f, .04f)}); // the dead of the parish, under their stones along the aisle

  // weed, all of it streaming with the current: tall ribbons from the bed, and beards on whatever still stands
  auto ribbon = [&](V o, float l, float lean, float r, float z) { float w = S.rng.r(-.07f, .07f); S.tube(weed, {o, o + V{(w - .04f * lean) * l, .3f * l, z * .2f * l}, o + V{(-.16f * lean - w) * l, .6f * l, z * .6f * l}, o + V{(-.42f * lean + w) * l, .84f * l, z * .8f * l}, o + V{-.8f * lean * l, .98f * l, z * l}}, {r * .5f, r, r * 1.05f, r * .8f, .003f}, 7, .2f, {S.rng.r(-.6f, .6f), 0, 1}); };
  S.rng = Rng(5); S.group(); for (int i = 0; i < 12; i++) { float z = .6f + 8.6f * i / 11, x = (z < 4 ? edge(z, S.rng.r(.74f, .92f)) : S.rng.r(2.3f, 3.5f)) * (i % 2 ? 1 : -1), l = S.rng.r(1.6f, 3.3f); for (int j = 0; j < 6; j++) ribbon({x + S.rng.r(-.16f, .16f), -.05f, z + S.rng.r(-.14f, .14f)}, l * (.35f + .13f * j), S.rng.r(.5f, 1.1f), S.rng.r(.022f, .04f), S.rng.r(-.15f, .15f)); }
  auto beard = [&](V o, int n, float l, float r) { for (int i = 0; i < n; i++) { float k = l * S.rng.r(.5f, 1.1f), w = S.rng.r(-.12f, .12f), up = S.rng.r(-.25f, .3f); V p = o + S.rng.ball() * V{.12f, .04f, .1f}; S.tube(weed, {p, p + V{-.24f * k, (w - .12f) * k, -.04f * k}, p + V{-.6f * k, (up * .5f - w) * k, -.08f * k}, p + V{-k, up * k, -.06f * k}}, {r, r * 1.1f, r * .8f, .003f}, 4, .25f, {0, S.rng.r(-.4f, .4f), 1}); } };
  for (float a : {-.4f, .3f, 1.0f, 1.7f, 2.4f}) beard(ax(.985f) + (Q * std::cos(a) + F * std::sin(a)) * rad(1), 3, S.rng.r(.5f, .9f), .018f); beard({-1.36f, 5.0f, 4.5f}, 4, .7f, .017f); beard({-3.05f, 3.5f, 4.3f}, 4, .8f, .02f); beard({2.7f, 3.5f, 4.3f}, 5, .9f, .02f); beard({2.5f, 6.8f, 4.4f}, 4, .8f, .02f); beard({-.6f, 6.85f, 4.4f}, 4, .7f, .02f); beard({-2.2f, 6.7f, 4.4f}, 4, .9f, .02f);

  // a shoal turning under the bell, heads to the current
  const std::vector<V> way{{-2.8f, 5.1f, 6.6f}, {-1.3f, 4.0f, 5.6f}, {.1f, 3.05f, 4.4f}, {1.2f, 2.62f, 3.2f}, {2.5f, 2.8f, 2.4f}}; S.group(.006f);
  for (int i = 0; i < 40; i++) { float t = std::pow((i + S.rng.u()) / 40, .85f); V c = Sculpt::curve(way, t) + S.rng.ball() * V{.34f, .3f, .4f}, d = norm(Sculpt::curve(way, std::min(1.f, t + .04f)) - Sculpt::curve(way, std::max(0.f, t - .04f)) + S.rng.ball() * .22f); float l = S.rng.r(.10f, .16f) * (1 + .45f * t); S.ell(silver, c, {l, l * .27f, l * .14f}, d); S.tri(silver, c - d * (l * .85f), c - d * (l * 1.5f) + V{0, l * .34f, 0}, c - d * (l * 1.5f) - V{0, l * .34f, 0}, .005f); }

  // light from a long way up
  V bone{1.0f, 1.0f, .9f}, ray{.66f, .74f, .66f}; auto fall = [&](float x, float z, float r0, float r1, float k) { S.shaft(V{x, 0, z} + sun * 14.5f, V{x, 0, z}, r0, r1, ray, k); };
  fall(-1.0f, 7.4f, .8f, 1.6f, .7f); fall(-1.6f, 7.8f, .18f, .4f, 1.1f); fall(-.6f, 7.2f, .14f, .34f, 1.2f); fall(-.1f, 8.6f, .12f, .3f, 1.0f); fall(-2.9f, 7.0f, .24f, .7f, .6f); fall(1.0f, 9.4f, .24f, .6f, .6f); fall(2.3f, 8, .16f, .4f, .5f);
  S.halo({3.2f, 12.4f, 12}, 4.4f, rgb(0xd8e6da), .04f);
  for (int i = 0; i < 64; i++) { float z = S.rng.r(-3, 9); S.halo({edge(z, S.rng.r(-.95f, .95f)), S.rng.r(.3f, 6.5f), z}, S.rng.r(.012f, .026f), rgb(0xe8f2e0), 2.0f); }
  lampAt(L, {1.6f, 9.8f, 8.6f}, bone * 20, 4.6f, .9f); lampAt(L, {-.9f, 1.6f, 7.2f}, bone * 4, 1.8f, .7f); lampAt(L, {3.0f, 4.6f, 1.6f}, V{.88f, 1.0f, .94f} * 3.0f, 2.0f, .4f); moon(L, sun, bone * 1.5f, .08f); moon(L, {.6f, .22f, -1}, V{.13f, .18f, .18f}, .3f);
  L.haze = V{.027f, .054f, .059f}; L.hazeFrom = 5; L.hazeDeep = 9; L.hazeFall = .9f; L.mist = V{.004f, .0075f, .0078f}; L.mistTop = 1.2f; L.skyTop = {.03f, .044f, .045f}; L.skyLow = {.005f, .010f, .011f};
}
