// The seven blades that beasts carry and the hunter takes from them. Each is made once and seen twice: large and by itself when it is found (gearBlade),
// and small in the hunter's main hand (blades::inHand). They are made where they are held: x runs from the guard to the tip, y to the cutting side, z out of the flat, towards you.
#pragma once
#include "parts.h"

// Nothing here needs to be fast, and kept out of line it leaves the compiler's choices for the renderer alone: the plain hunter comes out as before to the last bit, the other figures but for a speck here and there.
#define GEAR __attribute__((noinline, cold)) inline
namespace blades {
const V VENOM = rgb(0xa8ff2e), COLD = rgb(0x38e0ff), ROSE = rgb(0xff2f86), TEAL = rgb(0x18ffb4);

// L is its length, w half its width, h how long the grip is, eye the way to whoever looks at it; u is how big it is beside the large picture, which everything small goes by.
struct Hold {
  V at, d, e, n, eye; float L, w, h, u; bool big;
  V operator()(float x, float y, float z = 0) const { return at + d * x + e * y + n * z; }
  V to(float x, float y, float z = 0) const { return d * x + e * y + n * z; }
  V round(float a, float x = 0) const { return to(x, std::cos(a), std::sin(a)); }
  V facing(V along) const { return norm(eye - along * dot(eye, along)); } // the side of something round that you see
  float air(float p) const { return big ? p / u : p; } // light in the air adds up along the way through it, so a larger one has to be thinner
  void halo(Sculpt& S, V c, float r, V col, float p) const { S.halo(c, r, col, air(p)); }
  Mat fit(Mat m, float dark = 1) const { m.amp *= u; m.freq /= u; m.veinF /= u; if (!big) { m.c1 = m.c1 * dark; m.c2 = m.c2 * dark; } return m; } // dark: how much darker in the hand, where the lights are strong and only its own ought to tell
};
// Flat faces stretched from one row of points to the next, on the side you see; m says what each one is made of.
GEAR void loft(Sculpt& S, const Hold& H, const std::vector<std::vector<V>>& row, float th, const std::function<int(int, int, V)>& m) {
  auto face = [&](int i, int k, V a, V b, V c) { V A = H(a.x, a.y, a.z), B = H(b.x, b.y, b.z), C = H(c.x, c.y, c.z); if (len(cross(B - A, C - A)) > 1e-7f) S.tri(m(i, k, (a + b + c) / 3), A, B, C, th); };
  for (int i = 0; i + 1 < int(row.size()); i++) for (int k = 0; k + 1 < int(row[i].size()); k++) { face(i, k, row[i][k], row[i][k + 1], row[i + 1][k + 1]); face(i, k, row[i][k], row[i + 1][k + 1], row[i + 1][k]); }
}
// Turns of thread, wire or leather round the grip, each a little askew.
GEAR void wrap(Sculpt& S, const Hold& H, int m, float x0, float x1, float r0, float r1, int n, float th, float skew) {
  for (int i = 0; i < n; i++) { float t = (i + .5f) / n; S.ring(m, H(mix(x0, x1, t), 0), H.d + (H.e * S.rng.r(-1, 1) + H.n * S.rng.r(-1, 1)) * skew, mix(r0, r1, t) * S.rng.r(.97f, 1.04f), th * S.rng.r(.85f, 1.15f)); }
}
// A strand that winds its way round the line from x0 to x1.
GEAR void wind(Sculpt& S, const Hold& H, int m, float x0, float x1, float r0, float r1, float turns, float th, float phase) {
  int n = std::max(3, int(std::fabs(turns) * 9)); V a; for (int i = 0; i <= n; i++) { float t = i / float(n); V b = H(mix(x0, x1, t), 0) + H.round(phase + turns * 2 * PI * t) * mix(r0, r1, t); if (i) S.cone(m, a, b, th, th); a = b; }
}
// A spark from a to b: broken in the middle, then each half again, with forks that let go of it.
GEAR void leap(Sculpt& S, int m, V a, V b, float jag, float th, int deep, float fork = .4f) {
  if (!deep) { S.cone(m, a, b, th, th); return; } V c = mix(a, b, .5f) + S.rng.ball() * (jag * len(b - a)); leap(S, m, a, c, jag, th, deep - 1, fork); leap(S, m, c, b, jag, th, deep - 1, fork);
  if (deep > 1 && S.rng.u() < fork) leap(S, m, c, c + (norm(b - a) + S.rng.ball() * 1.3f) * (len(b - a) * .6f), jag * 1.2f, th * .6f, deep - 1, fork * .6f);
}
// A strip of cloth: pairs of points down its two edges.
GEAR void ribbon(Sculpt& S, const std::vector<std::pair<V, V>>& p, float th, const std::function<int(int)>& m) { for (size_t i = 0; i + 1 < p.size(); i++) { S.tri(m(i), p[i].first, p[i].second, p[i + 1].second, th); S.tri(m(i), p[i].first, p[i + 1].second, p[i + 1].first, th); } }

/* ---------- needle ---------- */

// A widow's fang, its groove full of venom, wound with her own silk.
GEAR void needle(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u;
  int black = S.mat(H.fit(skin(0x1d1a1b, 0x070607, CHITIN, .005f, 2.4f, .15f))), venom = S.mat(H.fit(lit(skin(0x2c5a10, 0x12300a, SMOOTH, .01f, 2, .12f), VENOM * 4, .35f, 5, .13f, .95f))), silk = S.mat(H.fit(skin(0xd9d3c2, 0x8f8873, CLOTH, .0015f, 4, .5f, .8f))), red = S.mat(skin(0xb01414, 0x5a070a, SMOOTH, 0, 1, .2f)), hair = S.mat(skin(0x2a2422, 0x0c0a0a, FUR, .001f, 3, .6f, .6f)), drop = S.mat(eyeMat(VENOM, 7)), run = S.mat(eyeMat(VENOM, 2.4f));
  const int N = 18; V p[N + 1], g[N + 1]; float r[N + 1]; V q = H.at; // it bends more and more towards the tip
  for (int i = 0; i <= N; i++) { float t = i / float(N), a = (H.big ? 1 : .68f) * (-.55f + 1.9f * std::pow(t, 1.1f)); g[i] = H.d * std::cos(a) + H.e * std::sin(a); p[i] = q; r[i] = w * std::max(.02f, std::pow(1 - t, .8f)); q += g[i] * (L / N); }
  S.group(.02f * u, .012f * u); for (int i = 0; i < N; i++) S.cone(black, p[i], p[i + 1], r[i], r[i + 1]);
  V f[N + 1]; for (int i = 0; i <= N; i++) f[i] = H.facing(g[i]); const float wd = H.big ? 1 : 1.5f; for (int i = 2; i < N - 2; i++) S.cut(p[i] + f[i] * (r[i] * 1.04f), {L / N * .95f, r[i] * .2f * wd, r[i] * .5f}, g[i], cross(f[i], g[i]));
  S.group(.008f * u); for (int i = 2; i < N - 2; i++) S.cone(venom, p[i] + f[i] * (r[i] * .57f), p[i + 1] + f[i + 1] * (r[i + 1] * .57f), r[i] * .2f * wd, r[i + 1] * .2f * wd, i / float(N), (i + 1) / float(N));
  if (H.big) for (int i : {4, 8}) { float a = .1f, x = i, ds = .016f * u; const int n = i == 4 ? 12 : 8; V last; S.group(.008f * u); // it has run over in two places, and down the round of the fang
    for (int k = 0; k <= n; k++) { int j = int(x); float h = x - j, rr = mix(r[j], r[j + 1], h); V G = norm(mix(g[j], g[j + 1], h)), F = norm(mix(f[j], f[j + 1], h)), c = cross(F, G); if (c.y > 0) c = -c; V e = mix(p[j], p[j + 1], h) + (F * std::cos(a) + c * std::sin(a)) * (rr + .003f * u); if (k) S.cone(run, last, e, .0062f * u * (1.2f - .6f * k / n), .0062f * u * (1.2f - .6f * (k + 1) / n)); last = e; V t = c * std::cos(a) - F * std::sin(a); float m = ds / std::sqrt(t.y * t.y + G.y * G.y + 1e-6f); a -= t.y * m / rr; x -= G.y * m / (L / N); }
    S.ell(run, last - V{0, .006f * u, 0}, {.0095f * u, .015f * u, .0095f * u}); }
  S.group(.006f * u); for (int i = 5; i < 14; i++) { V o = cross(H.n, g[i]) * (dot(cross(H.n, g[i]), H.e) > 0 ? 1.f : -1.f); S.horn(black, p[i] + o * (r[i] * .8f), o - g[i] * .3f, o - g[i] * 1.2f, .055f * u, .014f * u, 3); } // the saw on its inner side
  S.group(.03f * u); S.ell(black, H(-.06f * u, 0), {.12f * u, w * 1.12f, w * 1.1f}, H.d, H.e); S.group(.008f * u); S.ring(black, H(.045f * u, -.03f * u), H.to(1, -.5f), w * .98f, .018f * u);
  S.group(.01f * u); for (int k : {1, -1}) { V a = H(-.05f * u, k * w * .9f), b = a + H.to(.02f, .2f * k, .03f) * u, c = b + H.to(.24f, .06f * k, .02f) * u; S.cone(black, a, b, .034f * u, .024f * u); S.cone(black, b, c, .027f * u, .014f * u); S.ell(black, b, {.03f * u, .03f * u, .03f * u}); S.horn(black, c, H.to(1, -.2f * k), H.to(1, -.9f * k), .12f * u, .014f * u, 4); } // two of her legs for a guard
  { S.group(); V m = H(-.06f * u, 0), o = H.facing(H.d), c = cross(o, H.d) * (.045f * u); for (int k : {1, -1}) { V b = m + o * (w * .9f) + H.d * (.068f * k * u); S.tri(red, m + o * (w * 1.07f), b + c, b - c, .012f * u); } } // the mark she is named for
  S.group(.0015f * u); float x1 = -.13f * u - H.h; S.cone(silk, H(-.12f * u, 0), H(x1, 0), .056f * u, .046f * u); wrap(S, H, silk, -.15f * u, x1, .057f * u, .048f * u, H.big ? 26 : 8, (H.big ? .009f : .02f) * u, .3f); if (H.big) for (int i = 0; i < 2; i++) wind(S, H, silk, -.14f * u, x1, .068f * u, .058f * u, i ? -1.3f : 1.1f, .0055f * u, i * 2.4f);
  V e = H(x1 - .05f * u, 0); S.ell(silk, e, {.092f * u, .092f * u, .092f * u}); for (int i = 0; i < (H.big ? 20 : 5); i++) S.ring(silk, e, S.rng.ball(), .0925f * u, .0075f * u);
  S.group(); if (H.big) { for (int i = 0; i < 34; i++) { V o = H.round(S.rng.r(0, PI)); S.horn(hair, H(-.1f * u, 0) + o * (w * .9f), o - H.d * .5f, o * .4f - H.d, .1f * S.rng.r(.6f, 1.2f) * u, .0035f * u, 3); } for (int i = 0; i < 6; i++) { V a = e + S.rng.ball() * (.07f * u); S.horn(silk, a, S.rng.ball() + H.d * -.6f, V{0, -1, 0} + S.rng.ball() * .4f, S.rng.r(.12f, .3f) * u, .0042f * u, 6); } }
  V t = p[N]; S.group(.012f * u); S.ell(drop, t - V{0, .03f * u, 0}, {.024f * u, .034f * u, .024f * u}); S.horn(drop, t - V{0, .02f * u, 0}, {0, 1, 0}, {0, 1, 0}, .05f * u, .014f * u, 3); H.halo(S, t - V{0, .02f * u, 0}, .07f * u, VENOM, 1.6f);
  if (H.big) { S.group(.012f * u); V f = t - V{.01f * u, .16f * u, 0}; S.ell(drop, f, {.021f * u, .027f * u, .021f * u}); S.horn(drop, f, {0, 1, 0}, {0, 1, 0}, .07f * u, .018f * u, 4); H.halo(S, f, .05f * u, VENOM, 1); }
}

/* ---------- foil ---------- */

// A duellist's blade, cut short, wired up like an engine.
GEAR void foil(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u;
  int pale = S.mat(H.fit(lit(steel(0xe8ecf6, 0xaab2c6, .3f, .002f), {.8f, .9f, 1.1f}, 0, 5, .1f))), bell = S.mat(H.fit(steel(0x8d939f, 0x33363f, .24f, .006f))), copper = S.mat(H.fit(steel(0xd07a42, 0x6a3317, .26f, .002f))), hide = S.mat(H.fit(skin(0x1d1a1c, 0x0a090a, HIDE, .005f, 4, .5f))), arc = S.mat(eyeMat(SPARK, H.big ? 6 : 3)), thin = S.mat(eyeMat(VOLT, H.big ? 4 : 2));
  std::vector<std::vector<V>> row; for (float t : {0.f, .3f, .6f, .9f, 1.f}) { float y = t == 1 ? .001f * u : w * (1 - .5f * t), x = L * t, k = t > .85f ? .7f : .3f; row.push_back({{x, -y, 0}, {x, -y * .52f, y * .68f}, {x, -y * .16f, y * k}, {x, y * .16f, y * k}, {x, y * .52f, y * .68f}, {x, y, 0}}); } // with a hollow down the middle
  S.group(0, .001f * u); loft(S, H, row, .005f * u, [&](int, int, V) { return pale; }); if (H.big) for (auto& q : std::vector<V>{{.36f, -.009f, .2f}, {.5f, .012f, -.3f}, {.57f, .007f, .1f}, {.7f, -.011f, .35f}, {.79f, .008f, -.2f}}) { float k = std::fabs(q.y) * u; S.cut(H(L * q.x, (q.y > 0 ? 1.1f : -1.1f) * w * (1 - .5f * q.x)), {k, k * 1.7f, .03f * u}, H.to(1, q.z), H.e); } // and the nicks of other people's blades
  V c = H(-.02f * u, 0), rim = H(-.06f * u, 0); const float R = .17f * u; S.group(0, .006f * u); S.ell(bell, c, {.13f * u, R * 1.04f, R * 1.04f}, H.d, H.e); S.cut(c - H.d * (.03f * u), {.125f * u, R * .98f, R * .98f}, H.d, H.e); S.box(0, rim - H.d * (.2f * u), {.2f * u, .4f * u, .4f * u}, .001f, H.d, H.e, true);
  S.group(); S.ring(bell, rim, H.d, R, .02f * u); int n = H.big ? 46 : 20; for (int i = 0; i < n; i++) { float a = i * 2 * PI / n; S.ring(copper, rim + H.round(a) * R, H.round(a + PI / 2), .031f * u, (H.big ? .0085f : .014f) * u); } // the coil round the cup
  for (int i = 0; i < (H.big ? 11 : 5); i++) { float t = i / (H.big ? 10.f : 4.f); S.ring(copper, H(mix(.1f, .29f, t) * u, 0), H.to(1, .12f), mix(.064f, .05f, t) * u, (H.big ? .0095f : .014f) * u); }
  S.group(.006f * u); float x1 = -H.h; S.cone(hide, H(0, 0), H(x1, 0), .036f * u, .031f * u); S.group(); wrap(S, H, copper, -.1f * u, x1, .037f * u, .033f * u, H.big ? 12 : 5, .005f * u, .1f); S.group(.01f * u); S.cone(copper, H(x1, 0), H(x1 - .05f * u, 0), .045f * u, .03f * u); S.ell(bell, H(x1 - .085f * u, 0), {.05f * u, .046f * u, .046f * u}, H.d, H.e);
  S.group(); auto crawl = [&](int m, int n, float ph, float turns, float r, float th, float fork) { V a; for (int i = 0; i <= n; i++) { float t = i / float(n); V b = H(mix(.16f, 1.02f, t) * L, 0) + H.round(ph + turns * 2 * PI * t) * (r * mix(1, .45f, t) * S.rng.r(.6f, 1.3f)); if (i) leap(S, m, a, b, .24f, th, H.big ? 3 : 2, fork); a = b; } };
  crawl(arc, H.big ? 8 : 6, .6f, 1.7f, w * 1.8f, .0024f * u, H.big ? .32f : .2f); if (H.big) crawl(thin, 5, 3.4f, -1.3f, w * 2.1f, .0014f * u, .4f);
  for (int i = 0; i < (H.big ? 3 : 1); i++) leap(S, arc, rim + H.round(i * 2.1f + .5f) * (R + .03f * u), H(mix(.3f, .42f, S.rng.u()) * u, 0), .18f, .0016f * u, 4, .3f); for (int i = 0; i < (H.big ? 4 : 2); i++) leap(S, arc, H(L, 0), H(L, 0) + (H.round(S.rng.r(0, 6)) + H.d * .8f) * (.12f * u), .25f, .0015f * u, 3, .3f);
  H.halo(S, H(L * .98f, 0), .1f * u, VOLT, .8f); for (int i = 0; i < 4; i++) H.halo(S, H(L * (.25f + .2f * i), 0), .1f * u, VOLT, .25f); if (H.big) H.halo(S, H(-.04f * u, 0), .1f * u, VOLT, 1.6f);
}

/* ---------- eelglass ---------- */

// Glass the colour of deep water, with something still alight in it.
GEAR void eelglass(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u;
  Mat gm = H.fit(skin(0x0f4a4a, 0x04222a, SMOOTH, .0016f, 3, .38f), .35f); gm.deep = .17f * u; gm.through = .1f; int glass = S.mat(gm);
  int eel = S.mat(H.fit(skin(0x46594f, 0x141f1c, SCALE, .004f, 3.4f, .26f))), ray = S.mat(H.fit(skin(0x3d4a48, 0x141b1b, BONE, .002f, 3, .3f))), web = S.mat(H.fit(lit(skin(0x1d4a52, 0x0a1c21, SMOOTH, .004f, 4, .25f), COLD * 2, .25f, 7, .03f))), bind = S.mat(H.fit(steel(0x5f7a66, 0x22302a, .4f)));
  const std::vector<V> back{{0, -.44f, 0}, {.2f, -.5f, 0}, {.42f, -.5f, 0}, {.64f, -.78f, 0}, {.84f, -1.34f, 0}, {1, -2.05f, 0}}, edge{{0, .5f, 0}, {.17f, .84f, 0}, {.37f, 1.16f, 0}, {.58f, 1.1f, 0}, {.8f, .28f, 0}, {1, -2.05f, 0}}; auto at = [&](float t, float s) { V a = Sculpt::curve(back, t), b = Sculpt::curve(edge, t), c = mix(a, b, s); return V{c.x * L, c.y * w, 0}; }; // it sweeps back like a breaking wave
  const int N = 13; const float ys[7] = {0, .17f, .35f, .54f, .73f, .89f, 1}, zs[7] = {0, .6f, .94f, 1, .74f, .4f, 0}; std::vector<std::vector<V>> row;
  for (int i = 0; i <= N; i++) { float t = i / float(N), y = len(at(t, 1) - at(t, 0)) * .5f; std::vector<V> r; for (int k = 0; k < 7; k++) { bool rim = k % 6 == 0, in = !rim && i && i < N; V q = at(t, ys[k] + (in ? S.rng.r(-.045f, .045f) : 0)); if (in) q.x += S.rng.r(-.026f, .026f) * L; if (k == 0) q.y += .1f * w * std::sin(t * 31) * smooth(.05f, .2f, t) * smooth(1, .8f, t); if (k == 6 && i < N) q.y += S.rng.r(-.05f, .03f) * w; q.z = rim ? 0 : .4f * std::min(y, w) * zs[k] * S.rng.r(.9f, 1.2f); r.push_back(q); } row.push_back(r); }
  S.group(); loft(S, H, row, .004f * u, [&](int, int, V) { return glass; });
  auto eelAt = [&](float t) { V q = at(t, .46f + .2f * std::sin(t * 17 + .6f) * smooth(0, .2f, t) * (1 - .55f * t)); return H(q.x, q.y); }; const float k = H.big ? 1 : 1.3f; const int M = H.big ? 22 : 12; // what burns in it swims: a head by the guard, a tail that runs out into the tip
  for (int i = 0; i < M; i++) { float a = .05f + i * .85f / M, b = a + .85f / M, f = (a - .05f) / .85f, r = w * (f < .12f ? mix(.13f, .1f, f / .12f) : .1f * std::pow(1 - f, .7f) + .012f); S.inner.push_back({eelAt(a), eelAt(b), r, r * .96f, mix(COLD, V{1, 1, 1}, .25f), {}, 34 * k * (1 - (H.big ? .45f : .15f) * f) / u, 0, 0}); S.inner.push_back({eelAt(a), eelAt(b), r * 3.6f, r * 3.4f, mix(DEEP, TEAL, .35f), {}, .8f * k / u, 0, 0}); }
  if (H.big) for (int i = 0; i < 16; i++) { V q = at(S.rng.r(.08f, .9f), S.rng.r(.2f, .8f)), c = H(q.x, q.y, S.rng.r(-.2f, .5f) * .3f * w); float r = S.rng.r(.006f, .013f) * u; S.inner.push_back({c, c + H.d * (r * .1f), r, r, mix(COLD, V{1, 1, 1}, .5f), {}, 16 / u, 0, 0}); } // and its breath hangs round it
  S.group(.012f * u); for (int i = 0; i < 4; i++) S.ring(bind, H((.03f - i * .024f) * u, 0), H.to(1, .1f * (i % 2 ? 1 : -1)), .07f * u, .015f * u);
  float h = H.h; auto G = [&](float t) { return H(-.06f * u - h * t, .05f * u * std::sin(t * 2.6f) - .1f * u * t * t); }; S.group(.01f * u); std::vector<V> gp; for (int i = 0; i <= 6; i++) gp.push_back(G(i / 5.f)); S.tube(eel, gp, {.064f * u, .073f * u, .073f * u, .066f * u, .054f * u, .034f * u, .006f * u}, 14);
  S.group(); V tp[8], rt[8]; for (int i = 0; i < 8; i++) { float t = .16f + i * .145f; rt[i] = G(t) - H.e * (.04f * u); V o = norm(H.to(-.35f - .9f * t, -1)); tp[i] = rt[i] + o * ((.09f + .15f * std::sin(std::min(1.f, t * .9f) * PI * .8f)) * u); S.cone(ray, rt[i], tp[i], .009f * u, .003f * u); if (i) { V m = mix(tp[i - 1], tp[i], .5f) * .82f + mix(rt[i - 1], rt[i], .5f) * .18f; S.tri(web, rt[i - 1], tp[i - 1], m, .003f * u); S.tri(web, rt[i - 1], m, rt[i], .003f * u); S.tri(web, rt[i], m, tp[i], .003f * u); } }
}

/* ---------- thorn ---------- */

// The thorn of a regent: one spike as thick as a wrist, grown from twisted fibres, with the sap still alight between them.
GEAR void thorn(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u;
  int wood = S.mat(H.fit(lit(skin(0x58170f, 0x160505, BARK, .009f, 1.5f, .46f), rgb(0x3dff3a) * 2, .4f, 4.5f))), dark = S.mat(H.fit(skin(0x2e120f, 0x0d0505, BARK, .007f, 1.6f, .55f))), horn = S.mat(H.fit(skin(0x8a3324, 0x26090a, SMOOTH, .0015f, 2, .32f))), sap = S.mat(eyeMat(rgb(0x25c828), 1.8f)), hot = S.mat(eyeMat(rgb(0x6cff3a), 3.2f)), green = S.mat(H.fit(skin(0x3a4a20, 0x141c0c, BARK, .006f, 2, .6f))), bead = S.mat(lit(skin(0x49b81e, 0x1c6a10, SMOOTH, 0, 1, .12f), rgb(0x5cff3a), 0, 5, .32f));
  auto axis = [&](float t) { return H(L * t, w * (.35f * t - 2.1f * t * t)); }; const int n = 9; const float T[4] = {-.03f, .32f, .64f, 1}, off[4] = {.74f, .4f, .2f, .02f}, fat[4] = {.36f, .215f, .12f, .01f}, turn[4] = {0, .35f, .62f, .85f}; V P[n][4]; float R[n]; // it hooks, like any thorn; each fibre is only three long pieces, so that its grain runs on
  S.group(.006f * u); for (int i = 0; i < n; i++) { float a = i * 2 * PI / n + S.rng.r(-.12f, .12f), j = S.rng.r(-.06f, .06f); R[i] = w * S.rng.r(.9f, 1.12f); for (int k = 0; k < 4; k++) P[i][k] = axis(T[k] + (k == 0 ? 0 : k < 3 ? j : -.7f * std::fabs(j))) + H.round(a + turn[k]) * (w * off[k]); for (int k = 0; k < 3; k++) S.cone(wood, P[i][k], P[i][k + 1], R[i] * fat[k], std::max(.004f * u, R[i] * fat[k + 1])); }
  for (int i = 0; i < n; i++) { const V *p = P[i], *q = P[(i + 1) % n]; if (dot(p[1] + q[1] - axis(.32f) * 2, H.facing(H.d)) < -.1f * w) continue; V last; float lr = 0; const int M = H.big ? 30 : 10; // the cracks between them open and close, and sap stands in them
    for (int j = 0; j <= M; j++) { float t = j * 2.3f / M + .04f, f = t - int(t); int k = int(t); V a = mix(p[k], p[k + 1], f), b = mix(q[k], q[k + 1], f), m = (a + b) * .5f; float r = mix(fat[k], fat[k + 1], f) * (R[i] + R[(i + 1) % n]) * .5f, g = len(a - b) * .5f; V o = norm(m - axis(mix(T[k], T[k + 1], f))), c = m + o * (std::sqrt(std::max(0.f, r * r - g * g)) + .001f * u) + S.rng.ball() * (.005f * u);
      float s = std::min(1.2f, .68f + 2.1f * noise({t * 3.4f, i * 7.3f, 1.5f})) * (1.15f - .26f * t) * .0095f * u; if (s < .0022f * u) s = 0; if (j && s + lr > 0) { S.group(); S.cone(s + lr > .013f * u ? hot : sap, last, c, std::max(lr, .001f * u), std::max(s, .001f * u)); } if (H.big && s > .005f * u && dot(o, H.eye) > .45f && S.rng.u() < .14f) { float z = S.rng.r(.013f, .02f) * u; V e = c + o * (z * .5f), d = e - V{0, z * S.rng.r(1.5f, 3.5f), 0}; S.group(z * .6f); S.ell(bead, e, {z, z, z}); S.cone(bead, e, d, z * .45f, z * .3f); S.ell(bead, d, {z * .5f, z * .7f, z * .5f}); } last = c; lr = s; } }
  S.group(.016f * u); S.ring(dark, H(-.03f * u, 0), H.d, w * .9f, .05f * u); int m = H.big ? 11 : 7; std::vector<std::pair<V, V>> spikes; for (int i = 0; i < m; i++) { V o = H.round((i + .25f) * 2 * PI / m), b = H(-.03f * u, 0) + o * (w * .9f), c = b + (o + H.d * .18f) * (.085f * u); spikes.push_back({c, o}); S.cone(horn, b, c, .062f * u, .03f * u); } S.group(.002f * u); for (auto& q : spikes) S.horn(horn, q.first, q.second + H.d * .25f, q.second * .2f + H.d, (.2f + .12f * std::fabs(dot(q.second, H.e))) * u, .031f * u, 8);
  float x1 = -H.h; S.group(.01f * u); S.cone(dark, H(0, 0), H(x1, 0), .05f * u, .045f * u); for (int i = 0; i < 3; i++) wind(S, H, i == 1 ? green : dark, -.05f * u, x1, .056f * u, .052f * u, 1.7f, .018f * u, i * 2.1f);
  S.ell(dark, H(x1 - .02f * u, 0), {.06f * u, .066f * u, .066f * u}, H.d, H.e); for (int i = 0; i < 5; i++) { V o = H.round(i * 1.257f); S.horn(horn, H(x1 - .03f * u, 0) + o * (.04f * u), o - H.d * .5f, o * .3f - H.d, .11f * u, .02f * u, 4); }
  if (H.big) for (int i = 0; i < 9; i++) { float t = (i + .5f) / 9; V o = H.round(S.rng.r(0, 2 * PI)); S.horn(horn, H(mix(-.05f * u, x1, t), 0) + o * (.065f * u), o, o + H.d * .7f, .05f * u, .011f * u, 3); }
  H.halo(S, axis(.2f), .12f * u, SAP, .5f); H.halo(S, axis(.45f), .09f * u, SAP, .4f);
}

/* ---------- shard ---------- */

// A loose piece of slate with the outline p: a flat face tipped a little its own way, and chipped edges that fall away round it. Where `in` is set the edge looks into a break, and the light in there is on it.
GEAR void slab(Sculpt& S, const Hold& H, const std::vector<V>& p, const std::vector<bool>& in, float z, float chip, int top, int edge, int warm) {
  V c{}; for (auto& q : p) c += q; c = c / float(p.size()); int n = int(p.size()); float tx = S.rng.r(-.2f, .2f), ty = S.rng.r(-.24f, .24f); std::vector<V> f, r; auto at = [&](V q) { return H(q.x, q.y, q.z); };
  for (auto& q : p) { float d = len(c - q); V i = q + (c - q) * std::min(.55f, chip * S.rng.r(.45f, 1.5f) * (in[f.size()] ? .5f : 1.1f) / std::max(d, 1e-4f)); i.z = z + (i.x - c.x) * tx + (i.y - c.y) * ty; f.push_back(i); r.push_back({q.x, q.y, z * .25f}); } V o = c; o.z = z;
  S.group(); for (int i = 0; i < n; i++) { int j = (i + 1) % n; int e = in[i] ? warm : edge; S.tri(top, at(o), at(f[i]), at(f[j]), .004f * H.u); S.tri(e, at(f[i]), at(r[i]), at(r[j]), .004f * H.u); S.tri(e, at(f[i]), at(r[j]), at(f[j]), .004f * H.u); }
}
// What is left of a wing of slate. It broke along its fingers and across them, and only the light in the breaks still holds it together.
GEAR void shard(Sculpt& S, const Hold& H) {
  const float L = H.L, u = H.u, fan = H.w / (.285f * L); const bool big = H.big;
  int slate[3] = {S.mat(H.fit(skin(0x7b8292, 0x3b404d, GROUND, .0028f, 3, big ? .36f : .8f), .2f)), S.mat(H.fit(skin(0x5f6574, 0x2a2e39, GROUND, .0028f, 3.5f, big ? .34f : .8f), .2f)), S.mat(H.fit(skin(0x949aa9, 0x4b505e, GROUND, .0028f, 4, big ? .4f : .8f), .2f))}, edge = S.mat(H.fit(skin(0x3a3e49, 0x17191f, GROUND, .0025f, 5, .45f))), warm = S.mat(H.fit(lit(skin(0x6a5a4c, 0x2c221b, GROUND, .0025f, 5, .5f), rgb(0xff8a2a), 0, 5, big ? .1f : 1.5f)));
  int fire[3] = {S.mat(eyeMat(rgb(0xffc878), 5)), S.mat(eyeMat(rgb(0xffa040), 4)), S.mat(eyeMat(rgb(0xff7a1e), 3))}, bone = S.mat(H.fit(skin(0x5d5a66, 0x1e1d25, BONE, .003f, 2, .36f))), hide = S.mat(H.fit(skin(0x2a2422, 0x0e0c0b, HIDE, .005f, 4, .6f)));
  const int N = 5, K = big ? 6 : 3; const float an[N + 1] = {-.1f, .1f, .32f, .6f, .95f, 1.36f}, ln[N + 1] = {1, .83f, .7f, .56f, .42f, .28f}; const std::vector<float> at = big ? std::vector<float>{0, .2f, .38f, .54f, .7f, .84f, 1} : std::vector<float>{0, .42f, .84f, 1};
  auto F = [&](float a, float r, float z = 0) { return V{r * L * std::cos(a), r * L * std::sin(a) * fan, z * u}; }; auto P = [&](V q) { return H(q.x, q.y, q.z); };
  V side[N + 1][7]; for (int i = 0; i <= N; i++) for (int k = 0; k <= K; k++) { float r = mix(.07f, ln[i], at[k]); side[i][k] = F(an[i] + (i && k && k < K ? S.rng.r(-1, 1) * .017f / r : 0), r); } // the breaks along the fingers
  typedef std::vector<std::pair<int, int>> Cuts; const std::vector<Cuts> across = big ? std::vector<Cuts>{{{0, 0}, {2, 1}, {4, 3}, {6, 5}}, {{0, 0}, {2, 3}, {5, 4}, {6, 5}}, {{0, 0}, {3, 2}, {6, 5}}, {{0, 0}, {2, 3}, {6, 5}}, {{0, 0}, {6, 5}}} : std::vector<Cuts>{{{0, 0}, {1, 1}, {3, 2}}, {{0, 0}, {2, 1}, {3, 2}}, {{0, 0}, {3, 2}}, {{0, 0}, {3, 2}}, {{0, 0}, {3, 2}}};
  for (int i = 0; i < N; i++) { auto& q = across[i]; std::vector<std::vector<V>> x;
    for (size_t j = 0; j < q.size(); j++) { std::vector<V> m; bool rim = j + 1 == q.size(); int n = j == 0 ? 0 : rim ? 3 : big ? 2 : 1; for (int k = 1; k <= n; k++) { float s = k / (n + 1.f); V c = mix(side[i][q[j].first], side[i + 1][q[j].second], s); m.push_back(c * (rim ? 1 - .25f * std::sin(PI * std::pow(s, .75f)) : 1) + norm(c) * (S.rng.r(-.026f, .026f) * L)); } x.push_back(m); }
    for (size_t j = 0; j + 1 < q.size(); j++) { std::vector<V> p; std::vector<bool> in; bool rim = j + 2 == q.size(); for (int k = q[j].first; k <= q[j + 1].first; k++) { p.push_back(side[i][k]); in.push_back(k == q[j + 1].first ? !rim : i > 0 && k < K - 1); } for (auto& m : x[j + 1]) { p.push_back(m); in.push_back(!rim); } for (int k = q[j + 1].second; k >= q[j].second; k--) { p.push_back(side[i + 1][k]); in.push_back(k == q[j].second || i + 1 < N); } for (size_t k = x[j].size(); k-- > 0;) { p.push_back(x[j][k]); in.push_back(true); }
      V c{}; for (auto& v : p) c += v; c = c / float(p.size()); V off = norm(c) * (.012f * j * L); float rot = S.rng.r(-.03f, .03f) * j; for (auto& v : p) { V d = v - c; d = d - norm(d) * (.007f * L); v = c + off + V{d.x - d.y * rot, d.y + d.x * rot, 0}; } slab(S, H, p, in, (.05f + .012f * (i % 2) + .006f * j) * u, .03f * u, slate[(i * 2 + j) % 3], edge, warm); } }
  S.group(); const float R[4] = {.05f, .33f, .56f, .73f}; for (int i = 0; i < N; i++) for (int k = 0; k < 3; k++) { V a = F(an[i], R[k] * ln[i], -.012f), b = F(an[i + 1], R[k] * ln[i + 1], -.012f), c = F(an[i], R[k + 1] * ln[i], -.012f), d = F(an[i + 1], R[k + 1] * ln[i + 1], -.012f); S.tri(fire[k], P(a), P(b), P(d), .004f * u); S.tri(fire[k], P(a), P(d), P(c), .004f * u); }
  S.group(.004f * u); { V a = F(an[0], 0), b = F(an[0] - .035f, .5f, .01f), c = F(an[0] - .01f, 1.04f); S.tube(bone, {P(a), P(b), P(c)}, {.036f * u, .025f * u, .004f * u}, 7); S.ell(bone, P(b), {.042f * u, .034f * u, .034f * u}, H.d, H.e); } // the long bone is its back
  if (big) for (int i = 0; i < 4; i++) { float s = (i + .7f) / 4, a = mix(an[1], an[5], s), q = S.rng.r(.032f, .05f) * u; V c = F(a, mix(.93f, .36f, s) + .03f * (i % 2)); std::vector<V> p; for (int k = 0; k < 5; k++) { float g = a + k * 1.257f + S.rng.r(-.3f, .3f); p.push_back(c + V{std::cos(g), std::sin(g), 0} * (q * (k ? S.rng.r(.5f, .8f) : 1.5f))); } slab(S, H, p, {true, false, false, false, true}, .03f * u, .012f * u, slate[i % 3], edge, warm); } // pieces that have not fallen yet
  S.group(.02f * u); S.horn(bone, H(.03f * u, -.04f * u), H.to(-.1f, -1), H.to(1, -.35f), .3f * u, .04f * u, 7); S.ell(bone, H(.01f * u, .03f * u), {.075f * u, .1f * u, .065f * u}, H.d, H.e);
  float x1 = -H.h; S.group(.008f * u); S.cone(bone, H(0, 0), H(x1, 0), .046f * u, .04f * u); S.ell(bone, H(x1, 0), {.055f * u, .062f * u, .055f * u}, H.d, H.e); wrap(S, H, hide, -.07f * u, x1 * .86f, .05f * u, .045f * u, big ? 11 : 5, .015f * u, .25f); S.group(.01f * u); S.horn(bone, H(x1 - .02f * u, 0), H.to(-1, .1f), H.to(-.4f, 1), .17f * u, .036f * u, 6);
  for (int i = 1; i < N; i++) H.halo(S, P(F(an[i], ln[i] * .4f)), .08f * u, AMBER, .35f);
}

/* ---------- stage ---------- */

// Made to be looked at from the back row: leaf over plaster, the paper moon for a guard, and two lights that were never meant to meet.
GEAR void stageBlade(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u; auto leafy = [&](int a, int b, float rough, float metal, V own = {}) { Mat m = H.fit(steel(a, b, H.big ? rough : .5f, .005f), .22f); m.metal = H.big ? metal : 1; if (!H.big) m = lit(m, own, 0, 5, .07f); return S.mat(m); }; // in the hand the blue lights would turn gold to tin, so it brings a little of its own
  int gilt = leafy(0xf2b548, 0x94590f, .32f, .8f, rgb(0xff9a1e)), silver = leafy(0xd9d2c6, 0x7f776c, .36f, .7f), plaster = S.mat(H.fit(skin(0xe2d8c4, 0x9a8b72, GROUND, .004f, 5, .8f))), mask = S.mat(H.fit(skin(0xece6d8, 0xb5ab98, CHITIN, .002f, 3, .38f))), dark = S.mat(skin(0x0a0708, 0x040303, SMOOTH, 0, 1, .9f)), red = S.mat(H.fit(skin(0xa02018, 0x4a0c0a, CLOTH, .004f, 3, .6f, .7f))), burnt = S.mat(H.fit(skin(0x1c1210, 0x080505, CLOTH, .006f, 4, .9f, .4f))), rose = S.mat(eyeMat(ROSE, 5)), teal = S.mat(eyeMat(TEAL, 4));
  auto chip = [&](V c, float r) { for (int i = 0; i < 3; i++) S.cut(c + (H.d * S.rng.r(-1, 1) + H.e * S.rng.r(-1, 1)) * (r * .9f), {r * S.rng.r(.5f, 1.1f), r * S.rng.r(.35f, .8f), .02f * u}, H.d * S.rng.r(-1, 1) + H.e, H.n); }; // where the leaf has come off
  auto star = [&](V c, V right, V up, V out, float r) { for (int i = 0; i < 10; i++) { auto at = [&](int k) { float a = PI / 2 + k * PI / 5; return c + (right * std::cos(a) + up * std::sin(a)) * (k % 2 ? r * .42f : r); }; S.tri(gilt, c + out * (r * .22f), at(i), at(i + 1), .0035f * u); } };
  std::vector<std::vector<V>> row, under; const float T[9][2] = {{0, .5f}, {.1f, .58f}, {.24f, .82f}, {.4f, 1}, {.55f, .98f}, {.7f, .8f}, {.84f, .5f}, {.94f, .22f}, {1, .002f}}; for (auto& q : T) { float y = q[1] * w, x = q[0] * L, z = std::min(1.f, q[1] * 3); row.push_back({{x, -y, 0}, {x, -y * .7f, .024f * u * z}, {x, 0, .05f * u * z}, {x, y * .7f, .024f * u * z}, {x, y, 0}}); under.push_back({{x, -y * .9f, 0}, {x, 0, .033f * u * z}, {x, y * .9f, 0}}); }
  S.group(0, .002f * u); loft(S, H, row, .005f * u, [&](int, int k, V) { return k == 1 || k == 2 ? silver : gilt; }); if (H.big) { for (int i = 0; i < 7; i++) { float t = S.rng.r(.12f, .8f), y = S.rng.r(-.72f, .72f) * w; chip(H(L * t, y, .03f * u), S.rng.r(.01f, .024f) * u); } S.group(); loft(S, H, under, .004f * u, [&](int, int, V) { return plaster; }); }
  S.group(); for (int i = 0; i + 1 < 9; i++) { S.cone(rose, H(row[i][0].x, row[i][0].y), H(row[i + 1][0].x, row[i + 1][0].y), .007f * u, .007f * u); S.cone(teal, H(row[i][4].x, row[i][4].y), H(row[i + 1][4].x, row[i + 1][4].y), .007f * u, .007f * u); }
  if (H.big) for (int i = 0; i < 3; i++) star(H(L * (.3f + .2f * i), 0, .052f * u), H.e, H.d, H.n, (.05f - .011f * i) * u); // painted stars up the middle of it
  const int K = 18; auto M = [&](float t, float k) { float a = (t - .5f) * 4.5f, wide = .085f * std::pow(std::max(0.f, std::sin(t * PI)), .9f); return H((.21f - std::cos(a) * (.25f + k * wide)) * u, std::sin(a) * (.29f + k * wide) * u, (.03f - .012f * std::fabs(k)) * u); }; // the paper moon: a flat sickle with a raised rim
  std::vector<std::vector<V>> moon; for (int i = 0; i <= K; i++) { std::vector<V> r; for (float k : {-1.f, 0.f, 1.f}) { V q = M(i / float(K), k) - H.at; r.push_back({dot(q, H.d), dot(q, H.e), dot(q, H.n)}); } moon.push_back(r); } S.group(0, .002f * u); loft(S, H, moon, .006f * u, [&](int, int, V) { return gilt; });
  if (H.big) { for (int i = 0; i < 8; i++) chip(M(S.rng.r(.12f, .88f), S.rng.r(-.9f, .9f)) + H.n * (.004f * u), S.rng.r(.014f, .03f) * u); for (auto& r : moon) for (auto& q : r) q.z -= .012f * u; S.group(); loft(S, H, moon, .005f * u, [&](int, int, V) { return plaster; }); }
  S.group(.003f * u); for (int k : {-1, 1}) for (int i = 0; i < K; i++) S.cone(gilt, M(i / float(K), k), M((i + 1) / float(K), k), .012f * u, .012f * u);
  { S.group(); V o = M(.03f, 0), c = o - V{0, .17f * u, 0}; S.cone(red, o, c, .003f * u, .003f * u); star(c, norm(cross({0, 1, 0}, H.eye)), {0, 1, 0}, H.eye, .062f * u); } // and a star on a thread
  float x1 = -.06f * u - H.h; S.group(.006f * u); S.cone(red, H(-.04f * u, 0), H(x1, 0), .036f * u, .034f * u); for (int i = 0; i < 2; i++) wind(S, H, gilt, -.05f * u, x1, .038f * u, .036f * u, 3.2f, .014f * u, i * PI); S.ring(gilt, H(x1, 0), H.d, .042f * u, .016f * u);
  V c = H(x1 - .15f * u, 0); S.group(.02f * u, .006f * u); S.ell(mask, c, {.16f * u, .118f * u, .06f * u}, H.d, H.e); S.ell(mask, c - H.d * (.01f * u) + H.n * (.05f * u), {.055f * u, .015f * u, .024f * u}, H.d, H.e); for (int k : {1, -1}) S.cut(c + H.to(.035f, .05f * k, .05f) * u, {.02f * u, .034f * u, .06f * u}, H.to(1, .25f * k), H.e); S.group(); S.ell(dark, c, {.13f * u, .09f * u, .03f * u}, H.d, H.e);
  if (H.big) { V a; for (int i = 0; i < 6; i++) { float x = .05f + .019f * i, y = .06f + .006f * i + (i % 2 ? .009f : -.006f); V b = c + H.to(x, y, .06f * std::sqrt(std::max(0.f, 1 - x * x / .0256f - y * y / .0139f)) + .001f) * u; if (i) S.cone(dark, a, b, .0032f * u, .0026f * u); a = b; } } // it has been dropped once
  S.group(); for (int k = 0; k < 2; k++) { std::vector<std::pair<V, V>> p; V q = H(-.05f * u, .02f * u); const int R = H.big ? 28 : 14; for (int i = 0; i <= R; i++) { float t = i / float(R), g = t * 6 + k * 2; V way = V{k ? -.45f : .75f, -.7f, 0} + V{std::sin(g) * .6f, std::cos(g) * .5f, std::cos(g * 1.3f) * .5f}, side = norm(V{.5f, .8f, 0} * std::cos(g * .8f) + V{0, .2f, 1} * std::sin(g * .8f)) * (.035f * u * (i == R ? .3f : 1)); p.push_back({q - side * S.rng.r(t > .6f ? .55f : .97f, 1.03f), q + side * S.rng.r(t > .6f ? .55f : .97f, 1.03f)}); q += way * (.72f / R * u); } ribbon(S, p, .0035f * u, [&](int i) { return i > R * .6f ? burnt : red; }); }
  H.halo(S, H(L * .5f, -w), .1f * u, ROSE, .5f); H.halo(S, H(L * .5f, w), .1f * u, TEAL, .4f);
}

/* ---------- other ---------- */

// The hunter's own plain dagger, or what its shadow carries in its place.
GEAR void other(Sculpt& S, const Hold& H) {
  const float L = H.L, w = H.w, u = H.u;
  Mat nm = H.fit(skin(0x1b1b26, 0x07070c, CHITIN, .004f, 2, H.big ? .26f : .5f), .5f); if (!H.big) nm.metal = 1; // black metal gives nothing back but its rim: in the hand it has to stay dark between all those lights
  int night = S.mat(nm), grip = S.mat(H.fit(skin(0x121118, 0x060609, HIDE, .005f, 4, .5f))), line = S.mat(eyeMat(ICE, 4)), wisp = S.mat(H.fit(lit(skin(0x15131f, 0x060509, CHITIN, .003f, 2, .3f), VIOLET, 0, 5, .01f, .5f)));
  std::vector<std::vector<V>> row; const int N = 9; auto at = [&](float t) { return V{L * t, .1f * t * t * L, 0}; }; auto wd = [&](float t) { return w * (t < .72f ? 1 - .12f * t : (1 - t) * 3.26f); }; for (int i = 0; i <= N; i++) { float t = i / float(N), y = std::max(.001f * u, wd(t)); V c = at(t); row.push_back({c - V{0, y, 0}, c + V{0, -y * .35f, y * .42f}, c + V{0, y * .2f, y * .42f}, c + V{0, y, 0}}); }
  S.group(); loft(S, H, row, .004f * u, [&](int, int, V) { return night; }); for (int i = 0; i < N; i++) S.cone(line, H(row[i][3].x, row[i][3].y), H(row[i + 1][3].x, row[i + 1][3].y), .004f * u, .004f * u); S.cone(line, H(row[N - 2][0].x, row[N - 2][0].y), H(row[N][0].x, row[N][0].y), .003f * u, .003f * u);
  S.group(.004f * u); for (int i = 0; i < (H.big ? 17 : 9); i++) { float t = (i + S.rng.u()) / (H.big ? 17.f : 9.f) * .96f, l = S.rng.r(.14f, .36f) * u * (1 - .3f * t); V c = at(t), a = H(c.x, c.y - wd(t) * .75f), b = a + H.to(-.3f, -.26f, S.rng.r(-.1f, .1f)) * l, e = b + H.to(-.42f, S.rng.r(-.16f, .1f), S.rng.r(-.1f, .1f)) * l, g = e + H.to(-.3f, S.rng.r(-.36f, .02f)) * l; S.tube(wisp, {a, b, e, g}, {.03f * u, .022f * u, .011f * u, .0015f * u}, 6, .5f, H.n); } // its back comes off in flames of shadow
  S.group(.01f * u); S.cone(grip, H(0, 0), H(-H.h, 0), w * .46f, w * .42f); S.ell(night, H(-H.h - .02f * u, 0), {w * .72f, w * .72f, w * .72f}); for (int s : {1, -1}) S.horn(night, H(0, 0), H.to(0, s), H.to(.5f, s), .25f * u, w * .45f, 6); S.group(); wrap(S, H, grip, -.03f * u, -H.h * .95f, w * .47f, w * .44f, H.big ? 12 : 5, .009f * u, .2f);
  for (int i = 0; i < 7; i++) { float t = S.rng.r(-.1f, .95f); V p = H(L * t, -w * .6f); S.flame(p, p + (V{0, .7f, 0} - H.d * .6f - H.e * .7f + S.rng.ball() * .5f) * (.4f * u * S.rng.r(.6f, 1.3f)), S.rng.r(.08f, .15f) * u, .05f * u, VIOLET, V{.16f, .05f, .5f}, H.air(H.big ? .9f : 1.3f), 1.6f); }
  if (H.big) for (int i = 0; i < 6; i++) { float t = i / 5.f; V p = H(L * mix(-.22f, .88f, t), w * S.rng.r(-.5f, 2), -.24f * u); S.flame(p, p + (V{0, 1, 0} + S.rng.ball() * .7f) * (.32f * u), .22f * u * S.rng.r(.75f, 1.1f), .13f * u, i % 2 ? VIOLET : V{.12f, .24f, 1}, V{.12f, .04f, .4f}, H.air(.68f), 2.2f); } // and the smoke that hangs round it
}

/* ---------- which is which ---------- */

// How each is shown by itself: `lean` is the way it points on the screen in degrees, `nod` how far towards you, `roll` how far its flat is turned out of the picture, so that light can run along it. L, w and grip are its length, half its width and its handle.
// It is made `size` times as large as that and seen from as many times further away: the lists of what is near in Sculpt::prepare have a fixed margin, and with small things in big lists it would take twice as long to draw.
// Then how the hunter holds it: how much `longer` than his own, how much `fat`ter than the large one, which way `up` its edge is and how many degrees it is `turn`ed about its length from there, and the light it throws on him.
struct Found { const char* key; float size, lean, roll, nod, side, L, w, grip; V rimA, rimB; float longer, fat, up, turn; V light; };
GEAR const Found* named(const std::string& key) {
  static const Found all[] = {
    {"needle", 3, 212, 12, 0, 1, 1.2f, .15f, .34f, RIM_THORN, {.8f, 1, 1.9f}, 1.15f, 1, -1, 0, VENOM * 1.6f}, {"foil", 3, 52, 20, 22, 1, 1.3f, .055f, .34f, RIM_STORM, {.75f, 1, 2.3f}, 1.18f, 1.15f, 1, 0, VOLT * 1.5f},
    {"eelglass", 3, 58, 14, 0, 1, 1.1f, .2f, .36f, RIM_TIDE, {.8f, .8f, 2}, 1.3f, .8f, 1, 0, COLD * 2}, {"thorn", 2, 60, 0, 6, 1, 1.15f, .16f, .36f, RIM_THORN, {1.9f, .6f, .5f}, 1.2f, 1, 1, 0, SAP * 4},
    {"shard", 3, 76, 10, 0, -1, 1.05f, .38f, .3f, RIM_STONE, {.7f, 1, 2.1f}, 1.2f, .75f, -1, 0, AMBER * 1.8f}, {"stage", 3, 62, 14, 0, 1, 1.0f, .14f, .26f, {3.4f, 1.9f, .7f}, {1.2f, .8f, 1.8f}, 1.1f, .95f, 1, 0, ROSE * 2}, {"other", 3, 50, 18, 0, 1, 1.1f, .1f, .32f, {1.2f, .8f, 4.2f}, {.6f, 1.1f, 3.4f}, 1.08f, 1.15f, 1, -25, VIOLET * 2.4f}};
  for (auto& q : all) if (key == q.key) return &q; return nullptr;
}
// Puts a blade where it is held: `at` is where it leaves the guard, `edge` the way it cuts. What comes after it in the figure stays as it was.
GEAR void heldBlade(Sculpt& S, const std::string& key, V at, V dir, V edge, float L, float w, float grip = .13f, V eye = {0, 0, -1}, bool big = false) {
  Hold H; H.at = at; H.eye = eye; H.d = norm(dir); H.e = norm(edge - H.d * dot(edge, H.d)); H.n = cross(H.d, H.e); if (H.n.z > 0) H.n = -H.n; H.L = L; H.w = w; H.h = grip; H.u = L / 1.2f; H.big = big; Rng keep = S.rng; S.rng = Rng(uint32_t(key[0]) * 31 + key[1]);
  (key == "needle" ? needle : key == "foil" ? foil : key == "eelglass" ? eelglass : key == "thorn" ? thorn : key == "shard" ? shard : key == "stage" ? stageBlade : other)(S, H); S.rng = keep;
}
// In the hunter's hand, where his own would be, with its light on his arm and coat.
GEAR void inHand(Sculpt& S, Shot& sh, V at, V dir, V edge, float own) {
  const Found* q = named(sh.held); if (!q) return; const float D = PI / 180, L = own * q->longer, y = sh.yaw * D, p = sh.pitch * D; V eye{std::cos(p) * std::sin(y), std::sin(p), -std::cos(p) * std::cos(y)}, d = norm(dir), e = norm(edge - d * dot(edge, d));
  heldBlade(S, sh.held, at, d, (e * std::cos(q->turn * D) + cross(d, e) * std::sin(q->turn * D)) * q->up, L, L * q->w / q->L * q->fat, .13f, eye);
  sh.lamps.push_back({{0, 1, 0}, q->light * 7, .05f, at + d * (L * .45f) + V{0, .06f, 0} + eye * .12f, .28f});
}
// How far a figure reaches, without the work of making it ready to be drawn: enough to point a camera at it.
GEAR void extent(Sculpt& S) { for (auto& q : S.prims) if (!q.cut) { V a, b; S.box3(q, a, b); S.lo = {std::min(S.lo.x, a.x), std::min(S.lo.y, a.y), std::min(S.lo.z, a.z)}; S.hi = {std::max(S.hi.x, b.x), std::max(S.hi.y, b.y), std::max(S.hi.z, b.z)}; } V pad{.09f, .09f, .09f}; S.lo = S.lo - pad; S.hi = S.hi + pad; }
// By itself, as you find it.
GEAR void found(Sculpt& S, Shot& sh, const Found& q) {
  const float D = PI / 180; sh.yaw = sh.pitch = 0; sh.dist *= q.size; sh.margin = sh.foot = .08f; sh.rimA = q.rimA; sh.rimB = q.rimB; sh.key = {1.6f, 1.6f, 1.75f};
  V right{-1, 0, 0}, up{0, 1, 0}, near{0, 0, -1}, d = norm((right * std::cos(q.lean * D) + up * std::sin(q.lean * D)) * std::cos(q.nod * D) + near * std::sin(q.nod * D)), e = norm(cross(near, d)) * q.side;
  heldBlade(S, q.key, up, d, e * std::cos(q.roll * D) + cross(d, e) * std::sin(q.roll * D), q.L * q.size, q.w * q.size, q.grip * q.size, near, true);
}
} // namespace blades

using blades::heldBlade;
// The large picture of a blade, if that is what `key` names.
GEAR bool gearBlade(Sculpt& S, Shot& sh, const std::string& key) { const blades::Found* q = blades::named(key); if (q) blades::found(S, sh, *q); return q; }
#undef GEAR
