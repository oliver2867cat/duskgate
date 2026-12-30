#pragma once
#include "../pieces.h"

// The counting house, after the gate had put it in order. At the head of the steps, across the mouth of the old vault, stands an abacus as high as
// a house; on every step lies one kind of stone, the largest outside, and one thing in each row that was never a stone. On the screen +x is to the left.
static void vault(Sculpt& S, Look& L, Cam&) {
  const float ZA = 4.4f, W = 3.32f, Y0 = 2.2f, DY = .55f, PITCH = .42f, RISE = .42f, RUN = .74f, Z0 = .1f, YT = 4 * RISE, YB = Y0 + 8 * DY + .08f, ZW = ZA + 1.5f, MR = 2.42f, MY = 2.92f;
  const V GOLD{.97f, .87f, .28f}, PALE{1.f, .97f, .84f};
  int cube = mats(S, 0xa29c86, 0x565242, GROUND, .012f, 3.2f, .8f), ball = mats(S, 0xaea892, 0x57523f, GROUND, .013f, 5.f, .8f), grit = mats(S, 0x928c74, 0x444032, ROCK, .02f, 9.f, .85f), drum = mats(S, 0xaca690, 0x5a5646, ROCK, .005f, 5.f, .8f), rough = mats(S, 0xa29c86, 0x504c3e, ROCK, .012f, 4.2f, .8f);
  int wall = mats(S, 0x3c392c, 0x201e16, ROCK, .010f, 3.f, .85f), slab = mats(S, 0x4a473a, 0x24221a, GROUND, .005f, 1.5f, .45f);
  int oak = mats(S, 0x4a3d28, 0x18140c, BARK, .007f, 2.6f, .6f), iron = S.mat(steel(0x6a665a, 0x201e18, .42f)),  box = mats(S, 0x5c4e32, 0x261f12, BARK, .004f, 2, .55f), knob = mats(S, 0xd8cca4, 0x9c8a60, SMOOTH, 0, 1, .4f);
  int aged[2] = {mats(S, 0x857c64, 0x575040, BONE, .010f, 1.1f, .7f), mats(S, 0xb4a988, 0x7a6e54, BONE, .010f, 1.f, .6f)}; // the outer beads are never moved, and gather dust
  int bone[4] = {mats(S, 0xe4dcc2, 0xa09270, BONE, .009f, 1.f, .45f), mats(S, 0xd6ccae, 0x8e7e5a, BONE, .010f, 1.1f, .5f), mats(S, 0xeee8d4, 0xb8ac8a, BONE, .008f, .9f, .4f), mats(S, 0x3a3222, 0x17130c, BONE, .008f, 1.f, .35f)};
  int helm = mats(S, 0xc2beac, 0x6a6654, SMOOTH, .004f, 3.f, .35f), hide = mats(S, 0x94805c, 0x463a28, HIDE, .006f, 3.f, .45f), dark = mats(S, 0x0a0906, 0x050403, SMOOTH, 0, 1, .9f);
  int web[5]; for (int i = 0; i < 5; i++) web[i] = S.mat(eyeMat(V{.88f, .94f, .86f}, .03f * std::pow(1.85f, float(i))));
  // a thread is straight, and only shines where the light catches it
  auto thread = [&](V a, V b, float at, float wide, float r = .002f) { S.group(); const int n = std::max(5, int(len(b - a) / .3f)); for (int i = 0; i < n; i++) { float t = (i + .5f) / n, k = std::exp(-(t - at) * (t - at) / (wide * wide)); S.cone(web[int(4.99f * clamp(k))], mix(a, b, i / float(n)), mix(a, b, (i + 1.f) / n), r, r); } };
  // a long beam in short pieces: a box is bounded by its diagonal, and long ones would make the shadows coarse
  auto run = [&](int m, V c, V h, float round, float most = .8f) { int n[3]; const float H[3]{h.x, h.y, h.z}; for (int i = 0; i < 3; i++) n[i] = std::max(1, int(std::ceil(H[i] / most))); V q{h.x / n[0], h.y / n[1], h.z / n[2]}, o{n[0] > 1 ? round * 1.5f : 0, n[1] > 1 ? round * 1.5f : 0, n[2] > 1 ? round * 1.5f : 0};
    for (int i = 0; i < n[0]; i++) for (int j = 0; j < n[1]; j++) for (int k = 0; k < n[2]; k++) S.box(m, c + V{(2 * i + 1 - n[0]) * q.x, (2 * j + 1 - n[1]) * q.y, (2 * k + 1 - n[2]) * q.z}, q + o, round); };

  // the floor is dust, combed into straight furrows; far off they catch the light, close to you they do not
  const unsigned tone[] = {0x3a372a, 0x36342a, 0x302e25, 0x28261e, 0x201f18}; int dust[5]; for (int i = 0; i < 5; i++) dust[i] = mats(S, tone[i], 0x15140e, GROUND, .006f, 2.f, .42f + .11f * i);
  auto combed = [&](float z) { return dust[int(4.99f * clamp((-1.7f - z) / 2.2f))]; };
  S.group(.02f); for (int i = 0; i < 26; i++) { float z = -4.9f + i * .2f; S.cone(combed(z), {-2.5f, -.515f, z}, {2.5f, -.515f, z}, .5f, .5f); } for (int i = 0; i < 57; i++) { float z = -4.92f + i * .088f, w = std::min(2.6f, edge(z, 1) + .25f); S.cone(combed(z), {-w, -.018f, z}, {w, -.018f, z}, .034f, .034f); }

  // the steps, each one a chest of small boxes
  for (int k = 0; k < 4; k++) {
    const float z = Z0 + k * RUN, y = k * RISE, w = edge(z, 1) + .3f; S.group(.002f); run(slab, {0, y + RISE - .045f, z + (k < 3 ? .41f : 1.15f)}, {w, .045f, k < 3 ? .43f : 1.17f}, .014f, .82f); run(oak, {0, y + RISE * .5f - .04f, z + .16f}, {w, RISE * .5f - .02f, .1f}, .006f, .82f);
    const int n = k < 2 ? 1 : 2; const float b = k < 2 ? .30f : .17f, h = (RISE - .09f) / n; S.group(.001f);
    for (int j = 0; j < n; j++) for (int i = 0; i < int(5.8f / b); i++) { float x = -2.9f + (i + .5f) * b; if (std::fabs(x) > edge(z, 1.04f)) continue; S.box(box, {x, y + (j + .5f) * h, z + .03f}, {b * .5f - .010f, h * .5f - .010f, .03f}, .005f); S.ell(knob, {x, y + (j + .5f) * h, z - .008f}, {.014f, .014f, .014f}); }
  }

  // on each step one kind of stone, from the largest to the smallest, and a line drawn along the tops
  for (int s : {-1, 1}) for (int k = 0; k < 4; k++) {
    const float z = Z0 + k * RUN + .36f, y = (k + 1) * RISE, e = edge(z, .93f), q = .785f; float r = k == 3 ? .24f : .27f, x = e - r * .4f; V a{}, b{};
    for (int i = 0; i < 9 && x > .3f; i++) {
      S.group(.008f, .01f); float h = 0; V p{s * x, y, z}; const bool odd = i == (s > 0 ? 3 : 2) && (s > 0) == (k > 1);
      if (odd && k == 0) { // a strongbox
        h = r * 1.84f; const float q2 = r * .92f; V f = norm(V{1, 0, -.10f}), g{-f.z, 0, f.x}; V c = p + V{0, q2, 0}; S.box(hide, c, {q2 * .95f, q2 * .97f, q2 * .95f}, .012f, f); S.group(.003f); for (float a : {-.62f, .62f}) S.box(iron, c + f * (a * q2), {q2 * .11f, q2 * 1.01f, q2 * 1.0f}, .005f, f); for (float a : {-.93f, .22f, .93f}) S.box(iron, c + V{0, a * q2, 0}, {q2 * 1.0f, q2 * .07f, q2 * 1.0f}, .005f, f);
        S.box(iron, c - g * (q2 * 1.02f) + V{0, -q2 * .05f, 0}, {q2 * .2f, q2 * .26f, q2 * .05f}, .006f, f); S.group(); S.ell(dark, c - g * (q2 * 1.08f) - V{0, q2 * .1f, 0}, {q2 * .06f, q2 * .10f, q2 * .03f}, f);
      } else if (odd && k == 1) { // a helmet
        h = r * 2.0f; S.cone(helm, p + V{0, r * .64f, 0}, p + V{0, h - .02f, 0}, r * .78f, .014f); S.cone(helm, p, p + V{0, r * .64f, 0}, r * .72f, r * .78f); S.box(0, p + V{0, r * .62f, -r * .78f}, {r * .50f, r * .10f, r * .32f}, .003f, {1, 0, 0}, {0, 1, 0}, true); S.box(0, p + V{0, r * .24f, -r * .78f}, {r * .11f, r * .36f, r * .32f}, .003f, {1, 0, 0}, {0, 1, 0}, true);
        S.group(.004f); S.ring(helm, p + V{0, r * .84f, 0}, {0, 1, 0}, r * .74f, r * .05f); for (int j = 0; j < 3; j++) { float g = -PI * (j + .5f) / 3; S.cone(helm, p + polar(g, r * .74f, r * .84f), p + V{0, h - .02f, 0}, r * .055f, .008f); } S.group(); S.ell(dark, p + V{0, r * .46f, 0}, {r * .70f, r * .70f, r * .70f});
      } else if (odd && k == 2) { // a skull
        h = r * 1.95f; const float q2 = r / .105f; V c = p + V{0, r * .97f, 0}, f = norm(V{-.30f, -.05f, -1}), g = norm(cross({0, 1, 0}, f)), u = cross(f, g); auto P = [&](float a, float b, float d) { return c + (g * a + u * b + f * d) * q2; }; S.group(.022f * q2, .010f * q2);
        S.ell(bone[2], P(0, .028f, -.012f), V{.094f, .074f, .080f} * q2, f, u); S.ell(bone[2], P(0, -.040f, .052f), V{.036f, .046f, .044f} * q2, f, u); S.box(bone[2], P(0, -.084f, .045f), V{.036f, .015f, .036f} * q2, .012f * q2, f, u); for (int e : {-1, 1}) { S.ell(bone[2], P(e * .050f, -.026f, .050f), V{.034f, .013f, .017f} * q2, f + g * (e * -.5f), u); S.cut(P(e * .031f, -.004f, .078f), V{.036f, .021f, .023f} * q2, f, u); } S.cut(P(0, -.036f, .096f), V{.030f, .016f, .010f} * q2, f, u); S.box(0, P(0, -.068f, .09f), V{.04f, .0028f, .034f} * q2, .001f, f, u, true); for (int j = -2; j <= 2; j++) S.box(0, P(j * .011f, -.068f, .1f), V{.03f, .012f, .0012f} * q2, .0005f, f, u, true);
      } else if (odd) { // a boot
        h = r * 4.6f; V f = norm(V{-.8f, 0, -.6f}); S.group(.03f, .004f); S.cone(hide, p + V{0, r * .8f, 0}, p + V{r * .12f, h, 0}, r * .52f, r * .80f); S.cone(hide, p + V{0, r * .50f, 0} - f * (r * .15f), p + f * (r * 1.5f) + V{0, r * .34f, 0}, r * .5f, r * .33f); S.box(0, p + V{0, h + r * .4f, 0}, {r * 2, r * .5f, r * 2}, .002f, {1, .16f, 0}, {0, 1, 0}, true);
        S.group(); S.ring(hide, p + V{r * .1f, h - r * .85f, 0}, {-.16f, 1, 0}, r * .76f, r * .07f); S.ring(iron, p + V{0, r * 1.15f, 0}, {.1f, 1, .1f}, r * .57f, r * .06f); S.box(dark, p + f * (r * .75f) + V{0, r * .06f, 0}, {r * 1.15f, r * .07f, r * .42f}, .012f, f); S.box(dark, p - f * (r * .35f) + V{0, r * .12f, 0}, {r * .32f, r * .13f, r * .40f}, .012f, f);
      }
      else if (k == 0) { h = r * 1.84f; const float q2 = r * .92f; S.box(cube, p + V{0, q2, 0}, {q2, q2, q2}, .012f + .02f * r, {1, 0, .10f * s}); if (i < 3) for (int j = 0; j < 3; j++) { float c = S.rng.r(.03f, .055f); S.box(0, p + V{(j == 1 ? 1 : -1) * q2 * 1.02f, j == 2 ? q2 * S.rng.r(.2f, 1.2f) : q2 * 2.02f, -q2 * 1.02f}, {c * 1.4f, c, c}, .004f, V{1, 0, 0} + S.rng.ball() * .7f, V{0, 1, 0} + S.rng.ball() * .7f, true); } }
      else if (k == 1) { h = r * 2.0f; S.cone(grit, p + V{0, -.04f, 0}, p + V{0, h - .02f, 0}, r * .98f, .012f); }
      else if (k == 2) { h = r * 1.95f; S.ell(ball, p + V{0, r * .97f, 0}, {r, r * .98f, r}); }
      else { h = r * 4.6f; S.box(drum, p + V{0, r * .2f, 0}, {r * .95f, r * .2f, r * .95f}, .012f); S.cone(drum, p + V{0, r * .7f, 0}, p + V{0, h - r * .4f, 0}, r * .72f, r * .66f); if (i < 5) for (int j = 0; j < 9; j++) { float g = -PI * (j + .5f) / 9; S.cone(drum, p + polar(g, r * .72f, r * .5f), p + polar(g, r * .66f, h - r * .3f), r * .10f, r * .09f); } S.box(0, p + V{0, h + r * .5f, 0}, {r * 2, r * .5f, r * 2}, .002f, {1, .14f * s, .05f}, {0, 1, 0}, true); }
      if (!i) a = p + V{0, h, 0}; b = p + V{0, h, 0}; float n = r * q; x -= (r + n) * 1.08f; r = n;
    }
    thread(a + (a - b) * .3f + V{0, .02f, 0}, b - (a - b) * .06f + V{0, .01f, 0}, .5f, .35f);
  }

  // the abacus: a frame of squared trunks strapped with iron, eight rails, and on every rail ten turned beads of bone, the two in the middle dark
  S.group(.004f); for (int s : {-1, 1}) for (int e : {-1, 1}) run(oak, {s * W + e * .1f, 3.95f, ZA}, {.096f, 2.6f, .2f}, .016f, .9f);
  for (int e : {-1, 1}) run(oak, {0, YB + e * .1f, ZA}, {W + .45f, .096f, .25f}, .016f, .95f); run(oak, {0, YB - .29f, ZA - .24f}, {W - .1f, .11f, .02f}, .008f, .95f); for (int s : {-1, 1}) run(oak, {s * (W - .235f), 4.0f, ZA - .215f}, {.045f, 2.3f, .02f}, .008f, .9f); run(oak, {0, YT + .12f, ZA}, {W + .3f, .12f, .3f}, .016f, .95f);
  S.group(.003f); for (int s : {-1, 1}) { for (int r = 0; r < 8; r++) { V p{s * W, Y0 + r * DY, ZA - .215f}; S.box(iron, p, {.17f, .05f, .02f}, .006f); for (int e : {-1, 1}) S.ell(iron, p + V{e * .12f, 0, -.022f}, {.022f, .022f, .018f}); } S.box(iron, {s * W, YB, ZA - .26f}, {.24f, .24f, .018f}, .006f); for (int a : {-1, 1}) for (int b : {-1, 1}) S.ell(iron, {s * W + a * .17f, YB + b * .17f, ZA - .28f}, {.026f, .026f, .02f}); }
  for (int i = -4; i <= 4; i++) S.box(iron, {i * .74f, YB, ZA - .255f}, {.04f, .2f, .014f}, .004f);
  const int left[] = {6, 4, 7, 5, 3, 6, 4, 5}; S.group(); for (int r = 0; r < 8; r++) S.cone(iron, {-W, Y0 + r * DY, ZA}, {W, Y0 + r * DY, ZA}, .036f, .036f);
  for (int r = 0; r < 8; r++) for (int side : {1, -1}) for (int i = 0; i < (side > 0 ? left[r] : 10 - left[r]); i++) {
    V c{side * (W - .20f - (i + .5f) * PITCH), Y0 + r * DY, ZA}; int m = bone[S.rng.n() % 3]; if (i == 4 || i == 5) m = bone[3]; else if (i < 2) m = aged[i]; float k = S.rng.r(.97f, 1.03f), g = S.rng.r(-.03f, .03f);
    S.group(.012f); S.ell(m, c, {.187f, .252f * k, .252f * k}, {1, g, 0}); for (int e : {-1, 1}) S.ring(m, c + V{e * .105f, e * .105f * g, 0}, {1, g, 0}, .203f * k, .016f);
    S.group(); S.ring(m, c + V{.21f, 0, 0}, {1, 0, 0}, .055f, .034f);
  }

  // the roof over it is dark, and only lets light down in front
  S.group(); S.tri(dark, {-4.3f, 7.25f, 3.0f}, {4.3f, 7.25f, 3.0f}, {4.3f, 7.55f, 5.9f}, .07f); S.tri(dark, {-4.3f, 7.25f, 3.0f}, {4.3f, 7.55f, 5.9f}, {-4.3f, 7.55f, 5.9f}, .07f);
  // the wall it stands against, in small courses, with the mouth of the vault in it
  S.group(.003f); run(wall, {0, 6.75f, ZW + .28f}, {4.2f, 1.4f, .22f}, .02f, 1.1f); for (int s : {-1, 1}) { run(wall, {s * 3.4f, 3.5f, ZW + .28f}, {.95f, 2.0f, .22f}, .02f, 1.0f); for (int j = 0; j < 4; j++) { float t = .34f + j * .26f; V n{s * std::cos(t), std::sin(t), 0}; S.box(wall, V{0, MY, ZW + .28f} + n * (MR + .6f), {.55f, .5f, .22f}, .02f, n, {-n.y, n.x, 0}); } }
  S.group(.003f); for (int j = 0; j < 20; j++) { float y = 1.9f + j * .30f, x = -4.3f + (j % 2) * .3f; while (x < 4.3f) { float w = S.rng.r(.5f, .72f), c = x + w * .5f; bool open = y < MY ? std::fabs(c) < MR + .2f + w * .5f : len({c, y - MY, 0}) < MR + .45f; if (!open && std::fabs(c) < 4.3f) S.box(wall, {c, y, ZW + S.rng.r(-.012f, .012f)}, {w * .5f - .008f, .142f, .06f}, .014f); x += w; } }
  S.group(.005f); for (int j = 0; j < 21; j++) { float t = (j + .5f) / 21 * PI; V n{std::cos(t), std::sin(t), 0}; S.box(wall, V{0, MY, ZW} + n * (MR + .24f + S.rng.r(-.01f, .01f)), {.24f, (MR + .1f) * PI / 42 - .008f, .16f}, .018f, n, {-n.y, n.x, 0}); }
  // the vault itself, drawn close behind and smaller, so that it looks deep: one whole rib, and two that have come down with the roof
  const float gap[3][2] = {{2, 2}, {.56f, .88f}, {.36f, .80f}};
  for (int i = 0; i < 3; i++) {
    const float d = 14.15f + .4f * i, far = 15.4f * std::pow(1.45f, float(i)), k = d / far, R = 2.36f * k, yc = 1.9f + 1.05f * k; const int n0 = 19 - 2 * i; int m = S.mat(lit(skin(0x3a3729, 0x1a1810, ROCK, .012f, 2.4f, .9f), GOLD, 0, 5, .0028f * std::pow(2.4f, float(i))));
    S.group(.003f); for (int j = 0; j < n0; j++) { float q = (j + .5f) / n0, t = q * PI, ragged = std::exp(-14 * std::min(std::fabs(q - gap[i][0]), std::fabs(q - gap[i][1]))); if (q > gap[i][0] && q < gap[i][1]) continue; V n{std::cos(t), std::sin(t), 0}, u{-n.y, n.x, 0}; S.box(m, V{0, yc, d - 7.4f} + n * (R + .3f * k + S.rng.r(-.05f, .05f) * ragged) - V{0, S.rng.r(0, .07f) * ragged, 0}, {.3f * k * S.rng.r(1 - .4f * ragged, 1), (R + .3f * k) * PI * .5f / n0 - .004f, .14f}, .014f, n + u * (S.rng.r(-.25f, .25f) * ragged), u); }
    for (int s : {-1, 1}) S.box(m, {s * (R + .3f * k), yc - .55f, d - 7.4f}, {.3f * k, .56f, .14f}, .02f);
  }
  S.group(); { Mat q; q.c1 = q.c2 = {}; q.glow = GOLD * .016f; q.flat = 1; q.rough = 1.2f; int glow = S.mat(q); const float z = 7.95f; S.tri(glow, {-4, 1, z}, {4, 1, z}, {4, 6.4f, z}); S.tri(glow, {-4, 1, z}, {4, 6.4f, z}, {-4, 6.4f, z}); }
  // what fell is still lying as it fell: it has not been counted yet
  S.group(.02f); S.ell(rough, {.35f, 1.45f, 7.0f}, {1.5f, .84f, .26f}); S.ell(rough, {-.95f, 1.5f, 7.0f}, {1.1f, .55f, .24f});
  S.group(.01f); for (int i = 0; i < 40; i++) { const bool big = i % 3 > 0; float a = PI * S.rng.r(.04f, .96f), b = S.rng.r(-.2f, 1.25f), q = S.rng.r(.13f, .27f); V n{std::cos(a), std::sin(a) * std::cos(b), -std::sin(a) * std::sin(b)}; boulder(S, i % 4 ? rough : drum, V{big ? .3f : -.95f, 1.6f, 6.95f} + n * (big ? V{1.35f, .85f, .4f} : V{.9f, .5f, .4f}), q); }

  // the next one: a stone on a thread
  { V p{0, 3.55f, 3.3f}; thread({0, 7.2f, 3.3f}, p + V{0, .26f, 0}, .85f, .30f, .0015f); S.group(.006f); S.box(cube, p, {.15f, .15f, .15f}, .02f, {1, 0, .5f}); S.group(); for (int e : {-1, 1}) { V f = norm(V{1, 0, .5f}) * float(e), g = norm(V{-.5f, 0, 1}) * float(e); for (V d : {f, g}) { S.cone(web[2], p + V{0, .27f, 0}, p + V{0, .154f, 0} + d * .154f, .003f, .003f); S.cone(web[2], p + V{0, .154f, 0} + d * .154f, p + V{0, -.154f, 0} + d * .154f, .003f, .003f); } } }

  // light: it falls in where the vault is broken, comes through the rails and down over the steps, always at the same slant
  auto ray = [&](V a, V b, float r0, float r1, float k) { S.shaft(a, b, r0, r1, GOLD, k); };
  ray({-1.8f, 5.6f, 7.4f}, {.8f, 1.2f, 6.8f}, .4f, .9f, .9f); ray({-1.35f, 5.4f, 7.4f}, {.35f, 1.2f, 6.8f}, .13f, .28f, 2.8f); S.halo({.2f, 2.6f, 7.0f}, 1.0f, GOLD, .055f); S.halo({-1.0f, 4.7f, 7.4f}, .62f, GOLD, .16f); S.halo({-.2f, 3.4f, 6.7f}, 1.5f, GOLD, .045f);
  const V slant{2.0f, -4.6f, -4.6f}; ray({-.4f, 5.1f, ZW - .05f}, V{-.4f, 5.1f, ZW - .05f} + slant, .5f, 1.2f, .16f); const float at[] = {-1.25f, -.75f, -.2f, .35f};
  for (int i = 0; i < 4; i++) { V a{at[i], MY + std::sqrt(MR * MR - at[i] * at[i]) - .14f, ZW - .05f}; ray(a, a + slant, .10f, .24f, i % 2 ? 1.5f : .9f); for (int j = 0; j < 7; j++) S.halo(a + slant * S.rng.r(.1f, .8f) + S.rng.ball() * .14f, S.rng.r(.008f, .014f), PALE, 1.4f); }
  lampAt(L, {-.7f, 4.5f, 6.4f}, GOLD * 12, 2.6f, .2f); lampAt(L, {.1f, 3.4f, 6.3f}, GOLD * 3, .9f, .2f); // behind: the heap and the mouth of the vault
  lampAt(L, {.7f, 4.4f, 2.9f}, V{1.f, .92f, .55f} * 3.6f, 1.5f, .3f); lampAt(L, {0, 2.7f, 3.5f}, GOLD * 5, 3.4f, .55f); lampAt(L, {-.4f, 9.6f, 2.9f}, GOLD * 14, 3.4f, .3f); lampAt(L, {1.0f, 3.2f, 1.7f}, GOLD * 3, .9f, .3f); // where the light lands: strongest in the middle, dying away towards the sides
  lampAt(L, {4.4f, 7.0f, 1.8f}, PALE * 5.2f, 2.4f, .5f); lampAt(L, {3.4f, 4.4f, -1.8f}, PALE * 2.2f, 2.0f, .4f); lampAt(L, {-3.2f, 4.0f, -1.2f}, V{.62f, .9f, .88f} * 1.3f, 2.0f, .4f); // and a little on what faces you
  moon(L, {-.35f, .5f, -1}, V{.05f, .075f, .075f}, .3f);
  L.haze = V{.048f, .046f, .015f}; L.hazeFrom = 11.8f; L.hazeDeep = 18; L.hazeFall = 1.4f; L.skyTop = {.014f, .016f, .011f}; L.skyLow = {.005f, .005f, .004f};
}
