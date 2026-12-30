#pragma once
#include "../pieces.h"

// A playhouse that burned down long ago, seen from the seats. The stage runs away from you along x, so that the grain of its boards lies the right way:
// x is depth, y is up, z is across (right on the screen is +z).
static void stage(Sculpt& S, Look& L, Cam& C) {
  const float E = 2.7f; C.eye = {-7.4f, E, 0}; C.at = {0, E, 0}; C.cy = -.30f;
  const V GOLD = rgb(0xffb040), EMB = rgb(0xff5a14), WARM{9, 3.5f, .85f}; const V O{0, 1, 0};
  auto top = [&](float x) { return 1.1f + .1f * std::max(0.f, x + 1.2f); };  // the stage is raked: it climbs away from you
  auto lip = [&](float z) { return -1.2f + .19f * z * z; };                  // and its front edge bows out towards the seats
  int cloth[6]; { const int tone[6][2] = {{0x8a2c1d, 0x4c1310}, {0x6e2016, 0x3a0f0c}, {0x541811, 0x2a0c09}, {0x3c130e, 0x1d0a07}, {0x20100d, 0x100807}, {0x120b0a, 0x080505}}; for (int i = 0; i < 6; i++) cloth[i] = S.mat(skin(tone[i][0], tone[i][1], CLOTH, .014f, 3.4f, .82f, .8f - .1f * i)); }
  int braid = S.mat(skin(0xc0924a, 0x64431a, BONE, .006f, 1.6f, .45f, .4f));
  int plank[3] = {mats(S, 0x5e4432, 0x241812, BONE, .005f, 1, .48f), mats(S, 0x463429, 0x18110d, BONE, .006f, 1.2f, .5f), mats(S, 0x2c211b, 0x0f0b09, BONE, .010f, 1.5f, .55f)};
  int coal = S.mat(lit(skin(0x2a221e, 0x0b0908, ROCK, .022f, 2.6f, .7f), EMBER * 3.0f, .8f, 6.5f)), smoulder = S.mat(lit(skin(0x241b17, 0x0c0908, BONE, .010f, 1.5f, .6f), EMBER * 2.2f, .7f, 5)), burnt = S.mat(lit(skin(0x5c432c, 0x1e130c, ROCK, .006f, 5, .7f), EMBER * 2.2f, .7f, 11)), glint = S.mat(lit(skin(0x20100d, 0x0a0605, CLOTH, .008f, 3.4f, .9f), EMBER * 3.6f, 1, 12)), gilt = S.mat(steel(0x9a7436, 0x2c1c0e, .42f, .008f)), ash = mats(S, 0x2c2420, 0x0c0908, ROCK, .02f, 2.8f, .75f), chars = mats(S, 0x1d1613, 0x080605, ROCK, .006f, 11, .66f), heap = mats(S, 0x1c1613, 0x070504, ROCK, .034f, 4.2f, .8f), runner = mats(S, 0x541312, 0x1e0707, CLOTH, .005f, 4, .85f), wood = mats(S, 0x3a2a20, 0x120d0a, BARK, .01f, 1.4f, .7f), black = mats(S, 0x1c1412, 0x0a0706, SMOOTH, .004f, 3, .5f);
  int fire = S.mat(eyeMat(GOLD, 7)), tin = S.mat(steel(0x6a5238, 0x1c130c, .42f)), iron = S.mat(steel(0x4a423a, 0x1a1613, .42f)), paint = mats(S, 0xf0d690, 0x8a6832, BARK, .004f, 1.2f, .5f), rope = mats(S, 0x7a6244, 0x33261a, BONE, .004f, 2, .8f), pit = mats(S, 0x33261e, 0x130d0a, BONE, .006f, 1, .55f), leaf = mats(S, 0x5e513d, 0x2e2517, CLOTH, .006f, 3, .8f), trim = mats(S, 0x5a3c1c, 0x2a1a0c, CLOTH, .004f, 3, .7f), sack = S.mat(skin(0x7a684e, 0x34291d, CLOTH, .014f, 4.5f, .9f, .3f));

  // the floor of the house, the front of the stage, the boards
  S.group(); for (int i = 0; i < 13; i++) S.box(pit, {-2.0f, -.06f + S.rng.r(-.008f, .006f), -2.4f + i * .4f}, {2.4f, .06f, .194f}, .01f, {1, 0, 0}, {0, 1, S.rng.r(-.02f, .02f)});
  S.group(.01f, .02f); S.box(runner, {-2.7f, .004f, 0}, {1.75f, .012f, .46f}, .008f); for (int e : {-1, 1}) S.box(trim, {-2.7f, .008f, e * .40f}, {1.75f, .012f, .022f}, .006f); for (int i = 0; i < 9; i++) { float b = S.rng.r(.05f, .14f), a = S.rng.r(.5f, 1.1f); S.box(0, {-4.1f + i * .36f + S.rng.r(-.1f, .1f), 0, (i % 2 ? 1 : -1) * S.rng.r(.46f, .50f)}, {b, .1f, b * S.rng.r(.4f, .9f)}, .003f, {std::cos(a), 0, std::sin(a)}, O, true); } // a runner down the aisle
  S.group(); for (int i = 0; i < 9; i++) { float a = S.rng.r(0, 6), x = S.rng.r(-3.6f, -1.8f), z = S.rng.r(-1.0f, 1.0f); S.box(leaf, {x, (std::fabs(z) < .52f ? .023f : .007f) + .0008f * i, z}, {.085f, .003f, .06f}, .002f, {std::cos(a), S.rng.r(-.03f, .03f), std::sin(a)}); } // programmes
  S.group(.004f); for (int i = 0; i < 28; i++) { float z = -2.7f + i * .2f, x = lip(z) + .05f; S.box(wood, {x, .5f, z}, {.05f, .5f, .094f}, .012f); S.box(gilt, {x - .04f, .97f, z}, {.05f, .022f, .104f}, .015f); S.box(wood, {x - .03f, .1f, z}, {.05f, .1f, .104f}, .015f); }
  S.group(); for (int i = 0; i < 29; i++) {
    float z = -2.8f + i * .2f, x0 = lip(z) - .08f + (S.rng.u() < .25f ? S.rng.r(.05f, .16f) : S.rng.r(-.015f, .015f)), end = 6.0f + S.rng.r(-1.1f, .6f);
    while (x0 < end) { float x1 = std::min(end, x0 + S.rng.r(1.6f, 3.2f)), m = (x0 + x1) * .5f; int k = S.rng.u() < .45f ? 0 : S.rng.u() < .6f ? 1 : 2; S.box(std::fabs(z) > .9f && m > 1 && S.rng.u() < .16f ? smoulder : plank[k], {m, top(m) - .04f + S.rng.r(-.010f, .006f), z}, {(x1 - x0) * .5f - .006f, .04f, .095f}, .012f, {1, .1f, 0}, {0, 1, S.rng.r(-.03f, .03f)}); x0 = x1; }
  }

  // footlights: flames behind tin shells, and two that went out
  for (int i = 0; i < 13; i++) {
    float z = -2.04f + i * .34f, x = lip(z) + .05f, y = 1.1f, h = S.rng.r(.10f, .19f); S.group(.012f); for (int j = -3; j <= 3; j++) { float a = j * .36f; S.cone(tin, {x, y + .01f, z + j * .006f}, {x - .025f, y + .13f * std::cos(a), z + .12f * std::sin(a)}, .010f, .021f); } S.cone(tin, {x, y, z - .06f}, {x, y, z + .06f}, .018f, .018f);
    if (i == 3 || i == 10) { S.shaft({x + .07f, y + .1f, z}, {x + .12f, y + 1.5f, z + .13f}, .014f, .085f, V{.8f, .5f, .34f}, .55f); continue; } V f{x + .07f, y + .13f, z}; S.group(); S.cone(fire, f, f + V{0, h, S.rng.r(-.01f, .035f)}, .026f + .04f * h, .005f); S.halo(f + V{0, .06f, 0}, .13f, EMB, .8f);
    lampAt(L, f + V{.08f, .12f, 0}, WARM * .22f, .42f, .05f);
  }
  for (float z : {-.75f, 0.f, .75f}) lampAt(L, {lip(z) + .3f, 1.36f, z}, WARM * 1.0f, 1.1f, .05f);

  // the curtains: fold after fold, each a soft tube from the rail to where it ends, every second one set back; the last `burn` metres of it are rags
  struct Rag { V a, d; float l; int m; float out; }; std::vector<Rag> rags; // flat ribbons, red for most of their length
  auto fold = [&](const std::vector<V>& p, const std::vector<float>& r, int n, float burn, int m) {
    const float cut = 1 - burn / (p[0].y - p.back().y); auto P = [&](float t) { return Sculpt::curve(p, t); }; auto R = [&](float t) { return Sculpt::curve(r, t); };
    const float shift = S.rng.r(.15f, .85f); auto at = [&](int i) { return cut * clamp((i - shift) / (n - shift)); }; // so that the joints do not line up
    for (int i = 0; i < n; i++) S.cone(cloth[m], P(at(i)), P(at(i + 1)), R(at(i)) * (burn > 0 && i == n - 1 ? .85f : 1), R(at(i + 1)) * (burn <= 0 || i < n - 2 ? 1 : i == n - 2 ? .85f : .2f));
    if (burn <= 0) return;
    const V e = P(cut), d = norm(P(1) - e); for (int k = 0; k < 4; k++) rags.push_back({e + V{S.rng.r(-.03f, .01f), .36f, (k - 1.5f) * .034f}, d, burn * S.rng.r(.4f, 1.3f), m + (k & 1), (k - 1.5f) * .026f});
  };
  auto hang = [&]() {
    S.group(.004f); for (auto& q : rags) {
      float w = S.rng.r(.044f, .066f), l = q.l; V n1{1, 0, S.rng.r(-.9f, .9f)}, side{S.rng.r(-.05f, .05f), 0, S.rng.r(-.07f, .07f)}, b = q.a + q.d * (l * .4f + .33f) + V{-.02f, 0, q.out} + side * .4f, c = b + q.d * (l * .3f) + side * .8f, g = c + q.d * (l * .2f + .04f), h = g + q.d * (l * .22f + .05f) - side * .5f; const bool hot = S.rng.u() < .4f;
      S.cone(cloth[q.m], q.a, b, w * .8f, w, 0, 1, .16f, n1); S.cone(cloth[2], b, c, w, w * .74f, 0, 1, .16f, n1); S.cone(hot ? glint : cloth[3], c, g, w * .74f, w * .42f, 0, 1, .18f, n1); S.cone(hot ? glint : cloth[5], g, h, w * .42f, .003f, 0, 1, .25f, n1);
    }
    rags.clear();
  };
  const float X = .7f, Y = 6.3f;
  std::vector<V> hemline; S.rng = Rng(11); S.group(0, .008f); for (int i = 0; i < 17; i++) { // the left one is still tied back
    const float u = (i + .5f) / 17, yk = 2.5f, x = X + (i % 2 ? .13f : 0) + S.rng.r(-.03f, .03f), hem = top(x) + (u > .5f ? S.rng.r(.1f, .4f) : 0.f); std::vector<V> p; std::vector<float> r;
    for (int j = 0; j <= 9; j++) {
      float t = j / 9.f, y, z, w; if (t < .67f) { float k = t / .667f; y = mix(Y, yk, k); z = mix(mix(2.95f, .95f, u), mix(2.40f, 1.86f, u), std::pow(k, 1.6f + .9f * u)); w = mix(.105f, .05f, k * k) + .05f * std::exp(-(k - .84f) * (k - .84f) * 60); } else { float k = (t - .667f) / .333f; y = mix(yk, hem, k); z = mix(mix(2.40f, 1.86f, u), mix(2.9f, 1.22f, u), std::pow(k, .6f)); w = mix(.05f, .11f, std::sqrt(k)); }
      p.push_back({x + .03f * std::sin(t * 6 + i * 1.7f), y, -z + .025f * std::sin(t * 9 + i * 2.3f)}); r.push_back(w * (i % 3 == 1 ? .8f : 1.05f));
    }
    if (u < .5f) hemline.push_back({x - r.back() - (i % 2 ? .10f : .035f), p.back().y + .13f, p.back().z});
    fold(p, r, 9, u > .5f ? S.rng.r(.25f, .65f) : 0, i % 2);
  }
  { const float rip[][5] = {{4.05f, -1.03f, .17f, .10f, .5f}, {3.88f, -1.15f, .15f, .06f, .25f}, {4.20f, -.98f, .09f, .07f, 1.0f}, {5.12f, -.90f, .12f, .05f, .3f}, {5.04f, -.93f, .06f, .05f, 1.1f}}; for (auto& q : rip) S.box(0, {X, q[0], q[1]}, {.6f, q[2], q[3]}, .002f, {1, 0, 0}, {0, std::cos(q[4]), std::sin(q[4])}, true); } // torn along its free edge
  for (float z : {-1.10f, -1.16f, -1.21f}) rags.push_back({{X - .02f, 4.42f, z}, {0, -1, -.1f}, S.rng.r(.12f, .3f), 1, 0});
  hang();
  S.group(.01f); S.tube(braid, hemline, std::vector<float>(hemline.size(), .020f), 18); for (int i = 0; i < 40; i++) { V a = Sculpt::curve(hemline, (i + .5f) / 40); if (S.rng.u() < .85f) S.cone(braid, a, a + V{S.rng.r(-.015f, .01f), -S.rng.r(.07f, .115f), S.rng.r(-.01f, .01f)}, .013f, .007f); } // gold fringe, where the hem is whole
  S.group(.006f); { auto cord = [&](float a) { return V{X + .06f - .21f * std::sin(a), 2.5f - .09f * std::sin(a), -2.12f + .36f * std::cos(a)}; }; auto strand = [&](float a, int k) { V A, B; basis(norm(cord(a + .01f) - cord(a)), A, B); return cord(a) + (A * std::cos(a * 13 + k * PI) + B * std::sin(a * 13 + k * PI)) * .024f; }; for (int k = 0; k < 2; k++) for (int i = 0; i < 24; i++) { float a = -.2f + i * .1425f; S.cone(braid, strand(a, k), strand(a + .1425f, k), .027f, .027f); } S.group(.02f); V k{X - .1f, 2.4f, -1.84f}; S.ell(braid, k, {.05f, .06f, .05f}); S.cone(braid, k, k - V{0, .16f, 0}, .035f, .045f); for (int i = 0; i < 7; i++) S.cone(braid, k + polar(i * .9f, .02f, -.14f), k + polar(i * .9f, .05f, -.42f), .02f, .012f); }
  const float ends[] = {0, 0, 0, 0, 0, .25f, 1.5f, 2.5f, 3.1f, 2.7f, 1.8f, 1.15f, .8f, 1.0f, 1.7f, 2.5f}; // the right one hangs loose, and is torn far up
  S.rng = Rng(12); S.group(); for (int i = 0; i < 16; i++) {
    const float u = (i + .5f) / 16, x = X + (i % 2 ? .13f : 0) + S.rng.r(-.03f, .03f), hem = top(x) + ends[i]; std::vector<V> p; std::vector<float> r;
    for (int j = 0; j <= 7; j++) { float t = j / 7.f; p.push_back({x + .04f * std::sin(t * 5 + i * 1.7f), mix(Y, hem, t), mix(2.95f, 1.06f, u) + (i > 9 ? .16f * t * t : 0) + .03f * std::sin(t * 7 + i * 2.1f)}); r.push_back((.095f + .015f * std::sin(i * 2.3f + t * 5)) * (i % 3 == 1 ? .8f : 1.05f)); }
    fold(p, r, 6, ends[i] > 0 ? S.rng.r(.25f, .6f) : 0, i % 2);
  }
  hang();

  // the moon on its rope, cut out of boards and painted; one horn of it is burnt
  const V m{1.6f, 4.4f, -.5f}; auto crescent = [&](int mt, float R, float th) { S.group(0, .004f); S.ell(mt, m, {.5f, R, R}); for (int e : {-1, 1}) S.box(0, m + V{e * (.5f + th), 0, 0}, {.5f, 1, 1}, .001f, {1, 0, 0}, O, true); S.cut(m + V{0, .1f, .26f}, {2, .45f - (R - .55f), .45f - (R - .55f)}); };
  crescent(paint, .55f, .04f); for (int i = 0; i < 4; i++) S.box(0, m + V{-.04f, 0, -.42f + .2f * i}, {.02f, 1, .005f}, .001f, {1, 0, 0}, {0, 1, .06f}, true);
  crescent(burnt, .553f, .044f); S.box(0, m + V{0, .3f, -.70f}, {2, 1.6f, .98f}, .001f, {1, 0, 0}, {0, 1, .35f}, true);
  S.group(); S.cone(rope, m + V{0, .5f, -.1f}, {1.6f, 7.4f, -.45f}, .016f, .016f); S.ring(iron, m + V{0, .5f, -.1f}, {0, 0, 1}, .035f, .01f);
  { const V c{1.5f, 5.15f, .16f}; const V a = norm(V{.25f, .12f, 1}), b = norm(V{0, 1, -.12f}); S.group(); for (int i = 0; i < 10; i++) { auto at = [&](int k) { float q = k * PI / 5 + .2f, R = k % 2 ? .085f : .21f; return c + a * (std::sin(q) * R) + b * (std::cos(q) * R); }; S.tri(paint, c - V{.03f, 0, 0}, at(i), at(i + 1), .012f); } S.cone(rope, c + b * .19f, {1.5f, 7.5f, .19f}, .009f, .009f); } // and a star

  // what is left of the roof and of the scenery
  S.rng = Rng(13);
  S.group(.02f); S.cone(coal, {4.7f, 8.0f, -.12f}, {4.7f, 1.7f, 3.0f}, .19f, .16f); S.cone(coal, {3, 6.35f, -4}, {3, 6.6f, .0f}, .13f, .10f); S.cone(ash, {3.4f, 6.9f, 4}, {3.2f, 6.5f, 1.75f}, .13f, .09f); S.cone(ash, {5, 7.6f, -4}, {5, 7.2f, 4}, .14f, .14f);
  S.group(.01f); const float post[][3] = {{-3.1f, 5.6f, .05f}, {-2.35f, 3.9f, -.04f}, {-1.55f, 2.9f, .06f}, {1.5f, 2.6f, -.07f}, {2.3f, 4.4f, .03f}, {3.1f, 5.2f, -.03f}}; for (auto& q : post) { S.cone(ash, {5.7f, 1.5f, q[0]}, {5.7f, q[1], q[0] + q[2] * q[1]}, .075f, .05f); } S.cone(ash, {5.72f, 1.8f, -3.2f}, {5.72f, 3.6f, -1.6f}, .055f, .04f); S.cone(ash, {5.72f, 3.4f, 3.2f}, {5.72f, 2.3f, 1.4f}, .055f, .04f);
  S.group(.01f); for (int i = 0; i < 16; i++) { float z = -3.2f + i * .43f, a = S.rng.r(-.35f, .35f), l = S.rng.r(.25f, .8f); S.box(ash, {S.rng.r(5.0f, 5.7f), 1.78f + S.rng.r(-.05f, .12f), z}, {l, S.rng.r(.03f, .07f), S.rng.r(.05f, .10f)}, .02f, {std::sin(a), S.rng.r(-.35f, .35f), std::cos(a)}, {S.rng.r(-.4f, .4f), 1, 0}); }
  { const V f{4.6f, 1.7f, -1.35f}, a = norm(V{-.25f, .10f, 1}), b = norm(V{.12f, 1, -.10f}); auto q = [&](float u, float v) { return f + a * u + b * v; }; auto bar = [&](float u0, float v0, float u1, float v1, float w) { V p0 = q(u0, v0), p1 = q(u1, v1); S.box(ash, (p0 + p1) * .5f, {len(p1 - p0) * .5f + .03f, w, .025f}, .01f, p1 - p0, a); }; S.group(.006f); bar(-.6f, 0, -.6f, 2.9f, .05f); bar(.6f, 0, .6f, 2.1f, .05f); bar(-.6f, .06f, .6f, .06f, .05f); bar(-.6f, 1.5f, .6f, 1.5f, .045f); bar(-.6f, 2.8f, .15f, 2.8f, .05f); bar(-.6f, .1f, .6f, 1.45f, .035f);
    S.group(.01f); for (int i = 0; i < 7; i++) { float u = -.55f + i * .1f, v = 2.75f - S.rng.r(.3f, 1.1f); S.cone(cloth[3], q(u, 2.78f), q(u + .02f, v), .06f, .015f, 0, 1, .2f, {1, 0, S.rng.r(-.4f, .4f)}); } } // a frame that held painted cloth
  S.group(); S.cone(rope, {2.9f, 7.4f, 1.15f}, {2.9f, 3.5f, 1.2f}, .014f, .014f); S.cone(rope, {3.6f, 7.4f, -1.15f}, {3.6f, 4.9f, -1.12f}, .013f, .011f); S.cone(rope, {.9f, 7.4f, .80f}, {.9f, 4.55f, .82f}, .014f, .014f);
  S.group(.05f, .01f); { V b{.9f, 4.22f, .82f}; S.ell(sack, b + V{0, -.05f, 0}, {.12f, .12f, .135f}); S.ell(sack, b + V{0, .06f, .01f}, {.10f, .13f, .105f}); S.group(.012f); S.cone(sack, b + V{0, .15f, .01f}, b + V{0, .24f, 0}, .055f, .026f); for (int e : {-1, 1}) S.horn(sack, b + V{0, .24f, 0}, {0, 1, e * .5f}, {0, .4f, e * 1.f}, .10f, .026f, 3, .5f, {1, 0, 0}); S.ring(rope, b + V{0, .235f, 0}, O, .028f, .011f); S.group(); S.box(cloth[3], b + V{-.118f, -.05f, .03f}, {.045f, .05f, .008f}, .004f, {.2f, .1f, 1}, {0, 1, .15f}); } // a sandbag

  // the house: seats thrown about, among fallen timber. A padded back with a round top on cast iron ends; o is the foot of it, f where it faces, u its up
  auto seat = [&](V o, V f, V u, bool folded) {
    f = norm(f); u = norm(u - f * dot(u, f)); V r = cross(f, u); auto q = [&](float a, float b, float c) { return o + f * a + u * b + r * c; }; const V lean = norm(f + u * .16f), rise = norm(u - f * .16f);
    S.group(.025f); S.box(black, q(-.13f, .60f, 0), {.03f, .19f, .225f}, .025f, lean, rise); S.ell(black, q(-.165f, .78f, 0), {.03f, .2f, .225f}, lean, rise);
    S.group(.006f); { std::vector<V> p{q(-.1f, .42f, -.235f)}; for (int i = 0; i <= 8; i++) { float a = i * PI / 8; p.push_back(q(-.17f - .02f * std::sin(a), .76f + .22f * std::sin(a), -.24f * std::cos(a))); } p.push_back(q(-.1f, .42f, .235f)); S.tube(iron, p, std::vector<float>(p.size(), .017f), 14); }
    S.group(.015f); if (folded) S.box(black, q(.02f, .6f, 0), {.04f, .19f, .2f}, .035f, f + u * .2f, u); else S.box(black, q(.13f, .45f, 0), {.2f, .045f, .2f}, .035f, f, u);
    for (int e : {-1, 1}) { float c = e * .27f; S.group(.03f, .02f); S.box(iron, q(.03f, .36f, c), {.055f, .3f, .018f}, .015f, f, u); S.cone(iron, q(.2f, .02f, c), q(.03f, .14f, c), .022f, .03f); S.cone(iron, q(-.16f, .02f, c), q(.03f, .14f, c), .022f, .03f); S.cone(iron, q(-.12f, .65f, c), q(.18f, .65f, c), .024f, .028f); S.ell(iron, q(.2f, .63f, c), {.035f, .04f, .024f}, f, u); }
  };
  seat({-2.30f, .31f, -1.47f}, {1, 0, .1f}, {0, 1, .34f}, true); seat({-2.37f, .15f, -.97f}, {1, 0, .1f}, {0, 1, .34f}, true); // two that are still bolted together, tipped over by the heap under them
  seat({-2.92f, .20f, -1.10f}, {.1f, 1, .1f}, {-1, .1f, .2f}, false); seat({-2.0f, .36f, 1.50f}, {1, .1f, -.3f}, {-.1f, 1, -.62f}, false); seat({-2.95f, .30f, 1.66f}, {1, .12f, .1f}, {.1f, .04f, -1}, false); // one on its back, one askew, one on its side
  S.rng = Rng(14); const float mound[][6] = {{-1.95f, 0, -1.65f, .75f, .40f, .62f}, {-2.25f, -.02f, -1.25f, .34f, .22f, .26f}, {-1.45f, 0, -1.15f, .32f, .17f, .36f}, {-1.80f, 0, 1.78f, .70f, .50f, .60f}, {-2.05f, -.02f, 1.28f, .34f, .26f, .28f}, {-1.45f, 0, 1.02f, .30f, .15f, .34f}};
  S.group(.10f); for (auto& q : mound) S.ell(heap, {q[0], q[1], q[2]}, {q[3], q[4], q[5]}); S.group(.01f); for (int i = 0; i < 26; i++) { int e = i % 2 ? 1 : -1; float r = S.rng.r(.02f, .055f); S.ell(heap, {S.rng.r(-2.9f, -1.3f), r * .5f, e * S.rng.r(.62f, 1.3f)}, {r * 1.3f, r, r}, S.rng.ball() + V{1.2f, 0, 0}); }
  auto beam = [&](V a, V b, float w) { V d = norm(b - a); S.group(.01f); S.box(chars, (a + b) * .5f, {len(b - a) * .5f, w * .72f, w}, .014f, d, O); for (int e : {-1, 1}) for (int k = 0; k < 5; k++) { V q = (e < 0 ? a : b) - d * (e * .05f) + V{S.rng.r(-.5f, .5f), S.rng.r(-.35f, .35f), S.rng.r(-.5f, .5f)} * w; S.cone(chars, q, q + d * (e * S.rng.r(.09f, .2f)), w * .45f, w * .12f); } };
  beam({-1.55f, .06f, -.72f}, {-1.95f, .52f, -1.95f}, .062f); beam({-2.72f, .05f, -.60f}, {-2.58f, .34f, -1.80f}, .055f); beam({-1.35f, .20f, -1.05f}, {-1.75f, .46f, -2.2f}, .05f);
  beam({-1.50f, .06f, .66f}, {-1.78f, .62f, 1.95f}, .065f); beam({-2.55f, .05f, .70f}, {-2.42f, .40f, 1.95f}, .055f); beam({-3.72f, .05f, .46f}, {-3.26f, .31f, 1.50f}, .055f);
  for (float z : {-1.25f, 1.25f}) lampAt(L, {lip(z) - .3f, 1.2f, z * .9f}, WARM * .10f, .5f, .15f);

  // the spot: a lamp very high up, seen through a round hole above the picture
  const V spot{1.9f, top(1.9f), 0}, slant{4.0f, 17, 3.1f}; auto up = [&](float y) { return spot + slant * ((y - spot.y) / slant.y); };
  S.group(0, .002f); S.box(black, {1.6f, 7.9f, 0}, {4.8f, .08f, 4}, .01f); S.cut(up(7.9f), {.62f, .6f, .62f});
  for (int i = 0; i < 3; i++) lampAt(L, spot + slant + polar(i * 2.1f, .28f, 0), V{1.f, .72f, .38f} * 31, 10, .1f);
  S.shaft(up(7.8f), spot, .45f, .95f, V{1, .66f, .32f}, .34f); S.shaft(up(7.8f), spot, .2f, .5f, V{1, .72f, .38f}, .46f); lampAt(L, spot + V{0, 1.5f, 0}, V{1, .62f, .3f} * 1.8f, 1.2f, .12f);

  { int mote[2] = {S.mat(eyeMat(V{1, .70f, .38f}, .22f)), S.mat(eyeMat(V{1, .70f, .38f}, .5f))}, spark = S.mat(eyeMat(EMB, 3)); S.rng = Rng(15); S.group(); for (int i = 0; i < 30; i++) { float y = S.rng.r(1.8f, 7), r = S.rng.r(.0025f, .0055f); S.ell(mote[i % 3 == 0], up(y) + S.rng.ball() * V{.6f, .1f, .6f}, {r, r, r}); }
    for (int i = 0; i < 10; i++) { float t = S.rng.u(), r = S.rng.r(.004f, .007f); V p = i % 3 ? mix(V{4.4f, 7.6f, .1f}, V{4.4f, 2.4f, 2.5f}, t) + V{-.4f, .5f, -.2f} + S.rng.ball() * .7f : V{S.rng.r(.2f, 1.6f), S.rng.r(1.8f, 3.6f), S.rng.r(-1.4f, 1.6f)}; S.ell(spark, p, {r, r * 1.5f, r}); } }
  moon(L, {-1, .5f, .3f}, V{.03f, .026f, .035f}); L.skyTop = {.008f, .006f, .007f}; L.skyLow = {.004f, .002f, .002f};
  S.halo({5.0f, 2.3f, 2.5f}, 1.0f, EMB, .05f); S.halo({5.2f, 1.9f, -2.2f}, .9f, EMB, .035f); lampAt(L, {5.0f, 3.3f, 2.4f}, WARM * .2f, 1.0f, .12f); lampAt(L, {3.7f, 6.1f, -.1f}, V{9, 2.4f, .5f} * .22f, .9f, .2f); // something back there is still alight
  L.haze = V{.052f, .0125f, .007f}; L.hazeFall = 4.0f; L.hazeFrom = 11.4f; L.hazeDeep = 3.4f;
}
