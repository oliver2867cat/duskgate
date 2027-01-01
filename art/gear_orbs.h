// Five orbs, one for each element: the shadow that carries one strikes with it.
// Each is modelled round its own middle, x to the right, y up and z towards you, about two and a half units high.
#pragma once
#include "parts.h"

namespace orbs {
const float D = PI / 180;

/* ---------- shared parts ---------- */

inline void lamp(Shot& sh, V at, V col, float reach, float soft = .05f) { sh.lamps.push_back({{0, 1, 0}, col, soft, at, reach}); }
// They hang in the dark with no floor to throw light back at them: a last light from below and behind keeps their lower edge off the ground they are shown on.
inline void under(Shot& sh, V col, float x = .1f) { sh.lamps.push_back({norm(V{x, -.8f, -.62f}), col, .05f}); }
// Blown up k times and leant to the left by `roll`: the tracer feels its way through a skin of fixed depth round everything, so a bigger figure is quicker to draw.
// `up` lifts it first: the grain of a material belongs to the world and not to the thing, so this is how the pearl turns its best side to you.
inline void pose(Sculpt& S, Shot& sh, float k, float roll = 0, float up = 0) {
  const float c = std::cos(roll * D), s = std::sin(roll * D); auto t = [&](V p) { return V{p.x * c - p.y * s, p.x * s + p.y * c, p.z}; }; auto to = [&](V p) { return (t(p) + V{0, up, 0}) * k; };
  for (auto& q : S.prims) { const bool solid = q.k == ELL || q.k == BOX; q.a = to(q.a); q.b = solid ? q.b * k : to(q.b); q.c = to(q.c); q.X = t(q.X); q.Y = t(q.Y); q.Z = t(q.Z); q.r1 *= k; q.r2 *= k; q.p1 *= k; q.ba = q.b - q.a; q.l2 = std::max(dot2(q.ba), 1e-9f); q.rr = q.r1 - q.r2; q.a2 = q.l2 - q.rr * q.rr; q.il2 = 1 / q.l2; }
  for (auto& b : S.blend) b *= k; for (auto& b : S.cutBlend) b *= k; for (auto& m : S.mats) { m.amp *= k; m.freq /= k; m.veinF /= k; }
  for (auto& g : S.glows) { g.a = to(g.a); g.b = to(g.b); g.r1 *= k; g.r2 *= k; g.power /= k; } for (auto& l : sh.lamps) if (l.reach > 0) { l.at = to(l.at); l.soft *= k; l.reach *= k; }
  sh.low = (sh.low + up) * k; sh.high = (sh.high + up) * k; sh.mid *= k; sh.dist *= k;
}
// Distance to group g as far as it is modelled, and where something thrown from p along d lands on it: this is how vines, cracks and crystals find the surface.
inline float near(const Sculpt& S, int g, V p) {
  float K = S.blend[g], d = 1e3f, ct = 1e3f;
  for (auto& q : S.prims) if (q.group == g) { float e = dist(q, p); if (q.cut) { ct = std::min(ct, e); continue; } float h = K > 0 ? std::max(K - std::fabs(d - e), 0.f) / K : 0; d = std::min(d, e) - h * h * K * .25f; }
  return std::max(d, -ct);
}
inline bool land(const Sculpt& S, int g, V& p, V d, V& n, float most = 4) {
  d = norm(d); float t = 0; for (int i = 0; i < 90 && t < most; i++) { float e = near(S, g, p + d * t); if (e < .002f) { p = p + d * t; const float h = .012f; n = norm(V{near(S, g, p + V{h, 0, 0}) - near(S, g, p - V{h, 0, 0}), near(S, g, p + V{0, h, 0}) - near(S, g, p - V{0, h, 0}), near(S, g, p + V{0, 0, h}) - near(S, g, p - V{0, 0, h})}); return true; } t += std::max(e * .9f, .003f); }
  return false;
}
inline int now(const Sculpt& S) { return int(S.blend.size()) - 1; }
// A spark from a to b: broken in the middle, then each half again, with forks that let go of it.
inline void leap(Sculpt& S, int m, V a, V b, float jag, float th, int deep, float fork = .4f) {
  if (!deep) { S.cone(m, a, b, th, th); return; } V c = mix(a, b, .5f) + S.rng.ball() * (jag * len(b - a)); leap(S, m, a, c, jag, th, deep - 1, fork); leap(S, m, c, b, jag, th, deep - 1, fork);
  if (deep > 1 && S.rng.u() < fork) leap(S, m, c, c + (norm(b - a) + S.rng.ball() * 1.3f) * (len(b - a) * .6f), jag * 1.2f, th * .6f, deep - 1, fork * .6f);
}
// A link of chain lying along d with its flat towards n; with a gap it is one that gave way.
inline void link(Sculpt& S, int m, V c, V d, V n, float L, float w, float r, float gap = 0) {
  d = norm(d); n = norm(n - d * dot(n, d)); V s = cross(n, d); const int N = 14; auto at = [&](float a) { return c + d * ((std::cos(a) > 0 ? 1.f : -1.f) * (L - w) + std::cos(a) * w) + s * (std::sin(a) * w) + n * (gap * .12f * std::sin(a * .5f)); };
  for (int i = 0; i < N; i++) S.cone(m, at(mix(gap, 2 * PI, i / float(N))), at(mix(gap, 2 * PI, (i + 1) / float(N))), r, r);
}
// A crystal: a shaft of uneven sides, each made of one of the first materials, and a point made of the last. The sides turned away from you are left out.
inline void gem(Sculpt& S, std::initializer_list<int> ms, V a, V d, float L, float w, int n = 5, float th = .004f) {
  const int* m = ms.begin(); const int k = int(ms.size()) - 1; V x, y, p[2][8]; d = norm(d); basis(d, x, y); float s = S.rng.r(0, 6.3f); V tip = a + d * L + (x * S.rng.r(-.3f, .3f) + y * S.rng.r(-.3f, .3f)) * w;
  for (int i = 0; i < n; i++) { float g = s + i * 2 * PI / n + S.rng.r(-.2f, .2f); V o = x * std::cos(g) + y * std::sin(g); p[0][i] = a + o * (w * .8f); p[1][i] = a + d * (L * S.rng.r(.5f, .74f)) + o * (w * S.rng.r(.85f, 1.15f)); }
  for (int i = 0; i < n; i++) { int j = (i + 1) % n, q = m[S.rng.n() % k]; if ((p[1][i] + p[1][j] - a * 2 - d * (2 * dot(p[1][i] - a, d))).z < -.9f * w) continue; S.tri(q, p[0][i], p[0][j], p[1][j], th); S.tri(q, p[0][i], p[1][j], p[1][i], th); S.tri(m[k], p[1][i], p[1][j], tip, th); }
}

/* ---------- flame ---------- */

// A coal somebody was afraid of.
inline void ember(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.75f, 2.f}; sh.rimA = RIM_FLAME; sh.rimB = {.7f, 1, 2.3f}; sh.yaw = 180; sh.pitch = 14; sh.low = -1.27f; sh.high = 1.75f; sh.mid = .1f; under(sh, V{2.2f, .7f, .25f} * 1.5f);
  auto burn = [&](float flat, float veins, float stain) { Mat m = lit(skin(0x5c524c, 0x0d0a09, ROCK, .035f, 3, .9f), EMBER * 4, veins, 4, flat); m.stain = stain; return S.mat(m); };
  int iron = S.mat(steel(0x3a3a42, 0x22140c, .38f, .009f)), rust = S.mat(skin(0x6a3a22, 0x23140d, METAL, .012f, 5, .7f)), red = S.mat(lit(steel(0x3e3d45, 0x1a1411, .4f, .009f), EMBER * 1.5f, 0, 5, 0, 1)), coal[3] = {burn(.9f, 2, .5f), burn(.3f, 1.6f, .9f), burn(.06f, 1.3f, .9f)}, core = S.mat(eyeMat(rgb(0xffd890), 10)), spark[3] = {S.mat(eyeMat(rgb(0xffd080), 12)), S.mat(eyeMat(HOT, 8)), S.mat(eyeMat(EMBER, 6))};
  const V ax = norm(V{.16f, 1, -.02f}), F = norm(V{0, 0, 1} - ax * ax.z), R = cross(ax, F); auto on = [&](float lon, float lat, float r = 1) { lon *= D; lat *= D; return ((F * std::cos(lon) + R * std::sin(lon)) * std::cos(lat) + ax * std::sin(lat)) * r; };
  S.group(); S.ell(core, {}, {.43f, .43f, .43f});
  S.group(.008f); const V open = norm(V{.06f, .16f, 1}); for (int i = 0; i < 60; i++) { float y = 1 - (i + .5f) / 30, g = i * 2.39996f, r = std::sqrt(1 - y * y); V d = norm(V{std::cos(g) * r, y, std::sin(g) * r} + S.rng.ball() * .25f); float q = dot(d, open), s = S.rng.r(.1f, .19f) * (1 - .6f * smooth(.7f, .97f, q)); S.box(coal[q > .8f ? 0 : q > .45f ? 1 : 2], d * S.rng.r(.46f, .55f), {s, s * S.rng.r(.6f, 1), s * S.rng.r(.6f, 1)}, s * .1f, d + S.rng.ball() * .7f, S.rng.ball()); } // broken open towards you
  S.group(.02f); for (int i = 0; i < 8; i++) { bool given = i == 0; float lon = 22.5f + 45 * i; auto p = [&](float t) { float lat = mix(-76, 76, t), k = given ? std::exp(-(lat - 8) * (lat - 8) / 500) : 0; return on(lon + 6 * k, lat, 1 + .1f * k); }; auto h = [&](float t) { return given ? std::exp(-std::pow((t - .52f) * 5.5f, 2.f)) : 0; }; for (int j = 0; j < 14; j++) { float t0 = j / 14.f, t1 = (j + 1) / 14.f; V a = p(t0), c = p(t1); S.cone(given ? red : iron, a, c, .092f, .092f, h(t0), h(t1), .6f, a + c); } } // one of the bars has begun to give
  const float band = -7; for (int i = 0; i < 40; i++) S.cone(iron, on(i * 9.f, band, 1.03f), on(i * 9.f + 9, band, 1.03f), .11f, .11f, 0, 1, .4f, on(i * 9.f + 4.5f, 0));
  S.group(.004f); for (int i = 0; i < 8; i++) { V n = on(22.5f + 45 * i, band); S.ell(iron, n * 1.085f, {.045f, .045f, .035f}, ax, n); }
  S.group(.03f); for (int s : {1, -1}) { S.ell(iron, ax * (.95f * s), {.34f, .1f, .34f}, R, ax); S.ell(iron, ax * (1.06f * s), {.14f, .1f, .14f}, R, ax); }
  S.group(.01f); S.ring(iron, ax * 1.37f, norm(V{-.3f, .05f, 1}), .23f, .066f);
  const V path[7] = {{.38f, 1.44f, .02f}, {.66f, 1.34f, .1f}, {.9f, 1.15f, .14f}, {1.08f, .91f, .15f}, {1.2f, .63f, .13f}, {1.25f, .34f, .1f}, {1.25f, .05f, .1f}}; for (int i = 0; i < 6; i++) link(S, i % 3 == 1 ? rust : iron, (path[i] + path[i + 1]) * .5f, path[i + 1] - path[i], i % 2 ? V{.25f, .1f, 1} : V{1, .6f, -.3f}, .19f, .105f, .038f, i == 5 ? 1.2f : 0);
  { V n = on(4, -20), c = on(4, -33, 1.14f); S.group(.008f, .004f); S.box(iron, c, {.16f, .15f, .055f}, .022f, R, ax); S.ring(iron, c + ax * .17f, n, .092f, .028f); S.group(); S.ell(spark[1], c + n * .055f + ax * .025f, {.026f, .026f, .012f}, R, ax); S.cone(spark[1], c + n * .05f, c + n * .05f - ax * .07f, .012f, .018f); }
  S.group(); for (int i = 0; i < 60; i++) { // sparks: each has been carried some way along a draught that rises out of the cage and leans to the left
    const float g = S.rng.r(0, 6.3f), ph = S.rng.r(0, 6.3f), q = std::pow(S.rng.u(), .8f), lean = S.rng.r(.1f, .8f), lift = S.rng.r(.7f, 1.15f); auto at = [&](float s) { return V{std::cos(g) * (.34f + .5f * s) - lean * s * s + .1f * std::sin(s * 7 + ph), .5f + lift * s * (1 - .2f * s) + .06f * std::cos(s * 9 + ph), std::sin(g) * (.34f + .5f * s) + .2f} + V{-.5f, -.35f, 0} * (i % 4 ? 0.f : 1.f); };
    V p = at(q); float r = mix(.0085f, .0032f, q) * S.rng.r(.6f, 1.6f); S.cone(spark[q < .3f ? 0 : q < .65f ? 1 : 2], p, at(q + .002f + .075f * std::pow(S.rng.u(), 2.5f)), r, r * .3f); }
  for (int i = 0; i < 6; i++) { float g = i * 1.05f + .3f; V a{.3f * std::cos(g), .3f + .06f * (i % 2), .3f * std::sin(g) + .05f}; S.flame(a, {a.x * .5f + .02f, .8f + .16f * (i % 3), a.z * .5f}, .14f, .015f, HOT * 1.5f, EMBER, 1.7f, 1.3f); } // it still burns
  S.halo({0, .05f, .1f}, .45f, EMBER, .35f); for (V d : {V{.74f, 0, .1f}, V{-.74f, 0, .1f}, V{0, .74f, .1f}, V{0, -.74f, .1f}, V{0, .1f, -.76f}}) lamp(sh, d, rgb(0xff8a30) * 7, .2f, .1f);
  pose(S, sh, 4);
}

/* ---------- thorn ---------- */

// A heart as it is in a body, grown out of brambles. It has not stopped.
inline void heart(Sculpt& S, Shot& sh) {
  sh.key = {1.5f, 1.6f, 1.6f}; sh.rimA = RIM_THORN; sh.rimB = {.8f, 1.1f, 2.3f}; sh.yaw = 180; sh.pitch = 5; sh.low = -1.4f; sh.high = 1.4f; sh.mid = .08f; under(sh, V{.35f, 1.3f, .3f}); const V GREEN{.5f, 1, .12f};
  Mat gl = lit(skin(0x24440f, 0x0c1c06, HIDE, .014f, 3, .34f), GREEN, 1.1f, 3.4f, .09f, 1.15f); gl.stain = .7f;
  int bark = S.mat(skin(0x44342a, 0x17100c, BARK, .012f, 1.5f, .68f)), pale = S.mat(skin(0x624b38, 0x211711, BARK, .01f, 1.7f, .62f)), thorn = S.mat(skin(0x8a6048, 0x24120d, BONE, .002f, 2, .33f)), sap = S.mat(eyeMat(GREEN, 2.6f)), core = S.mat(gl);
  Sculpt B; B.group(.25f); B.cone(0, {-.1f, 0, 0}, {.44f, -.9f, .1f}, .82f, .26f); B.ell(0, {-.62f, .2f, .02f}, {.36f, .46f, .44f}); B.ell(0, {.54f, .2f, -.05f}, {.38f, .38f, .42f});
  const V top{-.06f, .5f, 0}, tip{.49f, -1.14f, .1f}, ax = norm(tip - top), F = norm(V{0, 0, 1} - ax * ax.z), R = cross(ax, F);
  auto on = [&](float a, float t, float lift) { V n, d = norm(F * std::cos(a) + R * std::sin(a) + (t > .85f ? ax * ((t - .85f) * 4) : V{})), c = mix(top, tip, t * .88f), p = c + d * 2; land(B, 0, p, -d, n); return p + n * lift; };
  struct Bit { V a, b; float ra, rb; }; std::vector<Bit> fine;
  struct Vine { std::vector<V> p; std::vector<float> r; int spikes; }; std::vector<Vine> all; auto grow = [&](int m, const std::vector<V>& p, const std::vector<float>& r, int seg, int spikes) { S.tube(m, p, r, seg); all.push_back({p, r, spikes}); };
  S.group(.2f); const int pulp = now(S); S.cone(core, {-.12f, .2f, 0}, {.06f, -.16f, .03f}, .54f, .5f, .15f, 1); S.cone(core, {.06f, -.16f, .03f}, {.38f, -.78f, .08f}, .5f, .14f, 1, .3f); S.ell(core, {-.5f, .24f, .02f}, {.26f, .32f, .3f}); S.ell(core, {.46f, .22f, -.04f}, {.26f, .26f, .3f}); // the heart itself is a pulp with light in it, strongest where it beats
  auto vein = [&](auto& self, V p, V d, float L, float r, int deep) -> void { const int n = 5; for (int i = 0; i < n; i++) { V q = p + d * (L / n), m; V a = q + V{0, 0, .9f}; if (!land(S, pulp, a, {0, 0, -1}, m, 1.6f)) return; if (deep < 9) fine.push_back({p, a, r * (1 - .7f * i / n), r * (1 - .7f * (i + 1) / n)}); p = a; d = norm(d + S.rng.ball() * .55f * V{1, 1, 0}); if (deep && S.rng.u() < .45f) self(self, p, norm(d + S.rng.ball() * 1.2f * V{1, 1, 0}), L * .5f, r * .6f, deep - 1); } };
  for (int i = 0; i < 9; i++) { float a = S.rng.r(-.5f, .5f), b = S.rng.r(.1f, .55f); V q{a, b, .9f}, m; if (land(S, pulp, q, {0, 0, -1}, m, 1.6f)) vein(vein, q, norm(V{.35f + S.rng.r(-.6f, .6f), -1, 0}), S.rng.r(.5f, 1.f), .022f, 2); } S.group(); for (auto& f : fine) S.cone(bark, f.a, f.b, f.ra, f.rb); // dark veins on it
  S.group(.02f); for (int i = 0; i < 12; i++) { // they run down to the point the way the fibres of the muscle do; where two of them part, the light comes through
    float a0 = i * 2 * PI / 12, ph = i * PI + S.rng.r(-.8f, .8f), amp = S.rng.r(.16f, .3f), w = S.rng.r(.048f, .085f); std::vector<V> p; std::vector<float> r; for (int j = 0; j <= 12; j++) { float t = mix(-.12f, 1, j / 12.f); p.push_back(on(a0 - 2.3f * t + amp * std::sin(t * 8 + ph) * (1 - t * .6f), t, .04f * std::sin(t * 8 + ph * 2) - .03f)); r.push_back(mix(w, std::min(w, .045f), t) * (1 + .15f * std::sin(t * 17 + ph))); } V e = p.back(); p.push_back(e + V{.03f, -.12f, 0} + S.rng.ball() * .05f); r.push_back(.012f); grow(i % 3 == 1 ? pale : bark, p, r, 16, 2); }
  auto creep = [&](int m, std::vector<V> q, float r0, float r1, int spikes) { std::vector<V> p; std::vector<float> r; const int N = 9; for (int j = 0; j <= N; j++) { float t = j / float(N); V c = Sculpt::curve(q, t); p.push_back(on(c.x, c.y, c.z)); r.push_back(mix(r0, r1, t)); } grow(m, p, r, 14, spikes); }; // a vine over the others, laid like the arteries that feed it
  creep(pale, {{.9f, -.02f, .0f}, {.35f, .14f, .06f}, {-.1f, .32f, .07f}, {-.25f, .55f, .06f}, {-.5f, .8f, .05f}, {-.6f, 1, .02f}}, .09f, .04f, 9); creep(pale, {{-.05f, .3f, .07f}, {-.6f, .42f, .06f}, {-.95f, .66f, .04f}, {-1.3f, .8f, .02f}}, .055f, .02f, 5); creep(pale, {{.25f, .18f, .07f}, {.75f, .36f, .06f}, {.9f, .6f, .05f}, {.6f, .86f, .03f}}, .055f, .02f, 5);
  auto pipe = [&](const std::vector<V>& p, float R0, float R1, int n, float w, float twist, int spikes) { // a vessel: vines wound round a hollow with light in it
    for (int i = 0; i < n; i++) { std::vector<V> q; std::vector<float> r; const int N = 10; for (int j = 0; j <= N; j++) { float t = j / float(N), a = i * 2 * PI / n + twist * t, rr = mix(R0, R1, t); V c = Sculpt::curve(p, t), d = norm(Sculpt::curve(p, std::min(1.f, t + .03f)) - Sculpt::curve(p, std::max(0.f, t - .03f))), x = norm(cross(d, {.2f, .1f, 1})), y = cross(d, x); q.push_back(c + (x * std::cos(a) + y * std::sin(a)) * rr + d * (j == N ? S.rng.r(-.03f, .05f) : 0)); r.push_back(w * S.rng.r(.85f, 1.15f)); } grow(i % 3 ? bark : pale, q, r, 13, spikes); }
    S.group(); for (int i = 0; i < 8; i++) { float a = i / 8.f, b = (i + 1) / 8.f; S.cone(sap, Sculpt::curve(p, a), Sculpt::curve(p, std::min(b, .94f)), mix(R0, R1, a) * .8f, mix(R0, R1, b) * .8f); } S.group(.02f); };
  pipe({{.06f, .3f, .05f}, {.0f, .62f, .08f}, {.03f, .86f, .06f}, {.24f, 1.02f, 0}, {.52f, .96f, -.08f}, {.7f, .74f, -.16f}, {.72f, .4f, -.3f}}, .16f, .13f, 6, .066f, 4, 2);
  pipe({{.3f, .2f, .4f}, {.5f, .42f, .42f}, {.78f, .52f, .44f}, {1.08f, .58f, .5f}}, .125f, .115f, 5, .06f, 3, 2); pipe({{-.5f, .3f, .05f}, {-.52f, .62f, .05f}, {-.6f, 1.0f, .12f}}, .14f, .13f, 5, .062f, 3, 2);
  pipe({{.06f, .96f, .05f}, {.0f, 1.08f, .08f}, {-.05f, 1.2f, .13f}}, .06f, .06f, 4, .036f, 2, 1);
  S.group(.004f); const V mid{.05f, -.1f, 0}; for (auto& a : all) for (int i = 0; i < a.spikes; i++) { float t = (i + S.rng.u()) / a.spikes; V c = Sculpt::curve(a.p, t), d = norm(Sculpt::curve(a.p, std::min(1.f, t + .02f)) - Sculpt::curve(a.p, std::max(0.f, t - .02f))), o = c - mid; o = norm(norm(o - d * dot(o, d)) + S.rng.ball() * .6f); float side = smooth(.6f, .1f, std::fabs(o.z)), L = mix(.08f, .27f, side) * S.rng.r(.6f, 1.25f); S.horn(thorn, c + o * (Sculpt::curve(a.r, t) * .7f), o + d * .3f, o * .5f + d * .8f, L, .014f + .11f * L, 4); }
  S.halo({.1f, -.2f, .3f}, .4f, GREEN, .8f); for (V c : {V{-.72f, .1f, .3f}, V{.7f, .1f, .3f}, V{.05f, -.1f, .7f}, V{.3f, -.7f, .34f}, V{-.3f, -.55f, .3f}}) lamp(sh, c, GREEN * 9, .2f, .06f);
  pose(S, sh, 4);
}

/* ---------- stone ---------- */

// Something in the quarry has opened an eye.
inline void quarry(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.65f, 1.7f}; sh.rimA = RIM_STONE; sh.rimB = {.8f, 1.1f, 2.1f}; sh.yaw = 174; sh.pitch = 3; sh.low = -1.2f; sh.high = 1.2f; sh.mid = 0;
  int rock = S.mat(skin(0x4a443f, 0x171412, ROCK, .045f, 1.5f, .8f)), rind = S.mat(skin(0x8a6a48, 0x3a2617, SMOOTH, .012f, 4, .35f)), band = S.mat(lit(skin(0xd2a468, 0x7a4a20, SMOOTH, .006f, 3, .22f), AMBER, 0, 4, .12f)), pupil = S.mat(skin(0x030202, 0x010101, SMOOTH, 0, 1, .7f)), glint = S.mat(eyeMat({.8f, .9f, 1}, 3));
  int stone[3] = {rock}; for (int i : {1, 2}) { Mat m = lit(S.mats[rock], rgb(0xffa030) * 2.2f, i == 1 ? .5f : 1.6f, 2.5f); stone[i] = S.mat(m); } auto which = [&](V p) { p = norm(p); float e = std::min(len(p - V{.86f, .03f, .5f}), len(p - V{-.86f, -.03f, .5f})); return stone[e < .42f ? 2 : e < .72f ? 1 : 0]; }; // where the lids end the rock goes on splitting
  auto amber = [&](int a, int b, int g, float k) { return S.mat(lit(skin(a, b, SMOOTH, .002f, 3, .1f), rgb(g), 0, 4, k)); }; int gold = amber(0xffc860, 0xd88018, 0xffa830, .5f), honey = amber(0xe89428, 0xa85408, 0xff9820, .24f), burnt = amber(0xb86018, 0x6a2c06, 0xff8010, .12f), dusk = amber(0x6a3410, 0x2c1204, 0xff6a08, .03f), pale = S.mat(skin(0xb8a48c, 0x5a4838, SMOOTH, .002f, 3, .15f));
  const float A = .8f, Hu = .5f, Hl = .42f; auto edge = [&](float u, bool up) { float y = (1 - u * u) * (up ? Hu : -Hl) + .05f * u; return V{A * u, y, std::sqrt(std::max(.02f, .94f - A * A * u * u - y * y))}; };
  auto inside = [&](V p, float m) { float u = p.x / (A + m); return p.z > 0 && std::fabs(u) < 1 && p.y < (1 - u * u) * (Hu + m) + .05f * u && p.y > -(1 - u * u) * (Hl + m) + .05f * u; };
  S.group(.05f, .006f); for (int i = 0; i < 110; i++) { float y = 1 - (i + .5f) / 55, g = i * 2.39996f, r = std::sqrt(1 - y * y); V d = norm(V{std::cos(g) * r, y, std::sin(g) * r} + S.rng.ball() * .12f); if (inside(d, .22f)) continue; float s = S.rng.r(.17f, .27f); S.box(which(d), d * .8f, {s, s * S.rng.r(.7f, 1), s * S.rng.r(.7f, 1)}, .025f, d + S.rng.ball() * .5f, S.rng.ball()); if (d.z < -.5f) S.prims.pop_back(); }
  S.ell(rock, {0, 0, -.62f}, {.8f, .8f, .34f}); // nobody sees the back of it, but it must keep the light out
  for (bool up : {true, false}) for (int i = 0; i < 10; i++) { float u = (i - 4.5f) / 4.7f; V p = edge(u, up), q = edge(u + .02f, up), o = norm(V{u * .8f, up ? 1.f : -1.f, 0}); S.box(which(p), p + o * .11f + V{0, 0, up ? .0f : -.06f}, {S.rng.r(.09f, .13f), .1f, S.rng.r(.15f, .2f)}, .02f, q - p + S.rng.ball() * .006f, o + S.rng.ball() * .15f); }
  S.group(.01f); for (bool up : {true, false}) for (int i = 0; i < 24; i++) { V p = edge(i / 12.f - 1, up), q = edge((i + 1) / 12.f - 1, up), in{0, 0, -.1f}; S.cone(rind, p + in, q + in, .05f, .05f); S.cone(band, p * V{.95f, .93f, 1} + in * 1.7f, q * V{.95f, .93f, 1} + in * 1.7f, .045f, .045f); }
  const V c{0, .03f, .42f}; S.group(); struct Ring { float a, L, w; int n, m; }; for (auto& k : {Ring{33, .2f, .045f, 13, 0}, Ring{52, .27f, .055f, 18, 1}, Ring{70, .25f, .058f, 23, 2}, Ring{90, .19f, .05f, 30, 3}}) for (int i = 0; i < k.n; i++) { float a = k.a * D, g = (i + S.rng.r(-.15f, .15f)) * 2 * PI / k.n + k.a; V d{std::sin(a) * std::cos(g), std::sin(a) * std::sin(g), -std::cos(a)}, b = c + d * .58f, w = -d + V{0, 0, .3f} + S.rng.ball() * .12f; if (!inside({b.x, b.y, 1}, .1f)) continue; float l = k.L * S.rng.r(.85f, 1.2f), t = k.w * S.rng.r(.8f, 1.2f); if (k.m == 0) gem(S, {honey, gold, gold}, b, w, l, t); else if (k.m == 1) gem(S, {honey, burnt, gold}, b, w, l, t); else if (k.m == 2) gem(S, {burnt, dusk, honey}, b, w, l, t); else gem(S, {dusk, burnt}, b, w, l, t); }
  for (int s : {-1, 1}) for (int i = 0; i < 15; i++) { float u = s * S.rng.r(.6f, .95f); V p = edge(u, i & 1) * V{.98f, .9f, 1} - V{0, 0, .2f + .14f * S.rng.u()}; gem(S, {pale, i % 3 ? pale : burnt, pale}, p, V{-.5f * s, i & 1 ? -.7f : .7f, .7f} + S.rng.ball() * .4f, S.rng.r(.08f, .16f), S.rng.r(.022f, .038f)); }
  S.group(); S.ell(pupil, {0, .03f, -.14f}, {.25f, .25f, .16f}); S.ell(glint, {-.07f, .12f, .0f}, {.026f, .02f, .01f}, {1, .3f, 0});
  lamp(sh, {0, .03f, .5f}, rgb(0xffa838) * 14, .3f, .06f); lamp(sh, {.46f, .03f, .76f}, AMBER * 5, .2f, .05f); lamp(sh, {-.46f, 0, .76f}, AMBER * 5, .2f, .05f);
  pose(S, sh, 4, 7);
}

/* ---------- storm ---------- */

// Whatever is in there wants out.
inline void egg(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.8f, 2.2f}; sh.rimA = RIM_STORM; sh.rimB = {1, 1.1f, 3}; sh.soft = .3f; sh.yaw = 180; sh.pitch = 6; sh.low = -1.2f; sh.high = 1.26f; sh.mid = 0; under(sh, V{.9f, 1, 2.6f} * 1.3f);
  Mat gl = skin(0x4a4a5c, 0x2c2c38, SMOOTH, .003f, 1.6f, .15f); gl.metal = .88f;
  int glass = S.mat(gl), bolt = S.mat(lit(skin(0, 0, SMOOTH, 0, 1), SPARK * 8, 0, 5, 0, 1)), deep = S.mat(lit(skin(0x6a4a10, 0x2a1a06, SMOOTH, 0, 1, .5f), rgb(0xffa818) * 1.2f, 0, 5, 0, 1)), arc = S.mat(eyeMat(SPARK, 4.5f));
  std::vector<V> ax; std::vector<float> rad; for (int i = 0; i <= 7; i++) { float s = .808f * i / 7; ax.push_back({0, s - .2f, 0}); rad.push_back(.8f * std::sqrt(1 - s * s / 1.05f)); }
  S.group(0, .012f); const int shell = now(S); for (int i = 0; i < 7; i++) S.cone(glass, ax[i], ax[i + 1], rad[i], rad[i + 1]);
  auto on = [&](float a, float h, V* out = nullptr) { V d{std::sin(a), 0, std::cos(a)}, p = V{0, h, 0} + d * 2, n; if (!land(S, shell, p, -d, n)) p = {0, h, 0}, n = {0, 1, 0}; if (out) *out = n; return p; };
  struct Seg { V a, b, n; float w, lit, x, y; }; std::vector<Seg> seg;
  std::function<void(float, float, float, float, float, float, int)> crack = [&](float a, float h, float way, float L, float w, float lit, int deep) { // it runs on in zigzags, and lets go of thinner ones
    float side = S.rng.u() < .5f ? 1 : -1; int n = std::max(2, int(L / .13f)); V n0, p = on(a, h, &n0); for (int i = 0; i < n; i++) { float t = (i + .5f) / n, g = way + side * S.rng.r(.3f, .85f), s = L / n * S.rng.r(.7f, 1.35f); side = -side; a += std::cos(g) * s / std::max(.2f, len(V{p.x, 0, p.z})); h = clamp(h + std::sin(g) * s, -.95f, 1.05f); V q = on(a, h, &n0); bool main = w > .05f; float ww = main ? w * std::pow(std::sin(PI * (.05f + .9f * t)), .8f) * S.rng.r(.7f, 1.25f) : w * (1 - .8f * t); seg.push_back({p, q, n0, ww, lit * (main ? 1 : 1 - .75f * t), a, h}); if (deep && S.rng.u() < .75f) crack(a, h, way + side * S.rng.r(.7f, 1.4f), L * S.rng.r(.2f, .45f), std::min(.024f, ww * .5f), lit * S.rng.r(.2f, .8f), deep - 1); p = q; } };
  crack(-1.3f, .5f, -.38f, 2.7f, .1f, 1, 2); crack(-.12f, .25f, 1.2f, .8f, .026f, .8f, 2); crack(.3f, 0, -1.7f, .9f, .026f, .8f, 2);
  struct Knot { V p, n; float e; }; std::vector<Knot> net; const auto big = seg; auto off = [&](V p) { float e = 9; for (auto& q : big) if (q.w > .05f) e = std::min({e, len(q.a - p), len(mix(q.a, q.b, .5f) - p)}); return e; }; // the rest of the shell is crazed: a net of hairlines, close where it broke and wide elsewhere
  for (int i = 0; i < 1500 && net.size() < 120; i++) { V n, p = on(S.rng.r(-1.8f, 1.8f), S.rng.r(-.96f, 1.06f), &n); float e = off(p), gap = .085f + .2f * smooth(.05f, .8f, e); bool room = true; for (auto& q : net) room = room && len(q.p - p) > gap; if (room) net.push_back({p, n, e}); }
  for (size_t i = 0; i < net.size(); i++) for (size_t j = 0; j < i; j++) { const Knot &a = net[i], &b = net[j]; float d = len(a.p - b.p), e = (a.e + b.e) * .5f; if (d > .5f) continue; bool free = true; for (auto& c : net) free = free && std::max(len(c.p - a.p), len(c.p - b.p)) >= d * .999f; if (!free) continue; V n = norm(a.n + b.n), m = mix(a.p, b.p, S.rng.r(.35f, .65f)) + S.rng.ball() * (d * .14f) + n * .3f, k; if (!land(S, shell, m, -n, k, 1)) continue; float w = mix(.015f, .0065f, smooth(0, .6f, e)), l = .5f * std::exp(-e * 7); seg.push_back({a.p, m, norm(a.n + k), w, l, 0, 0}); seg.push_back({m, b.p, norm(b.n + k), w * .8f, l * .8f, 0, 0}); }
  for (auto& q : seg) S.box(0, (q.a + q.b) * .5f, {len(q.b - q.a) * .5f + q.w * .35f, std::max(.045f, q.w * 1.1f), q.w * .5f}, .002f, q.b - q.a, q.n, true);
  S.group(); int k = 0; for (auto& q : seg) { bool main = q.w > .034f; float d = std::max(.03f, q.w * .95f), u = std::pow(q.lit, .45f); if (q.lit > .02f) S.cone(main ? deep : bolt, q.a - q.n * d, q.b - q.n * d, q.w * .5f, q.w * .5f, u, u); if (main) { V m = (q.a + q.b) * .5f + S.rng.ball() * .02f - q.n * (d * .5f); S.cone(bolt, q.a - q.n * (d * .5f), m, .008f, .008f, 1, 1); S.cone(bolt, m, q.b - q.n * (d * .5f), .008f, .008f, 1, 1); if (k++ % 5 == 2) lamp(sh, m + q.n * .03f, VOLT * 8, .07f, .01f); } }
  auto crawl = [&](int m, float a, float h, float da, float dh, int hops, float th) { V n, p = on(a, h, &n); S.halo(p, .04f, VOLT, .7f); for (int i = 0; i < hops; i++) { a += da * S.rng.r(.6f, 1.3f); h += dh * S.rng.r(.6f, 1.3f); V n1, q = on(a, h, &n1), c = mix(p, q, S.rng.r(.35f, .65f)) + norm(n + n1) * (len(q - p) * S.rng.r(.3f, .6f)); leap(S, m, p, c, .22f, th, 3, .4f); leap(S, m, c, q, .22f, th, 3, .4f); p = q; n = n1; } }; // sparks that run over the shell and lift off it between two steps
  crawl(arc, 1.4f, .12f, .1f, -.27f, 2, .0032f); crawl(arc, -1.68f, .36f, .08f, .22f, 2, .003f); crawl(arc, 1.5f, .95f, .06f, -.15f, 2, .0022f); crawl(arc, -.5f, .2f, .45f, .05f, 2, .0024f);
  pose(S, sh, 4, 9);
}

/* ---------- tide ---------- */

// The sea gave it up once, and would like it back.
inline void pearl(Sculpt& S, Shot& sh) {
  sh.key = {1.5f, 1.7f, 2}; sh.rimA = RIM_TIDE; sh.rimB = {.8f, .9f, 2.4f}; sh.soft = .3f; sh.yaw = 180; sh.pitch = 8; sh.low = -1.22f; sh.high = 1.22f; sh.mid = 0; under(sh, V{.3f, 1.3f, 2.4f} * 1.6f);
  Mat mo = lit(skin(0x8c9cb0, 0x6c7c92, SMOOTH, 0, 2, .3f), rgb(0xa4ccff), 0, 1.75f, .4f); mo.stain = .85f; Mat wa = lit(skin(0x103040, 0x04121c, SMOOTH, .003f, 1.2f, .12f, 2.5f), DEEP, 0, 4, 0, .35f); Mat dr = skin(0x3c7c98, 0x1c4a60, SMOOTH, 0, 1, .12f); dr.metal = .7f;
  int moon = S.mat(mo), water = S.mat(wa), foam = S.mat(skin(0xc8e2f0, 0x86b4cc, SMOOTH, 0, 1, .3f)), drop = S.mat(dr);
  S.group(); S.ell(moon, {}, {.6f, .6f, .6f});
  auto at = [](float a, float lat, float R) { a *= D; lat *= D; return V{std::cos(a) * std::cos(lat), std::sin(a) * std::cos(lat), std::sin(lat)} * R; };
  std::vector<V> tips; S.group(.02f); for (int i = 0; i < 7; i++) { // the palm is one sheet of water; towards the crest it parts into fingers that curl in over the pearl
    float z = (i - 3) / 3.f, lat = z * 54, end = 92 - 50 * z * z + S.rng.r(-12, 12), beg = 168 + 26 * z * z + S.rng.r(-8, 8), ph = S.rng.r(0, 6); std::vector<V> p; std::vector<float> r; const int N = 14;
    for (int j = 0; j <= N; j++) { float t = j / float(N), a = mix(beg, 360 + end, t); p.push_back(at(a, lat * (1 + .12f * std::sin(t * 7 + ph)), .84f + .17f * smooth(.55f, .9f, t) - .1f * smooth(.88f, 1, t) + .18f * smooth(.25f, 0, t) + .018f * std::sin(t * 8 + ph))); r.push_back(.01f + .19f * std::pow(std::max(0.f, std::sin(PI * std::pow(t, .8f))), .8f) * (1 - .55f * smooth(.55f, .9f, t))); }
    for (int j = 0; j < 22; j++) { float a = j / 22.f, b = (j + 1) / 22.f; S.cone(water, Sculpt::curve(p, a), Sculpt::curve(p, b), Sculpt::curve(r, a), Sculpt::curve(r, b), smooth(.5f, 1, a) * .9f, smooth(.5f, 1, b) * .9f); } tips.push_back(p[N] + norm(p[N] - p[N - 1]) * .03f); }
  S.group(); for (int i = 0; i < 100; i++) { bool tip = i % 3; float a = S.rng.r(10, 92), u = S.rng.u(), r = .004f + .013f * std::pow(S.rng.u(), 3); V o = S.rng.ball(), q = tip ? tips[i % 7] + o * (.12f + .1f * u) : at(a, S.rng.r(-46, 46), 1.0f + .07f * u) + o * .05f; S.cone(foam, q, q + (o + V{-.6f, .1f, 0}) * (r * S.rng.r(.1f, 1.6f)), r, r * .8f); } // spray, thrown the way the wave runs
  for (int i = 0; i < 16; i++) { float a = S.rng.r(-10, 200), R = S.rng.r(.95f, 1.18f), s = S.rng.r(.012f, .05f); S.ell(drop, at(a, S.rng.r(-20, 40), R), {s, s * 1.15f, s}); }
  S.halo({}, .8f, rgb(0x58b4ea), .25f); lamp(sh, {0, -.72f, .2f}, GLIM * 4, .3f, .02f); lamp(sh, {.72f, 0, .2f}, GLIM * 4, .3f, .02f); lamp(sh, {-.5f, -.5f, .2f}, GLIM * 3, .3f, .02f);
  pose(S, sh, 4, 0, 14.8f);
}
} // namespace orbs

// Draws one of the orbs; false for a key it does not know.
inline bool gearOrb(Sculpt& S, Shot& sh, const std::string& key) {
  static const std::pair<const char*, void (*)(Sculpt&, Shot&)> all[] = {{"g-ember", orbs::ember}, {"g-heart", orbs::heart}, {"g-eye", orbs::quarry}, {"g-egg", orbs::egg}, {"g-pearl", orbs::pearl}};
  for (auto& a : all) if (key == a.first) { a.second(S, sh); return true; }
  return false;
}
