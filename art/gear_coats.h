// Gear that beasts carry and the player takes from them: six coats and seven banners.
// A coat stands as if somebody wore it, with nothing but dark inside; a banner is a short standard. All of them face +x, and each is drawn in a frame of its own
// (low and high in Shot) so that it fills the square. Their keys begin with g-, so that they never meet a creature's.
#pragma once
#include "parts.h"

namespace coats {
const V FIRE = rgb(0xff7a28), TEAL = rgb(0x6ff0d8), COLD = rgb(0xd8ecff), BLOOD = rgb(0xff2a18);

/* ---------- shared parts ---------- */

// Points and directions round an upright oval: 0 is straight ahead (+x), PI / 2 the side at +z.
inline V oval(float a, float rx, float rz, float y = 0) { return {std::cos(a) * rx, y, std::sin(a) * rz}; }
inline V outOf(float a, float rx, float rz) { return norm(V{std::cos(a) / rx, 0, std::sin(a) / rz}); }
// A band round the body: w is half its height, flat how thin it is.
inline void hoop(Sculpt& S, int m, V c, float rx, float rz, float w, float flat = .3f, float a0 = -PI, float a1 = PI, int n = 26) { for (int i = 0; i < n; i++) { float a = mix(a0, a1, float(i) / n), b = mix(a0, a1, (i + 1.f) / n); S.cone(m, c + oval(a, rx, rz), c + oval(b, rx, rz), w, w, 0, 1, flat, outOf((a + b) / 2, rx, rz)); } }
inline void rivets(Sculpt& S, int m, V c, float rx, float rz, float r, int n, float a0, float a1) { for (int i = 0; i < n; i++) { float a = mix(a0, a1, (i + .5f) / n); S.ell(m, c + oval(a, rx, rz), {r * .6f, r, r}, outOf(a, rx, rz)); } }
// Turns of cord round a rod: each turn is a ring set a little askew.
inline void wound(Sculpt& S, int m, V a, V b, float r, float cord, int turns) { V d = norm(b - a); for (int i = 0; i < turns; i++) S.ring(m, mix(a, b, (i + .5f) / turns), d + S.rng.ball() * .12f, r, cord * S.rng.r(.85f, 1.15f)); }
// A strap through points, facing n at each of them.
inline void strap(Sculpt& S, int m, const std::vector<V>& p, const std::vector<V>& n, float w, int seg, float flat = .2f) { for (int i = 0; i < seg; i++) { float a = float(i) / seg, b = float(i + 1) / seg; S.cone(m, Sculpt::curve(p, a), Sculpt::curve(p, b), w, w, a, b, flat, norm(Sculpt::curve(n, (a + b) / 2))); } }

// A point on the path a horn takes (see Sculpt::horn), for what sits along it.
inline V spine(V p, V d1, V d2, float L, float t) { d1 = norm(d1); d2 = norm(d2); for (int i = 0; i < 12; i++) p = p + norm(mix(d1, d2, t * (i + .5f) / 12)) * (L * t / 12); return p; }

// Distance to one group as modelled so far, and where something thrown from p along d lands on it: this is how fur, moss, nails and barnacles find the surface.
inline float near(const Sculpt& S, int g, V p) {
  float K = S.blend[g], d = 1e3f, ct = 1e3f;
  for (auto& q : S.prims) if (q.group == g) { float e = dist(q, p); if (q.cut) { ct = std::min(ct, e); continue; } float h = K > 0 ? std::max(K - std::fabs(d - e), 0.f) / K : 0; d = std::min(d, e) - h * h * K * .25f; }
  return std::max(d, -ct);
}
inline bool land(const Sculpt& S, int g, V& p, V d, V& n, float most = 3) {
  d = norm(d); float t = 0; for (int i = 0; i < 90 && t < most; i++) { float e = near(S, g, p + d * t); if (e < .002f) { p = p + d * t; const float h = .012f; n = norm(V{near(S, g, p + V{h, 0, 0}) - near(S, g, p - V{h, 0, 0}), near(S, g, p + V{0, h, 0}) - near(S, g, p - V{0, h, 0}), near(S, g, p + V{0, 0, h}) - near(S, g, p - V{0, 0, h})}); return true; } t += std::max(e * .8f, .003f); }
  return false;
}
inline int now(const Sculpt& S) { return int(S.blend.size()) - 1; }
inline void lamp(Shot& sh, V at, V col, float reach, float soft = .05f) { sh.lamps.push_back({{0, 1, 0}, col, soft, at, reach}); }

// Cloth hanging from a bar along z: strips side by side that melt into folds, each torn off at a length of its own. The last third is hem.
inline void rag(Sculpt& S, int m, int hem, V c, float half, int n, float L, float torn, float sway, float deep = .035f) {
  float w = half / n * 1.25f; S.group(w * .8f);
  for (int i = 0; i < n; i++) {
    float z = mix(-half, half, (i + .5f) / n), f = std::sin(i * 2.1f + 1) * deep, l = L * (1 - torn * S.rng.u()); std::vector<V> p; std::vector<float> r;
    for (int j = 0; j <= 4; j++) { float t = j / 4.f; p.push_back(c + V{f * smooth(0, .5f, t) + sway * t * t, -l * t, z * (1 - .1f * t) + .03f * t * std::sin(t * 4 + i)}); r.push_back(j == 4 ? w * .12f : w * (1 - .12f * t)); }
    for (int j = 0; j < 8; j++) S.cone(j < 5 ? m : hem, S.curve(p, j / 8.f), S.curve(p, (j + 1) / 8.f), S.curve(r, j / 8.f), S.curve(r, (j + 1) / 8.f), std::max(0.f, (j - 5) / 3.f), std::max(0.f, (j - 4) / 3.f), .34f, {1, 0, 0});
  }
}
// A spark made as a thing that glows by itself: far cheaper than light hung in the air, and sharp.
inline void arc(Sculpt& S, int m, V a, V b, float jag, int seg, float w) { V p = a; for (int i = 1; i <= seg; i++) { V q = i == seg ? b : mix(a, b, float(i) / seg) + S.rng.ball() * jag; S.cone(m, p, q, w * (1 - .6f * (i - 1) / seg), w * (1 - .6f * i / seg)); p = q; } }
// A flight feather: a pale shaft, and on each side barbs that lie on one another like the slats of a blind, here and there one missing.
inline void plume(Sculpt& S, int vane, int shaft, V a, V d, V n, float L, float w, float bend, int barbs) {
  d = norm(d); n = norm(n - d * dot(n, d)); V s = cross(d, n); auto at = [&](float t) { return a + d * (L * t) + s * (bend * L * t * t); };
  S.group(); for (int i = 0; i < 3; i++) S.cone(shaft, at(i / 3.f) + n * .007f, at((i + 1) / 3.f) + n * .004f, mix(.0125f, .003f, i / 3.f), mix(.0125f, .003f, (i + 1) / 3.f));
  for (int k = -1; k <= 1; k += 2) for (int i = 0; i < barbs; i++) {
    float t = mix(.13f, .93f, i / (barbs - 1.f)), q = std::max(0.f, (t - .55f) / .43f), wide = w * smooth(.02f, .36f, t) * std::pow(std::max(.05f, 1 - q * q), .8f) * (k > 0 ? 1 : .8f) * (S.rng.u() < .07f ? .55f : S.rng.r(.95f, 1.05f)); V u = norm(d * (.75f + .7f * t) + s * (k * (1 - .5f * t)));
    float l = wide / std::fabs(dot(u, s)) * .5f, r = .8f / (barbs - 1) * L * std::fabs(dot(u, s)) * .6f; S.box(vane, at(t) + u * l, {.0045f, l, r}, .004f, n + s * (k * .32f) + S.rng.ball() * .04f, u);
  }
}

// A beast's tail: thick in the middle, every hair lying along it, down to one dark point.
inline void brush(Sculpt& S, int m, int tip, const std::vector<V>& p, float r) {
  auto wide = [&](float t) { return r * std::pow(std::sin(PI * (.1f + .85f * t)), .7f); }; S.group(.03f); for (int j = 0; j < 7; j++) S.cone(j < 5 ? m : tip, S.curve(p, j / 7.f), S.curve(p, (j + 1) / 7.f), wide(j / 7.f) * .9f, wide((j + 1) / 7.f) * .9f);
  S.group(); for (int i = 0; i < 64; i++) { float t = (i + .5f) / 64 * .95f, a = i * 2.399f; V q = S.curve(p, t), d = norm(S.curve(p, t + .05f) - q), u = norm(cross(d, {1, 0, .2f})), o = u * std::cos(a) + cross(d, u) * std::sin(a); S.cone(t > .68f ? tip : m, q + o * (wide(t) * .78f), q + o * (wide(t) * .9f) + norm(d + o * .2f + S.rng.ball() * .08f) * (r * S.rng.r(1.2f, 2)), r * .17f, .0015f); }
}

// A dead leaf: two halves folded along the rib.
inline void leafy(Sculpt& S, int m, V p, V d, V n, float L, float w) { d = norm(d); V s = norm(cross(d, n)); n = cross(s, d); V tip = p + d * L + n * (L * S.rng.r(-.2f, .15f)), c = p + d * (L * S.rng.r(.35f, .5f)) + n * (w * S.rng.r(.25f, .7f)); S.tri(m, p, tip, c + s * w, .0045f); S.tri(m, p, tip, c - s * w, .0045f); }

// A knapped flint: three facets on each side of a crooked ridge, ending in a point; gives that point back. With `edge` one side of it still glows from the last blow.
inline V flake(Sculpt& S, int m, V p, V d, V n, float L, float w, int edge) {
  V s = cross(d, n), T = p + d * L, a = p + d * (L * S.rng.r(.28f, .42f)) + s * w, b = p + d * (L * S.rng.r(.28f, .42f)) - s * (w * .9f), q = p + d * (L * .24f) + n * (w * .42f) + s * (w * S.rng.r(-.25f, .25f)), u = p + d * (L * .66f) + n * (w * .34f) + s * (w * S.rng.r(-.2f, .2f));
  for (V e : {a, b}) { S.tri(m, p, e, q, .006f); S.tri(m, e, u, q, .006f); S.tri(m, e, T, u, .005f); } if (edge >= 0) S.cone(edge, (dot(a - b, {.9f, 0, -.35f}) > 0 ? a : b) + n * .003f, T, .0045f, .003f); return T;
}

/* ---------- coats ---------- */

// The belly of an iron stove, worn: coals behind a grate, and a chimney on each shoulder.
inline void kiln(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.6f, 1.55f}; sh.rimA = RIM_FLAME; sh.rimB = {1.0f, 1.3f, 2.5f}; sh.yaw = 70; sh.pitch = 9; sh.low = .14f; sh.high = 1.82f; sh.dx = .04f;
  Mat ir = steel(0x4d4844, 0x1a1512, .38f, .008f); ir.freq = 5; ir.metal = .82f;
  int iron = S.mat(ir), hot = S.mat(lit(ir, EMBER * 6, .45f, 3.1f)), rust = S.mat(skin(0x74442a, 0x2a170f, METAL, .012f, 6, .62f)), soot = S.mat(skin(0x191514, 0x080606, HIDE, .008f, 4, .8f)), coal = S.mat(lit(skin(0x2c1f1c, 0x0c0808, ROCK, .014f, 9, .75f), EMBER * 5, 1.5f, 14, .05f)), ember = S.mat(eyeMat(FIRE, 1.5f)), fire = S.mat(eyeMat(FIRE, 3)), hide = S.mat(skin(0x4a2f1f, 0x180d08, HIDE, .006f, 4, .5f));
  S.group(.08f, .02f); // chest, belly and waist, hollow
  S.ell(iron, {-.02f, 1.18f, 0}, {.36f, .24f, .56f}); S.ell(hot, {.02f, .82f, 0}, {.5f, .37f, .55f}); S.ell(iron, {0, .56f, 0}, {.37f, .16f, .44f}); S.ell(iron, {0, 1.03f, 0}, {.4f, .12f, .54f}); S.cut({0, .78f, 0}, {.41f, .36f, .46f}); S.cut({-.02f, 1.2f, 0}, {.28f, .26f, .44f}); S.cut({.02f, 1.5f, 0}, {.26f, .28f, .25f}); S.box(0, {0, .2f, 0}, {1, .26f, 1}, .01f, {1, 0, 0}, {0, 1, 0}, true);
  S.mirrorOn = true; S.cut({0, 1.1f, .64f}, {.2f, .2f, .16f}); S.mirrorOn = false; S.cut({.5f, .84f, 0}, {.22f, .185f, .185f});
  S.group(); S.ell(ember, {.26f, .69f, 0}, {.15f, .08f, .19f}); S.group(.004f); for (int i = 0; i < 40; i++) { float u = (i + .5f) / 40; S.box(i % 5 == 2 ? ember : coal, {.49f - .3f * u, .675f + .19f * u + S.rng.r(-.012f, .012f), S.rng.r(-.175f, .175f)}, {.04f, .03f, .036f}, .01f, S.rng.ball(), S.rng.ball()); }
  for (int i = 0; i < 3; i++) S.flame({.34f, .8f, -.1f + .1f * i}, {.38f, .97f + .05f * (i % 2), -.08f + .09f * i}, .035f, .006f, HOT, EMBER, .5f, 1.6f);
  S.halo({.56f, .78f, 0}, .13f, EMBER, .9f); lamp(sh, {.44f, .86f, 0}, FIRE * 9, .19f, .1f);
  // the round door of it: frame, bolts, bars, hinges, a latch
  S.group(.008f); V dc{.5f, .84f, 0}; S.ring(iron, dc, {1, .06f, 0}, .2f, .034f); for (int i = 0; i < 10; i++) { float a = i * PI / 5 + .3f; S.ell(iron, dc + V{.028f, std::cos(a) * .2f, std::sin(a) * .2f}, {.014f, .015f, .015f}); }
  for (int i = -2; i <= 2; i++) { float h = std::sqrt(.04f - i * i * .0046f); S.cone(iron, dc + V{-.004f, -h, i * .068f}, dc + V{0, h, i * .068f + (i == 1 ? .024f : 0)}, .0165f, .0165f); } S.cone(iron, dc + V{.01f, .01f, -.19f}, dc + V{.01f, .01f, .19f}, .013f, .013f);
  for (float y : {-.1f, .1f}) { S.cone(iron, dc + V{-.03f, y - .035f, -.235f}, dc + V{-.03f, y + .035f, -.235f}, .024f, .024f); S.cone(iron, dc + V{-.03f, y, -.235f}, dc + V{-.11f, y, -.36f}, .026f, .012f, 0, 1, .5f, {1, 0, -.6f}); } S.cone(iron, dc + V{0, 0, .21f}, dc + V{.02f, .01f, .29f}, .02f, .026f);
  S.group(.006f); hoop(S, iron, {-.01f, 1.05f, 0}, .42f, .56f, .034f, .5f, -2, 2); rivets(S, iron, {-.01f, 1.05f, 0}, .44f, .58f, .019f, 13, -1.6f, 1.6f); hoop(S, rust, {0, .53f, 0}, .4f, .465f, .046f, .4f, -2.2f, 2.2f); rivets(S, iron, {0, .53f, 0}, .42f, .485f, .019f, 13, -1.7f, 1.7f);
  for (int i = 0; i < 7; i++) { float a = (i - 3) * .46f; V n = outOf(a, .4f, .47f), p = oval(a, .42f, .5f, .4f); S.group(.006f); S.box(i % 2 ? rust : iron, p + n * (i % 2 ? .0f : .018f), {.014f, .105f, .125f}, .012f, n + V{0, .28f, 0}, V{0, 1, 0} - n * .28f); S.ell(iron, p + n * .03f + V{0, .065f, 0}, {.012f, .018f, .018f}, n); } // plates hung from the waist
  S.ring(iron, {.0f, 1.375f, 0}, {.1f, 1, 0}, .28f, .038f); S.ring(rust, {.0f, 1.33f, 0}, {.1f, 1, 0}, .315f, .028f);
  for (int s : {-1, 1}) { // chimneys on the shoulders, plates down the arms, a strap under each
    auto P = [&](float x, float y, float z) { return V{x, y, z * s}; }; V c = P(-.055f, 1.74f, .51f), ax{0, 1, .09f * s};
    S.group(.03f, .01f); S.ell(iron, P(-.03f, 1.28f, .5f), {.2f, .13f, .18f}); S.cone(iron, P(-.04f, 1.3f, .46f), P(-.05f, 1.52f, .485f), .125f, .115f); S.cone(soot, P(-.05f, 1.52f, .485f), P(-.055f, 1.76f, .51f), .113f, .11f); S.box(0, P(-.05f, 1.83f, .5f), {.2f, .1f, .2f}, .01f, {1, 0, 0}, {0, 1, 0}, true); S.cut(c, {.088f, .2f, .088f});
    S.group(.005f); S.ring(iron, c - V{0, .01f, 0}, ax, .114f, .026f); S.ring(iron, P(-.05f, 1.54f, .487f), ax, .118f, .018f); S.ring(rust, P(-.045f, 1.4f, .472f), ax, .134f, .026f); S.ell(fire, P(-.053f, 1.62f, .5f), {.085f, .02f, .085f});
    for (int i = 0; i < 3; i++) S.ell(i == 1 ? rust : iron, P(-.02f, 1.24f - .1f * i, .6f + .04f * i), {.2f - .012f * i, .05f, .16f}, {1, 0, 0}, {0, 1, .9f * s});
    S.group(.004f); hoop(S, hide, {0, .86f, 0}, .49f, .57f, .034f, .3f, s * 1.1f, s * 2, 6);
    S.halo(c, .07f, EMBER, 1.3f); S.flame(c - V{0, .1f, 0}, c + V{-.02f, .15f, s * .01f}, .065f, .012f, HOT, EMBER, .8f, 1.4f); for (int i = 0; i < 2; i++) S.halo(c + V{S.rng.r(-.1f, .1f), S.rng.r(.05f, .12f), S.rng.r(-.09f, .09f)}, .012f, FIRE, 2.5f);
  }
}

// Flat stones laid in courses like a cairn on a moor, tied on with leather. What glows in the gaps is behind them.
inline void cairn(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.65f, 1.6f}; sh.rimA = RIM_STONE; sh.rimB = {.9f, 1.25f, 2.4f}; sh.yaw = 70; sh.pitch = 9; sh.low = .19f; sh.high = 1.88f; sh.dx = .04f;
  int st[3] = {S.mat(skin(0x7b7264, 0x322d27, ROCK, .02f, 2.2f, .8f)), S.mat(skin(0x5d6164, 0x24272a, ROCK, .018f, 2.6f, .75f)), S.mat(skin(0x8a755a, 0x3a3125, ROCK, .022f, 2, .82f))};
  const Mat coal = skin(0x5a3212, 0x1c0d05, ROCK, .012f, 5, .8f); int glow[3] = {S.mat(lit(coal, rgb(0xff9c38) * 5, 2.2f, 17, .26f)), S.mat(lit(coal, rgb(0xff8426) * 3.6f, 1.8f, 17, .13f)), S.mat(lit(coal, EARTH * 1.5f, .6f, 17, .03f))}, dark = S.mat(skin(0x0c0a08, 0x050404, HIDE, .01f, 3, .9f)), hide = S.mat(skin(0x5a3a26, 0x1f120a, HIDE, .007f, 3, .48f)), seam = S.mat(skin(0xa08a66, 0x5c4a33, HIDE, .002f, 6, .7f)), iron = S.mat(steel(0x6a625c, 0x2a221d, .36f)), moss = S.mat(skin(0x5f7c2c, 0x223311, FUR, .004f, 2, .9f, .8f));
  const int N = 8; const float H = .122f; auto rx = [](float y) { return mix(.24f, .34f, smooth(.4f, 1.05f, y)) - .07f * smooth(1.15f, 1.4f, y); }; auto rz = [](float y) { return mix(.33f, .54f, smooth(.4f, 1.12f, y)) - .09f * smooth(1.2f, 1.4f, y); };
  S.group(.05f, .02f); S.ell(dark, {0, .76f, 0}, {.25f, .5f, .36f}); S.ell(dark, {0, 1.12f, 0}, {.28f, .28f, .46f}); S.cut({0, 1.3f, 0}, {.25f, .42f, .36f}); // hollow
  int course[N]; for (int j = 0; j < N; j++) {
    float y = .44f + j * H, X = rx(y), Z = rz(y); S.group(.005f); course[j] = now(S);
    for (float a = -PI + S.rng.r(0, .4f); a < PI - .2f;) { float w = S.rng.r(.45f, 1.05f), m = a + w / 2; S.box(st[int(S.rng.r(0, 2.99f))], oval(m, X, Z, y + S.rng.r(-.006f, .006f)) + outOf(m, X, Z) * S.rng.r(-.02f, .05f), {.09f, S.rng.r(.056f, .064f), w * .5f * mix(Z, X, std::fabs(std::sin(m))) * 1.02f}, .026f, outOf(m, X, Z) + V{0, S.rng.r(-.12f, .12f), 0}, V{0, 1, 0} + S.rng.ball() * .1f); a += w; }
    if (j == N - 1) break; S.group(); for (int i = 0; i < 16; i++) { float a = (i - 7.5f) * .22f, b = a + .22f, n = noise({a * 2.2f, y * 4.5f, 7}); S.cone(glow[n > .12f ? 0 : n > -.15f ? 1 : 2], oval(a, X + .03f, Z + .03f, y + H / 2), oval(b, X + .03f, Z + .03f, y + H / 2), .04f, .04f, 0, 1, .4f, outOf(a, X, Z)); } // light laid behind the joints, here bright and there almost out
  }
  for (int s : {-1, 1}) { V c{-.02f, 1.36f, s * .53f}; S.group(); S.ell(glow[1], c + V{0, .09f, 0}, {.1f, .14f, .1f}); S.ell(glow[0], c + V{.05f, .05f, 0}, {.1f, .04f, .1f}); S.group(.005f); float r[5] = {.225f, .195f, .16f, .12f, .075f}, y = 0; for (int i = 0; i < 5; i++) { S.box(st[(i + (s > 0)) % 3], c + V{S.rng.r(-.02f, .02f), y, S.rng.r(-.02f, .02f)}, {r[i], .05f - .002f * i, r[i] * .88f}, .034f, polar(S.rng.r(0, 3), 1, S.rng.r(-.07f, .07f)), V{0, 1, 0} + S.rng.ball() * .09f); y += .104f - .006f * i; } } // a small cairn on each shoulder
  auto belt = [&](const std::vector<V>& p, const std::vector<V>& n, float w, int seg, int sew) { S.group(.004f); strap(S, hide, p, n, w, seg, .26f); S.group(); for (int i = 0; i < sew; i++) for (int s : {-1, 1}) { float t = (i + .5f) / sew; V q = Sculpt::curve(p, t), f = norm(Sculpt::curve(n, t)), d = norm(Sculpt::curve(p, t + .01f) - Sculpt::curve(p, t - .01f)), c = cross(d, f) * (s * w * .72f) + f * (w * .2f); S.cone(seam, q + c - d * .01f, q + c + d * .01f, .0045f, .0045f); } };
  for (int s : {-1, 1}) belt({{-.22f, 1.34f, s * .31f}, {.02f, 1.47f, s * .3f}, {.3f, 1.36f, s * .28f}, {.455f, 1.1f, s * .26f}, {.44f, .8f, s * .2f}, {.37f, .46f, s * .16f}}, {{-.5f, 1, 0}, {0, 1, 0}, {.8f, .7f, 0}, {1, .1f, s * .3f}, {1, 0, s * .3f}, {1, -.2f, s * .3f}}, .05f, 16, 20);
  { float X = rx(.62f) + .125f, Z = rz(.62f) + .125f; std::vector<V> p, n; for (int i = 0; i <= 12; i++) { float a = (i - 6) * .36f; p.push_back(oval(a, X, Z, .62f + .01f * std::sin(i * 2.f))); n.push_back(outOf(a, X, Z)); } belt(p, n, .055f, 20, 30); S.group(.004f); for (float z : {-.055f, .055f}) S.cone(iron, {X + .03f, .55f, z}, {X + .03f, .69f, z}, .014f, .014f); for (float y : {.55f, .69f}) S.cone(iron, {X + .03f, y, -.055f}, {X + .03f, y, .055f}, .014f, .014f); S.cone(iron, {X + .035f, .62f, -.055f}, {X + .04f, .62f, .06f}, .009f, .009f); }
  for (V q : {V{.5f, .96f, 0}, V{.46f, 1.12f, -.25f}, V{.44f, .8f, -.2f}}) lamp(sh, q, AMBER * 1.5f, .12f, .05f); S.halo({.36f, .98f, 0}, .2f, AMBER, .35f);
  const float at[7][3] = {{6, .75f, .3f}, {5, -.95f, .35f}, {3, -.5f, .2f}, {2, .9f, .3f}, {1, -1.0f, .25f}, {7, -.35f, .25f}, {4, 1.15f, .2f}}; // moss where water would stay
  S.group(); for (int i = 0; i < 190; i++) { auto& c = at[i % 7]; int j = int(c[0]); float a = c[1] + c[2] * S.rng.r(-1, 1) * S.rng.u(); V n, p = oval(a, 1, 1.2f, .44f + H * j + .052f - .05f * S.rng.u() * S.rng.u()); if (!land(S, course[j], p, V{-p.x, 0, -p.z}, n)) continue; S.cone(moss, p - n * .006f, p + norm(n + S.rng.ball() * .9f) * S.rng.r(.02f, .045f), .013f, .003f); }
}

// A boar's hide with its mane for a collar, flints sewn on in rows, two tusks at the throat.
inline void flint(Sculpt& S, Shot& sh) {
  sh.key = {1.8f, 1.7f, 1.6f}; sh.rimA = RIM_STONE; sh.rimB = {.9f, 1.25f, 2.4f}; sh.yaw = 70; sh.pitch = 7; sh.low = -.11f; sh.high = 1.93f; sh.dx = .04f;
  Mat fl = skin(0x84868f, 0x25262e, ROCK, .006f, 6, .2f);
  int fur = S.mat(skin(0x443a33, 0x120d0b, FUR, .015f, 4.6f, .72f, 1)), mane = S.mat(skin(0x3e342e, 0x0f0b0a, FUR, .002f, 2, .6f, 1)), pale = S.mat(skin(0xb9a888, 0x5d4d3a, FUR, .002f, 2, .6f, 1)), spark = S.mat(eyeMat(mix(AMBER, HOT, .4f), 9)), hide = S.mat(skin(0x6b4a31, 0x2a190f, HIDE, .007f, 3, .5f)), tusk = S.mat(skin(0xe0cfab, 0x7c6644, BONE, .005f, 1.6f, .33f)), cord = S.mat(skin(0x9a7850, 0x4a3422, HIDE, .002f, 8, .7f));
  int st[3] = {S.mat(fl), S.mat(lit(fl, AMBER * 5, .6f, 7)), S.mat(lit(fl, AMBER * 7, .2f, 7, 0, .32f))};
  S.group(.1f, .02f); S.ell(fur, {0, 1.1f, 0}, {.35f, .3f, .5f}); S.ell(fur, {0, .82f, 0}, {.32f, .3f, .4f}); S.cone(fur, {0, .7f, 0}, {0, .3f, 0}, .36f, .5f, 0, 1, .78f, {1, 0, 0}); S.mirrorOn = true; S.ell(fur, {-.02f, 1.27f, .42f}, {.24f, .15f, .25f}); S.cut({0, 1.04f, .66f}, {.2f, .2f, .15f}); S.mirrorOn = false; for (int i = 0; i < 10; i++) { auto c = [](float a) { return oval(a, .3f, .31f, 1.27f + .11f * std::fabs(std::sin(a))); }; S.cone(fur, c(.75f + i * .479f), c(.75f + (i + 1) * .479f), .055f, .055f); }
  S.cut({0, .85f, 0}, {.25f, .42f, .33f}); S.cut({0, 1.2f, 0}, {.27f, .25f, .4f}); S.cut({.04f, 1.46f, 0}, {.27f, .3f, .25f}); S.cut({.38f, 1.2f, 0}, {.24f, .5f, .07f}); S.box(0, {0, -.16f, 0}, {1, .5f, 1}, .01f, {1, 0, 0}, {0, 1, 0}, true);
  int g = now(S); S.group(); for (int i = 0; i < 46; i++) { float a = (i % 2 ? 1 : -1) * mix(.15f, 1.8f, (i + .5f) / 46), y = i % 3 ? .36f : i % 2 ? .76f : 1.02f; V n, p = oval(a, 1.2f, 1.2f, y + S.rng.r(-.03f, .03f)); if ((y > .9f && std::fabs(a) < .9f) || !land(S, g, p, V{-p.x, 0, -p.z}, n)) continue; V d = norm(V{0, -1, 0} + n * S.rng.r(.1f, .35f) + S.rng.ball() * .25f); for (int j = 0; j < 5; j++) S.cone(j == 4 && i % 2 ? pale : mane, p - n * .004f + S.rng.ball() * .02f, p + (d + S.rng.ball() * .2f) * S.rng.r(.1f, .2f), .0085f, .0015f); } // tufts at the hem and over the belt
  for (int i = 0; i < 190; i++) { float a = S.rng.r(.5f, 2 * PI - .5f); V d = outOf(a, 1, 1), p = oval(a, .29f, .31f) * S.rng.r(.94f, 1.08f) + V{0, 1.25f + .12f * std::fabs(std::sin(a)), 0}; S.cone(i % 3 ? mane : pale, p, p + norm(d * .65f + V{0, 1, 0} + S.rng.ball() * .32f) * (S.rng.r(.24f, .56f) * mix(1, .5f, std::fabs(std::cos(a * .5f)))), .0155f, .0015f); } // the mane stands up round the neck
  S.group(); for (int s : {-1, 1}) for (int r = 0; r < 3; r++) for (int i = 0; i < (r ? 3 : 4); i++) { // flints like tiles on the shoulder, each row under the one above
    float a = mix(-.3f, 1.55f, (i + (r % 2 ? .7f : .3f)) / (r ? 3 : 4)), e = 1.05f - .5f * r + S.rng.r(-.05f, .05f); V u{std::sin(a) * std::cos(e), std::sin(e), s * std::cos(a) * std::cos(e)}, p = V{-.02f, 1.27f, s * .42f} + u * V{.25f, .17f, .27f}, n = norm(u * V{4, 6, 3.7f}), t = norm(V{std::sin(a) * std::sin(e), -std::cos(e), s * std::cos(a) * std::sin(e)} + n * .5f + V{0, 0, .3f * s} + S.rng.ball() * .14f); n = norm(n - t * dot(n, t));
    V tip = flake(S, st[(i + r + (s > 0)) % 3], p, t, n, S.rng.r(.3f, .38f), S.rng.r(.085f, .105f), (i + r) % 2 ? spark : -1); for (int k : {-1, 1}) S.cone(cord, p + n * .03f + t * .03f + cross(t, n) * (.06f * k), p + n * .035f - t * .05f, .008f, .008f); for (int k = 0; k < 4; k++) S.ell(spark, tip + V{S.rng.r(-.05f, .1f), S.rng.r(.0f, .2f), -s * S.rng.r(-.03f, .1f)}, V{1, 1, 1} * S.rng.r(.0025f, .0065f)); } // and sparks off their points
  S.group(.02f); S.mirrorOn = true; S.horn(tusk, {.36f, 1.05f, .045f}, {.5f, -.2f, 1}, {.14f, 1, .16f}, .74f, .07f, 12); S.mirrorOn = false; S.group(); for (int s : {-1, 1}) wound(S, cord, {.385f, 1.04f, s * .05f}, {.435f, 1.035f, s * .18f}, .072f, .0145f, 5);
  S.group(.003f); for (int i = 0; i < 4; i++) { float y = .97f - i * .075f; for (int s : {-1, 1}) S.cone(cord, {.355f - .008f * i, y, s * .1f}, {.35f - .008f * i, y - .065f, -s * .1f}, .0115f, .0115f); } // laced shut
  S.group(.004f); hoop(S, hide, {0, .65f, 0}, .35f, .42f, .06f, .3f, -2.3f, 2.3f, 20); S.group(); for (int k : {-1, 1}) for (int i = 0; i < 26; i++) { float a = (i - 12.5f) * .13f; S.cone(cord, oval(a - .018f, .368f, .438f, .65f + k * .043f), oval(a + .018f, .368f, .438f, .65f + k * .043f), .005f, .005f); } S.group(.008f); S.horn(tusk, {.39f, .66f, -.1f}, {0, .25f, 1}, {0, -.25f, 1}, .22f, .028f, 5); S.group(); wound(S, cord, {.385f, .665f, -.03f}, {.385f, .66f, .03f}, .034f, .01f, 3);
  for (int s : {-1, 1}) { S.halo({.2f, 1.25f, s * .68f}, .11f, AMBER, 1.1f); lamp(sh, {.3f, 1.26f, s * .7f}, AMBER * 4, .22f, .05f); }
}

// The shell of a crab for a cuirass, still wet, its tail plates for a skirt and one claw left on.
inline void barnacle(Sculpt& S, Shot& sh) {
  sh.key = {1.8f, 1.9f, 2.05f}; sh.rimA = RIM_TIDE; sh.rimB = {1.2f, 1.2f, 2.6f}; sh.yaw = 72; sh.pitch = 8; sh.low = .15f; sh.high = 2.03f; sh.dx = .05f;
  int shell = S.mat(lit(skin(0x324452, 0x0a0f14, CHITIN, .014f, 2.2f, .16f), DEEP * 4, .12f, 2.6f)), rimM = S.mat(skin(0x627a84, 0x1e2b33, CHITIN, .008f, 4, .2f)), spike = S.mat(skin(0xc2b699, 0x453f37, BONE, .004f, 2, .3f)), barn = S.mat(skin(0xc4c1b0, 0x5d5e55, ROCK, .007f, 7, .85f)), weed = S.mat(skin(0x3a6b42, 0x10241a, SMOOTH, .004f, 2, .18f)), core[3] = {S.mat(eyeMat(mix(DEEP, GLIM, .3f), 4)), S.mat(eyeMat(DEEP, 2.4f)), S.mat(eyeMat(DEEP, .4f))}, dark = S.mat(skin(0x05080c, 0x030406, SMOOTH, 0, 1, .8f));
  S.group(.03f, .02f); // the carapace, with the lobes a crab's back has
  S.ell(shell, {0, 1.13f, 0}, {.32f, .29f, .6f}); S.ell(shell, {.05f, .9f, 0}, {.3f, .24f, .43f}); S.mirrorOn = true; S.ell(shell, {.15f, 1.05f, .28f}, {.23f, .25f, .2f}, {1, 0, .25f}); S.ell(shell, {.0f, 1.26f, .42f}, {.23f, .13f, .21f}); S.mirrorOn = false; S.ell(shell, {.2f, 1.22f, 0}, {.17f, .11f, .17f}); S.ell(shell, {.26f, .96f, 0}, {.15f, .13f, .13f}); S.ell(shell, {.25f, .78f, 0}, {.11f, .07f, .11f});
  S.cut({-.02f, 1.1f, 0}, {.26f, .34f, .46f}); S.cut({.02f, 1.46f, 0}, {.25f, .26f, .26f}); S.box(0, {0, .48f, 0}, {1, .24f, 1}, .01f, {1, 0, 0}, {0, 1, 0}, true); int g = now(S);
  S.group(); S.ell(dark, {.0f, .55f, 0}, {.29f, .3f, .34f});
  for (int i = 0; i < 4; i++) { float y = .7f - i * .122f, k = 1.02f - .12f * i - .03f * i * i; auto P = [&](float a, float d, float h) { return oval(a, .35f * k + d, .44f * k + d, y - .05f * std::cos(a) + h); }; // tail plates, light leaking from under each
    S.group(.02f); for (int j = 0; j < 10; j++) { float a = (j - 5) * .34f, b = a + .34f; V n = outOf((a + b) / 2, 1, 1.2f); S.cone(shell, P(a, 0, .03f), P(b, 0, .03f), .066f, .066f, 0, 1, .36f, n + V{0, .35f, 0}); S.cone(rimM, P(a, .016f, -.026f), P(b, .016f, -.026f), .017f, .017f); } S.group(); for (int j = 0; j < 20; j++) { float a = (j - 10) * .15f, u = noise({a * 2.3f, i * 3.7f, 2}) - .12f * a * a; S.cone(core[u > .05f ? 0 : u > -.2f ? 1 : 2], P(a, .0f, -.053f), P(a + .15f, .0f, -.053f), .0115f, .0115f); } }
  S.group(.012f); for (int s : {-1, 1}) for (int i = 0; i < 6; i++) { float a = .95f - i * .36f; V d{.25f, std::sin(a) * .8f, s * std::cos(a)}; S.horn(spike, V{.02f, 1.1f, 0} + V{.05f, std::sin(a) * .31f, d.z * (.57f - .05f * std::max(0.f, -a))}, d, d + V{.1f, .5f, 0}, .15f, .036f, 4); }
  // the claw: wrist, palm, and two fingers set with teeth
  { const float s = .86f; V c{.06f, 1.47f, -.66f}, fw = norm({.12f, 1, .3f}), up = norm(V{.15f, .3f, -1}); up = norm(up - fw * dot(up, fw)); V n = cross(fw, up); V f0 = c + fw * (.15f * s) + up * (.09f * s), f1 = c + fw * (.14f * s) - up * (.11f * s), u0 = fw + up * .6f, u1 = fw - up * .9f, l0 = fw - up * .7f, l1 = fw + up * .8f; S.group(.03f); S.cone(shell, {0, 1.22f, -.42f}, {.02f, 1.25f, -.6f}, .15f, .15f); S.ell(shell, c, {.3f * s, .23f * s, .17f * s}, fw, up); S.horn(shell, f0, u0, u1, .5f * s, .12f * s, 8, .8f, n); S.horn(shell, f1, l0, l1, .4f * s, .09f * s, 8, .8f, n); S.ring(rimM, {.015f, 1.265f, -.58f}, norm({.1f, .5f, -1}), .15f, .03f);
    S.group(.008f); for (int i = 0; i < 6; i++) { float t = .3f + .11f * i, r = std::pow(1 - t, .85f) * .7f; V a = spine(f0, u0, u1, .5f * s, t) - up * (.12f * s * r), b = spine(f1, l0, l1, .4f * s, t) + up * (.09f * s * r); S.cone(spike, a, a - up * (.055f * s) + fw * .01f, .022f * s, .003f); S.cone(spike, b, b + up * (.05f * s) + fw * .01f, .02f * s, .003f); } for (int i = 0; i < 9; i++) { float t = i / 8.f; V d = norm(up + n * (.5f * (i % 2 ? 1 : -1)) + fw * (t - .3f)), q = c + fw * (mix(-.2f, .3f, t) * s) + up * ((.2f - .25f * (t - .35f) * (t - .35f)) * s); S.horn(spike, q, d, d + fw * .6f, .1f * s, .028f * s, 3); } }
  for (int i = 0; i < 4; i++) { S.group(.01f); S.ell(shell, {-.01f, 1.32f - .09f * i, .5f + .055f * i}, {.21f - .01f * i, .055f, .18f}, {1, 0, 0}, {0, 1, .9f}); S.horn(spike, {.05f, 1.36f - .09f * i, .6f + .05f * i}, {.1f, .5f, 1}, {0, 1, .8f}, .15f, .034f, 3); }
  // barnacles in crowds, weed hanging off them
  const float crowd[4][3] = {{1.2f, .3f, .13f}, {1.02f, -.26f, .05f}, {.84f, .2f, .05f}, {1.27f, -.3f, .05f}}; S.group(.006f, .006f); std::vector<V> taken; for (int i = 0; i < 110; i++) { bool many = i < 74; auto& c = crowd[many ? 0 : 1 + i % 3]; float q = mix(.068f, .024f, (many ? i / 74.f : (i - 74) / 36.f)) * S.rng.r(.9f, 1.1f), a = i * 2.399f, r = c[2] * std::sqrt(S.rng.u()) * (many ? 1.9f : 2.2f); V n, p{1.2f, c[0] + std::sin(a) * r, c[1] + std::cos(a) * r}; if (!land(S, g, p, {-1, 0, 0}, n)) continue; bool free = true; for (auto& t : taken) free &= len(p - t) > q * 2; if (!free) continue; taken.push_back(p); S.cone(barn, p - n * .01f, p + n * (q * .8f), q, q * .62f); S.cut(p + n * (q * 1.5f), {q * .85f, q * .4f, q * .4f}, n); }
  S.group(); for (int i = 0; i < 15; i++) { auto& c = crowd[i % 5 < 3 ? 0 : i % 5 - 2]; V n, p{1.2f, c[0] + c[2] * S.rng.r(-1.2f, .4f), c[1] + c[2] * S.rng.r(-1.6f, 1.6f)}; if (!land(S, g, p, {-1, 0, 0}, n)) continue; S.horn(weed, p, n + V{0, -.5f, 0}, {.05f, -1, S.rng.r(-.15f, .15f)}, S.rng.r(.16f, .44f), .021f, 4, .35f, n); }
  for (int i = 0; i < 46; i++) { V n, p{1.2f, mix(1.38f, .8f, S.rng.u()), (i % 2 ? 1 : -1) * mix(.1f, .55f, std::sqrt(S.rng.u()))}; if (land(S, g, p, {-1, 0, 0}, n)) S.ell(i % 4 ? shell : rimM, p, {.006f, .013f, .013f}, n); } // the grain of the shell
  lamp(sh, {.46f, .5f, 0}, DEEP * 3, .16f, .08f); S.halo({.36f, .5f, 0}, .12f, DEEP, .4f);
}

// A mantle grown, not woven: moss and dead leaves over the shoulders, held at the throat by antlers.
inline void moss(Sculpt& S, Shot& sh) {
  sh.key = {1.75f, 1.75f, 1.65f}; sh.rimA = {.9f, 2.1f, .6f}; sh.rimB = {.9f, 1.25f, 2.3f}; sh.yaw = 72; sh.pitch = 8; sh.low = -.03f; sh.high = 2.06f; sh.dx = .03f;
  int green = S.mat(skin(0x58702f, 0x1b2410, HIDE, .016f, 4.5f, .92f, 1)), tuft[2] = {S.mat(skin(0x869c42, 0x40521c, FUR, .002f, 2, .9f, .8f)), S.mat(skin(0x5a7430, 0x273511, FUR, .002f, 2, .9f, .8f))}, dark = S.mat(skin(0x0c0d08, 0x050503, CLOTH, .006f, 2, .95f)), horn = S.mat(skin(0xbda47e, 0x54402a, HIDE, .005f, 4, .46f)), cord = S.mat(skin(0x6b4b2e, 0x2a1b10, HIDE, .003f, 7, .7f)), seed = S.mat(eyeMat(LEAF, 6)), bud = S.mat(eyeMat(LEAF, 3.5f)), root = S.mat(skin(0x4a3726, 0x1c130c, BARK, .003f, 3, .7f));
  int leaf[5]; const int dead[5][2] = {{0x6e4a29, 0x2c1b0e}, {0x763a1e, 0x30140a}, {0x625433, 0x262012}, {0x4d3522, 0x1e130b}, {0x8a6932, 0x3e2b14}}; for (int i = 0; i < 5; i++) leaf[i] = S.mat(skin(dead[i][0], dead[i][1], HIDE, .0045f, 7, .58f));
  const int N = 17; S.group(.07f, .02f); // heavy folds from the collar to the hem, closed at the throat and wider below
  for (int i = 0; i < N; i++) { float q = i / (N - 1.f), f = i % 2 ? .035f : -.025f; auto A = [&](float c) { return mix(c, 2 * PI - c, q); }; V p[4] = {oval(A(.2f), .21f, .32f, 1.38f), oval(A(.19f), .29f, .5f, 1.21f), oval(A(.18f), .34f + f, .61f + f, .84f), oval(A(.2f), .4f + f, .74f + f, .37f - .09f * std::sin(A(.2f)) + S.rng.r(-.04f, .04f))}; const float w[4] = {.09f, .105f, .115f, .11f}; for (int j = 0; j < 3; j++) S.cone(green, p[j], p[j + 1], w[j], w[j + 1]); }
  for (int i = 0; i < 13; i++) { float a = (i - 6) * .24f + S.rng.r(-.06f, .06f); S.cut(oval(a, .44f, .8f, .24f), {.2f, S.rng.r(.05f, .15f), S.rng.r(.02f, .045f)}, outOf(a, 1, 1), {0, 1, S.rng.r(-.3f, .3f)}); } S.cone(green, {.37f, 1.17f, .07f}, {.45f, .78f, .01f}, .05f, .07f); S.cone(green, {.45f, .78f, .01f}, {.46f, .4f, -.06f}, .07f, .05f); // one side laps over the other, askew: cut straight down the middle it looked like trousers
  S.cut({.1f, 1.52f, 0}, {.3f, .29f, .27f}); S.box(0, {.5f, .72f, -.085f}, {.3f, .5f, .013f}, .01f, {1, 0, 0}, {0, 1, .16f}, true); int g = now(S); S.group(); S.ell(dark, {-.06f, .8f, 0}, {.27f, .5f, .42f}); S.ell(dark, {.0f, 1.2f, 0}, {.25f, .15f, .28f});
  S.group(); for (int i = 0; i < 205; i++) { // laid from the hem upwards like thatch
    float a = (i % 2 ? 1 : -1) * mix(.2f, 2.1f, S.rng.u()), y = mix(.34f, 1.5f, (i + .5f) / 205); V n, p = oval(a, 1.3f, 1.4f, y); if (y > 1.28f) p = oval(a, .3f, .55f, 1.9f); if (!land(S, g, p, y > 1.28f ? V{0, -1, 0} : V{-p.x, 0, -p.z}, n)) continue;
    V d = norm(V{0, -1, 0} + n * S.rng.r(.15f, .6f) + S.rng.ball() * .7f); bool heap = noise(p * 4.f + V{3, 1, 8}) > -.1f;
    if (heap) leafy(S, leaf[int(S.rng.r(0, 4.99f))], p + n * .01f, d, n + S.rng.ball() * .6f, S.rng.r(.13f, .21f), S.rng.r(.04f, .06f)); else S.cone(tuft[i % 2], p, p + norm(n * .7f + d + S.rng.ball() * .8f) * S.rng.r(.05f, .1f), .019f, .003f); }
  for (int i = 0; i < 30; i++) { float a = mix(.6f, 2 * PI - .6f, (i + .5f) / 30); V d = outOf(a, .3f, .4f); V u = norm(V{0, 1, 0} + d * .8f + S.rng.ball() * .3f); leafy(S, leaf[i % 5], oval(a, .28f, .33f, 1.36f), u, V{0, 0, 0} - d, S.rng.r(.2f, .32f), .066f); } // leaves for a collar
  for (int i = 0; i < 18; i++) { float a = (i - 8.5f) * .21f + (i < 9 ? -.1f : .1f); S.horn(i % 3 ? tuft[1] : root, oval(a, .41f, .77f, .34f), {0, -1, 0}, V{S.rng.r(-.2f, .2f), -1, S.rng.r(-.3f, .3f)}, S.rng.r(.1f, .24f), .016f, 2); }
  // a stag's antlers, each a beam with its burr at the clasp
  S.group(.015f); for (int s : {-1, 1}) { std::vector<V> b{{.4f, 1.2f, s * .05f}, {.45f, 1.27f, s * .25f}, {.36f, 1.4f, s * .5f}, {.2f, 1.62f, s * .64f}, {.1f, 1.88f, s * .58f}}; S.tube(horn, b, {.044f, .04f, .037f, .032f, .012f}, 16); S.ell(horn, {.4f, 1.2f, s * .07f}, {.06f, .062f, .03f});
    const float at[6][5] = {{.2f, .8f, .9f, .1f, .26f}, {.4f, .5f, 1, -.1f, .3f}, {.58f, .4f, 1, .5f, .27f}, {.76f, .1f, 1, .9f, .24f}, {.86f, .3f, 1, -.7f, .2f}, {.94f, -.3f, 1, .4f, .18f}}; for (auto& t : at) { V p = Sculpt::curve(b, t[0]); S.horn(horn, p, V{t[1], t[2] * .6f, s * (t[3] + .25f)}, V{t[1] * .2f, 1, s * t[3] * .2f}, t[4], .029f, 5); } }
  S.group(); wound(S, cord, {.41f, 1.2f, -.035f}, {.41f, 1.2f, .035f}, .066f, .013f, 4); S.cone(cord, {.44f, 1.16f, .02f}, {.45f, .98f, .05f}, .01f, .007f); S.cone(cord, {.44f, 1.16f, -.02f}, {.46f, .92f, -.03f}, .01f, .007f);
  S.ell(seed, {.5f, 1.2f, 0}, {.036f, .05f, .036f}); S.halo({.52f, 1.2f, 0}, .06f, LEAF, 1.5f); for (int i = 0; i < 6; i++) { V d{.2f, std::sin(i * 1.047f), std::cos(i * 1.047f)}; S.cone(leaf[2], V{.46f, 1.2f, 0} + d * .03f, V{.5f, 1.2f, 0} + d * .085f, .024f, .003f, 0, 1, .25f, {1, 0, 0}); }
  lamp(sh, {.62f, 1.2f, 0}, LEAF * 2.5f, .12f, .03f); const float lights[9][2] = {{.55f, .78f}, {-.5f, .98f}, {-.95f, .62f}, {1.05f, 1.0f}, {.8f, .5f}, {-.42f, .55f}, {-1.15f, 1.12f}, {.42f, 1.08f}, {1.3f, .7f}};
  for (auto& l : lights) { V n, p = oval(l[0], 1.3f, 1.4f, l[1]); if (!land(S, g, p, V{-p.x, 0, -p.z}, n)) continue; p += n * .035f; S.ell(bud, p, {.012f, .016f, .012f}); S.halo(p, .026f, LEAF, 1.6f); if (&l - lights < 4) lamp(sh, p + n * .03f, LEAF * 1.6f, .07f, .02f); } // lights in the moss
}

// Boards and iron out of the door of a gate, worn over the chest. It never quite closes.
inline void door(Sculpt& S, Shot& sh) {
  sh.key = {1.6f, 1.6f, 1.7f}; sh.rimA = {2.3f, 2.7f, 3.6f}; sh.rimB = {1.0f, 1.3f, 2.6f}; sh.yaw = 70; sh.pitch = 9; sh.low = .01f; sh.high = 1.63f; sh.dx = .03f;
  int wood = S.mat(skin(0x6f523b, 0x281a11, BARK, .003f, 3.4f, .7f)), pale = S.mat(skin(0x8a6f53, 0x3d2c1c, BARK, .003f, 3, .72f)), burnt = S.mat(skin(0x403025, 0x150d09, BARK, .004f, 3, .78f)), iron = S.mat(steel(0x56555c, 0x221d1a, .38f, .006f)), rust = S.mat(skin(0x6e4329, 0x2c1a11, METAL, .01f, 6, .66f)), hide = S.mat(skin(0x4a2f1f, 0x180d08, HIDE, .006f, 4, .5f)), light = S.mat(eyeMat(COLD, 7)), cap = S.mat([] { Mat m = steel(0x5a5657, 0x3a2016, .42f, .016f); m.freq = 3; m.metal = .8f; return m; }()); int ws[3] = {wood, pale, burnt};
  auto front = [](float z) { return .36f - .5f * z * z; }; auto face = [](float z) { return norm(V{1, 0, z}); };
  // in front two leaves of three boards, wider at the top than at the waist; behind, the boards of the back
  auto board = [&](int m, V c, V h, V f, V up, int cracks) { S.box(m, c, h, .01f, f, up); up = norm(up); f = norm(f); V sd = norm(cross(f, up)); for (int k = 0; k < 4; k++) S.cut(c + up * ((k % 2 ? 1 : -1) * (h.y + S.rng.r(-.01f, .02f))) + sd * (S.rng.r(-.8f, .8f) * h.z), {.1f, S.rng.r(.02f, .06f), .01f}, f, up); for (int k = 0; k < cracks; k++) S.box(0, c + f * h.x + up * (S.rng.r(-.6f, .6f) * h.y) + sd * (((k + S.rng.r(.2f, .8f)) / cracks * 1.7f - .85f) * h.z), {.008f, h.y * S.rng.r(.16f, .42f), .0028f}, .0015f, f, up + sd * S.rng.r(-.025f, .025f), true); }; // split at the ends, cracked along the grain
  const float top[3] = {1.13f, 1.36f, 1.17f}, low[3] = {.25f, .33f, .47f}; for (int s : {-1, 1}) for (int i = 0; i < 3; i++) { float z = s * (.096f + .16f * i), t = top[i] + S.rng.r(-.015f, .015f), b = low[i] + S.rng.r(-.03f, .03f); S.group(.0f, .01f); board(ws[(i + (s > 0 ? 1 : 0)) % 3], {front(z), (t + b) / 2, z}, {.034f, (t - b) / 2, .0765f}, face(z), {0, 1, s * .075f * i}, 4); }
  for (int i = 0; i < 7; i++) { float z = (i - 3) * .15f, t = 1.44f - .35f * z * z; S.group(.0f, .01f); board(burnt, {-.24f + .3f * z * z, (t + .5f) / 2, z}, {.028f, (t - .5f) / 2, .073f}, {1, 0, -.5f * z}, {0, 1, 0}, 0); } S.group(.006f); hoop(S, iron, {.0f, 1.37f, 0}, .225f, .5f, .03f, .4f, PI - 1.1f, PI + 1.1f, 10);
  // the light between them, and through the keyhole
  S.group(); S.box(light, {.33f, .69f, 0}, {.008f, .43f, .016f}, .004f); S.bolt({.39f, .28f, 0}, {.39f, 1.12f, 0}, COLD, 0, 1, .5f, .012f); for (float y : {.4f, .68f, .96f}) lamp(sh, {.45f, y, 0}, COLD * 2.2f, .13f, .03f); lamp(sh, {.08f, 1.08f, 0}, COLD * 6, .25f, .05f); S.halo({.1f, 1.08f, 0}, .14f, COLD, .3f);
  // strap hinges, their knuckles at the sides, nails through everything
  for (int s : {-1, 1}) for (float y : {.53f, 1.02f}) { std::vector<V> p, n; for (int k = 0; k <= 6; k++) { float z = s * (.14f + k * (y > 1 ? .07f : .062f)); p.push_back(V{front(z) + .042f, y, z}); n.push_back(face(z)); } S.group(.006f); for (int k = 0; k < 6; k++) S.box(iron, mix(p[k], p[k + 1], .5f), {.01f, .028f + .004f * k, len(p[k + 1] - p[k]) * .5f + .004f}, .006f, n[k] + n[k + 1], {0, 1, 0}); for (int e : {-1, 1}) S.horn(iron, p[0], V{0, e * .9f, -s * .5f}, V{0, e * .2f, s * 1.f}, .11f, .018f, 5); S.horn(iron, p[0], V{0, 0, -1.f * s}, V{0, 0, -1.f * s}, .06f, .024f, 2); S.cone(iron, p[6] + V{-.01f, -.085f, s * .02f}, p[6] + V{-.01f, .085f, s * .02f}, .038f, .038f); S.cone(rust, p[6] + V{-.01f, -.115f, s * .02f}, p[6] + V{-.01f, .115f, s * .02f}, .02f, .02f);
    S.group(); for (int k = 1; k < 6; k += 2) S.box(rust, p[k] + n[k] * .014f, {.014f, .019f, .019f}, .007f, n[k], V{0, 1, 1}); }
  S.group(); for (int s : {-1, 1}) for (int i = 0; i < 3; i++) for (float y : {.4f, .78f, 1.16f}) { float z = s * (.1f + .168f * i); if ((y > 1.1f && i != 1) || (i == 2 && y < .5f) || (s < 0 && i == 0)) continue; S.box(iron, {front(z) + .036f, y + .02f * (i % 2), z + .02f}, {.012f, .017f, .017f}, .006f, face(z), V{0, 1, .5f + .4f * i}); }
  { const float z = -.115f; V f = face(z), c{front(z) + .036f, .8f, z}; S.group(.004f, .004f); S.box(iron, c - V{0, .03f, 0}, {.008f, .135f, .05f}, .01f, f); S.cut(c - V{0, .115f, 0}, {.05f, .015f, .011f}, f); S.box(0, c - V{0, .137f, 0}, {.05f, .019f, .006f}, .002f, f, {0, 1, 0}, true); S.group(.004f); S.ell(iron, c + f * .02f + V{0, .05f, 0}, {.03f, .026f, .026f}, f); S.ring(iron, c + f * .034f - V{0, .03f, 0}, f + V{0, .2f, 0}, .082f, .0155f); S.group(); S.box(light, c + f * .002f - V{0, .125f, 0}, {.004f, .03f, .012f}, .002f, f); }
  // shoulders: an iron cap on a ring of short staves
  for (int s : {-1, 1}) { V up = norm(V{.12f, 1, s * .5f}), c{.0f, 1.33f, s * .49f}, x = norm(V{1, 0, 0} - up * up.x), z = cross(x, up) * (s > 0 ? 1.f : -1.f); auto rim = [&](float a) { return c - up * .03f + x * (std::cos(a) * .245f) + z * (std::sin(a) * .215f); };
    S.group(.012f, .01f); S.ell(cap, c, {.25f, .105f, .22f}, x, up); S.cut(c - up * .07f, {.225f, .1f, .195f}, x, up); S.group(.006f); for (int i = 0; i < 14; i++) S.cone(rust, rim(i * .449f), rim((i + 1) * .449f), .02f, .02f); for (int i = 0; i < 8; i++) { float t = -1.15f + i * .33f; auto q = [&](float t) { return c + up * (std::cos(t) * .108f) + z * (std::sin(t) * .223f); }; if (i < 7) S.cone(iron, q(t), q(t + .33f), .036f, .036f, 0, 1, .35f, norm(q(t + .16f) - c)); } for (int i = 0; i < 9; i++) { V p = rim(i * .5f - .6f); S.ell(iron, p + norm(p - c) * .012f + up * .012f, {.014f, .014f, .014f}); }
    S.group(); for (int i = 0; i < 6; i++) { float a = mix(-.45f, 2.5f, i / 5.f); V d{std::cos(a), 0, s * std::sin(a)}; S.box(ws[(i + (s > 0)) % 3], V{d.x * .235f, 1.185f - .02f * (i % 2), s * .5f + d.z * .225f}, {.022f, .13f + .02f * (i % 2), .07f}, .01f, d + V{0, .25f, 0}, V{0, 1, 0} - d * .25f); } // short staves round the arm, bound across
    float a0 = s > 0 ? -.65f : -2.7f, a1 = s > 0 ? 2.7f : .65f; S.group(.006f); hoop(S, iron, {0, 1.15f, s * .5f}, .275f, .265f, .03f, .4f, a0, a1, 12); S.group(); rivets(S, rust, {0, 1.15f, s * .5f}, .288f, .278f, .018f, 6, a0, a1); }
  S.group(.006f); for (int s : {-1, 1}) for (float y : {.92f, .64f}) { float w = y > .8f ? .53f : .49f; strap(S, hide, {{-.2f, y + .02f, s * w}, {.0f, y, s * (w + .05f)}, {.26f, y - .02f, s * (w - .05f)}}, {{-.3f, 0, 1.f * s}, {0, 0, 1.f * s}, {.5f, 0, 1.f * s}}, .035f, 6, .25f); }
}

/* ---------- banners ---------- */

inline void pole(Sculpt& S, int wood, int iron, V a, V b, float r) { S.group(.01f); S.cone(wood, a, b, r, r * .9f); S.ring(iron, mix(a, b, .05f), b - a, r, r * .3f); S.horn(iron, a, a - b, a - b, r * 4, r * 1.05f, 4); }

// A hound's skull with the fire still in it, over a cloth that smoulders at the hem.
inline void pack(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.6f, 1.55f}; sh.rimA = RIM_FLAME; sh.rimB = {.9f, 1.15f, 2.4f}; sh.yaw = 68; sh.pitch = 2; sh.low = -.05f; sh.high = 1.89f; sh.dx = .05f;
  int bone = S.mat(lit(skin(0xcfbd99, 0x5b4936, BONE, .007f, 2, .46f), EMBER * 5, .25f, 4)), tooth = S.mat(skin(0xd8c8a4, 0x7d6444, BONE, .002f, 3, .3f)), dark = S.mat(skin(0x0b0706, 0x050303, SMOOTH, 0, 1, .9f)), eye = S.mat(eyeMat(mix(FIRE, HOT, .35f), 9)), wood = S.mat(skin(0x4a372a, 0x1a110c, FUR, .008f, 1.3f, .7f)), iron = S.mat(steel(0x4a464a, 0x1f1917, .4f)), fur = S.mat(skin(0x7d6a5a, 0x2b211d, FUR, .003f, 2, .7f, 1)), tuft = S.mat(skin(0x1d1715, 0x0a0706, FUR, .003f, 2, .6f, 1)), cord = S.mat(skin(0x6b4a30, 0x2a1a10, HIDE, .003f, 7, .7f));
  Mat c = skin(0x98201a, 0x4d0e0b, CLOTH, .016f, 2.2f, .85f, .9f); int cloth = S.mat(c), hem = S.mat(lit(c, EMBER * 4, 0, 4, 0, .55f)), burn = S.mat(eyeMat(EMBER, 2.2f));
  pole(S, wood, iron, {-.1f, .15f, 0}, {-.1f, 1.5f, 0}, .046f); S.group(.01f); S.cone(wood, {-.03f, 1.08f, -.62f}, {-.03f, 1.08f, .62f}, .038f, .038f); for (int s : {-1, 1}) { S.ring(iron, {-.03f, 1.08f, s * .54f}, {0, 0, 1}, .04f, .014f); S.horn(iron, {-.03f, 1.08f, s * .62f}, {0, 0, 1.f * s}, {0, .6f, 1.f * s}, .12f, .04f, 4); } S.group(); wound(S, cord, {-.06f, 1.08f, -.07f}, {-.06f, 1.08f, .07f}, .068f, .015f, 5);
  rag(S, cloth, hem, {.02f, 1.07f, 0}, .44f, 12, .92f, .42f, .04f, .05f); const float hole[3][3] = {{.58f, .19f, .07f}, {.72f, -.2f, .05f}, {.44f, -.05f, .045f}}; for (auto& q : hole) S.cut({.04f, q[0], q[1]}, {.2f, q[2] * 1.4f, q[2] * .6f}, {1, 0, 0}, {0, 1, .3f}); int g = now(S); // burnt through in places
  S.group(); for (auto& q : hole) for (int i = 0; i < 11; i++) { float a = i * .571f; V n, p{1, q[0] + std::cos(a) * q[2] * 1.45f - std::sin(a) * q[2] * .2f, q[1] + std::sin(a) * q[2] * .66f + std::cos(a) * q[2] * .4f}; if (S.rng.u() < .8f && land(S, g, p, {-1, 0, 0}, n)) S.ell(burn, p, {.007f, .011f, .008f}); }
  // the skull looks past us: everything below is in its own frame
  const float k = 1.95f; V h{.06f, 1.57f, -.03f}, fw = norm({1, -.1f, .42f}), up = norm(V{.08f, 1, 0} - fw * dot(V{.08f, 1, 0}, fw)), sd = cross(fw, up); auto D = [&](float x, float y, float z) { return fw * x + up * y + sd * z; }; auto H = [&](float x, float y, float z) { return h + D(x, y, z) * k; }; auto E = [&](int m, V p, V r) { S.ell(m, p, r * k, fw, up); }; auto C = [&](V p, V r, V d) { S.cut(p, r * k, d, up); };
  S.group(.035f, .014f); E(bone, H(-.07f, .01f, 0), {.15f, .1f, .1f}); E(bone, H(.055f, .045f, 0), {.085f, .06f, .098f}); S.cone(bone, H(-.2f, .075f, 0), H(.0f, .112f, 0), .01f * k, .016f * k); S.cone(bone, H(.1f, -.005f, 0), H(.36f, -.06f, 0), .066f * k, .043f * k); E(bone, H(.35f, -.055f, 0), {.05f, .042f, .045f});
  for (int s : {-1, 1}) { E(bone, H(.17f, -.055f, s * .045f), {.13f, .04f, .034f}); S.tube(bone, {H(.15f, -.05f, s * .07f), H(.07f, -.055f, s * .135f), H(-.04f, -.035f, s * .145f), H(-.13f, -.01f, s * .095f)}, {.026f * k, .024f * k, .019f * k, .02f * k}, 8); E(bone, H(.06f, .07f, s * .078f), {.05f, .022f, .028f}); }
  for (int s : {-1, 1}) { C(H(.1f, .012f, s * .088f), {.052f, .043f, .045f}, D(.8f, .1f, s * .8f)); C(H(-.05f, -.0f, s * .138f), {.085f, .038f, .032f}, fw); C(H(.4f, -.035f, s * .019f), {.05f, .026f, .0165f}, D(1, -.25f, 0)); C(H(.22f, -.035f, s * .075f), {.018f, .008f, .02f}, fw); }
  C(H(-.02f, .1f, .03f), {.1f, .02f, .004f}, D(1, .1f, .35f)); C(H(.03f, .095f, -.045f), {.05f, .03f, .004f}, D(.6f, 0, -1)); // an old blow
  S.group(); E(dark, H(.05f, -.005f, 0), {.1f, .065f, .065f}); for (int s : {-1, 1}) { E(eye, H(.112f, .012f, s * .07f), {.02f, .019f, .019f}); S.halo(H(.15f, .012f, s * .1f), .05f, EMBER, 1.1f); lamp(sh, H(.15f, .01f, s * .11f), FIRE * 2.2f, .07f, .02f); }
  for (int s : {-1, 1}) { S.group(); S.horn(tooth, H(.335f, -.085f, s * .036f), D(.25f, -1, s * .1f), D(-.35f, -1, 0), .15f * k, .021f * k, 5); for (int i = 0; i < 3; i++) S.cone(tooth, H(.385f - .006f * i, -.09f, s * (.007f + .012f * i)), H(.39f, -.125f, s * (.007f + .012f * i)), .008f * k, .002f * k); const float up5[5][3] = {{.27f, .045f, .013f}, {.222f, .055f, .016f}, {.172f, .075f, .022f}, {.118f, .05f, .018f}, {.075f, .035f, .015f}}; for (auto& t : up5) { V p = H(t[0], -.08f, s * (.05f + (.27f - t[0]) * .1f)); S.cone(tooth, p, p + D(-.008f, -t[1], 0) * k, t[2] * k, .002f * k, 0, 1, .5f, sd); }
    S.group(.02f); S.tube(bone, {H(-.1f, -.055f, s * .1f), H(-.05f, -.15f, s * .098f), H(.1f, -.215f, s * .062f), H(.3f, -.245f, s * .02f)}, {.02f * k, .03f * k, .026f * k, .022f * k}, 9); S.cone(bone, H(-.05f, -.14f, s * .1f), H(-.03f, -.06f, s * .1f), .022f * k, .01f * k);
    S.group(); S.horn(tooth, H(.305f, -.225f, s * .027f), D(.3f, 1, s * .2f), D(-.25f, 1, 0), .115f * k, .018f * k, 5); const float low4[4][2] = {{.245f, .035f}, {.195f, .042f}, {.14f, .055f}, {.085f, .035f}}; for (auto& t : low4) { V p = H(t[0], -.2f + (.25f - t[0]) * .08f, s * (.032f + (.27f - t[0]) * .16f)); S.cone(tooth, p, p + D(-.004f, t[1], 0) * k, .015f * k, .002f * k, 0, 1, .5f, sd); } }
  lamp(sh, H(.16f, -.15f, 0), FIRE * 1.4f, .1f, .03f); // fire behind the teeth
  brush(S, fur, tuft, {{-.02f, 1.06f, .6f}, {.03f, .82f, .63f}, {.0f, .62f, .68f}, {.05f, .44f, .78f}}, .062f); brush(S, fur, tuft, {{.0f, 1.06f, -.5f}, {.06f, .78f, -.53f}, {.04f, .54f, -.57f}, {.1f, .3f, -.68f}}, .066f); brush(S, fur, tuft, {{-.04f, 1.06f, -.64f}, {-.02f, .88f, -.68f}, {-.05f, .72f, -.72f}, {.0f, .58f, -.82f}}, .052f);
}

// Crow feathers fanned out of a ring of bone, and the storm still jumping between the quills.
inline void feather(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.8f, 2.05f}; sh.rimA = RIM_STORM * 1.1f; sh.rimB = {1.1f, 1.45f, 3.1f}; sh.yaw = 72; sh.pitch = 2; sh.low = -.01f; sh.high = 1.97f; sh.dx = .07f;
  int vane[3] = {S.mat(skin(0x252c42, 0x0b0d16, SMOOTH, 0, 2, .42f, .9f)), S.mat(skin(0x1c2c48, 0x070b15, SMOOTH, 0, 2, .38f, .9f)), S.mat(skin(0x2c2644, 0x0d0a16, SMOOTH, 0, 2, .42f, .9f))}, shaft = S.mat(skin(0xb5a78d, 0x5a4e3e, BONE, .002f, 3, .4f)), bone = S.mat(skin(0xd2c29f, 0x6d5a40, BONE, .004f, 2, .42f)), wood = S.mat(skin(0x4a372a, 0x1a110c, FUR, .008f, 1.3f, .7f)), iron = S.mat(steel(0x45434a, 0x1f1a19, .4f)), hide = S.mat(skin(0x5a3a25, 0x20130b, HIDE, .004f, 6, .6f)), spark = S.mat(eyeMat(mix(VOLT, SPARK, .4f), 5)), dark = S.mat(skin(0x0b0b10, 0x050508, FUR, .01f, 2, .9f));
  V c{0, .7f, 0}; pole(S, wood, iron, {-.03f, .23f, 0}, {-.03f, .74f, 0}, .05f); S.group(); wound(S, hide, {-.03f, .28f, 0}, {-.03f, .53f, 0}, .052f, .017f, 8);
  for (int i = 0; i < 11; i++) { float a = mix(-1.5f, 1.5f, i / 10.f); V d{-.05f, std::cos(a), std::sin(a)}; plume(S, vane[i % 3], shaft, c + d * .1f + V{-.035f * (i % 2) - .03f, 0, 0}, d, {1, 0, std::sin(a) * .25f}, mix(1.08f, .8f, std::pow(std::fabs(a) / 1.5f, 1.5f)) * S.rng.r(.96f, 1.03f), .118f, .07f * a, 38); }
  for (int i = 0; i < 8; i++) { float a = mix(-1.3f, 1.3f, i / 7.f); V d{.1f, std::cos(a), std::sin(a)}; plume(S, vane[(i + 1) % 3], shaft, c + d * .1f + V{.03f + .025f * (i % 2), 0, 0}, d, {1, 0, std::sin(a) * .25f}, .56f * S.rng.r(.9f, 1.08f), .09f, .06f * a, 25); }
  S.group(); S.ell(dark, c + V{.03f, 0, 0}, {.05f, .13f, .13f}); S.group(.015f); S.ring(bone, c + V{.08f, 0, 0}, {1, 0, 0}, .165f, .036f); for (int i = 0; i < 9; i++) { float a = i * .698f + .2f; S.ell(bone, c + V{.085f, std::cos(a) * .17f, std::sin(a) * .17f}, {.036f, .042f, .036f}); } S.group(); for (float a : {.9f, 2.4f, 3.9f, 5.4f}) { V d{0, std::cos(a), std::sin(a)}; for (int j = -1; j <= 1; j++) S.ring(hide, c + V{.08f, 0, 0} + norm(d + cross({1, 0, 0}, d) * (.11f * j)) * .165f, cross({1, 0, 0}, d), .046f, .011f); }
  // sparks: a knot of them in the ring, others from quill to quill
  for (int i = 0; i < 6; i++) { float a = i * 1.05f + .3f; V d{0, std::cos(a), std::sin(a)}; arc(S, spark, c + V{.11f, 0, 0} + d * .135f, c + V{.12f, 0, 0} + S.rng.ball() * .03f, .03f, 4, .0068f); } S.ell(spark, c + V{.12f, 0, 0}, {.014f, .017f, .017f});
  for (int i = 0; i < 9; i++) { float a = mix(-1.25f, 1.25f, (i + .5f) / 9), b = a + (i % 2 ? .17f : -.17f), r = S.rng.r(.3f, .5f) + (i % 3 == 1 ? .2f : 0); arc(S, spark, c + V{.11f, std::cos(a) * .19f, std::sin(a) * .19f}, c + V{.1f, std::cos(b) * r, std::sin(b) * r}, .035f, 5, .0072f); V e = c + V{.12f, std::cos(b) * r, std::sin(b) * r}; if (i % 2) { S.halo(e, .05f, VOLT, .9f); lamp(sh, e + V{.06f, 0, 0}, VOLT * 2.5f, .1f, .02f); } }
  S.halo(c + V{.1f, 0, 0}, .09f, VOLT, .6f); lamp(sh, c + V{.2f, 0, 0}, VOLT * 3, .2f, .05f);
}

// A thunderstorm somebody corked. The bottle hangs in straps of iron.
inline void storm(Sculpt& S, Shot& sh) {
  sh.key = {1.6f, 1.75f, 2.1f}; sh.rimA = RIM_STORM; sh.rimB = {1.0f, 1.25f, 2.9f}; sh.yaw = 70; sh.pitch = 3; sh.low = .01f; sh.high = 1.99f;
  int iron = S.mat(steel(0x4c4a50, 0x211c1a, .38f, .006f)), rust = S.mat(skin(0x6a4026, 0x2c1a10, METAL, .008f, 6, .7f)), cloud = S.mat(skin(0x69748f, 0x1b2032, CLOTH, .035f, 2.4f, .95f, .8f)), deep = S.mat(skin(0x2a3346, 0x0b0e18, CLOTH, .03f, 2.4f, .95f, .6f)), cork = S.mat(skin(0x8a6c4a, 0x44311f, ROCK, .006f, 4, .85f)), wood = S.mat(skin(0x54422f, 0x1f150e, FUR, .009f, 1.3f, .7f)), wax = S.mat(skin(0x6a1a15, 0x2e0908, SMOOTH, .008f, 3, .28f)), fork = S.mat(eyeMat(mix(VOLT, SPARK, .35f), 8)), sea = S.mat(skin(0x16202c, 0x080c14, SMOOTH, .02f, 5, .12f)), cord = S.mat(skin(0x6b4b32, 0x2a1a10, HIDE, .003f, 7, .7f));
  const V c{.04f, .75f, .16f}; const float R = .58f;
  // the glass: a fat belly, a short neck, a lip, a heavy foot
  S.glass = std::make_shared<Sculpt>(); Sculpt& G = *S.glass; Mat gm = skin(0xffffff, 0xffffff, SMOOTH, .006f, 1.6f, .13f, 2.6f); gm.c1 = {.9f, .95f, .955f}; gm.c2 = {.05f, .085f, .1f}; gm.through = .22f; int gl = G.mat(gm);
  G.group(.12f); G.ell(gl, c, {R, .46f, R}); G.ell(gl, c + V{0, -.28f, 0}, {R * .9f, .18f, R * .9f}); G.cone(gl, c + V{0, .36f, 0}, c + V{0, .6f, 0}, .2f, .15f); G.group(.03f); G.ring(gl, c + V{0, .61f, 0}, {0, 1, 0}, .145f, .034f);
  // the storm: a shelf of cloud under the shoulders, forks out of it, the water it stands over
  S.group(.09f); for (int i = 0; i < 24; i++) { float a = i * 2.399f, r = .4f * std::sqrt((i + .5f) / 24), y = .22f - .26f * r + S.rng.r(-.05f, .05f); S.ell(i % 3 ? cloud : deep, c + polar(a, r, y), {S.rng.r(.09f, .15f), S.rng.r(.07f, .11f), S.rng.r(.09f, .15f)}); }
  S.group(.02f); S.ell(sea, c + V{0, -.37f, 0}, {.46f, .05f, .46f});
  S.group(); { const std::vector<V> big{{.2f, .1f, .1f}, {.24f, .0f, .17f}, {.24f, -.06f, .04f}, {.25f, -.17f, .1f}, {.24f, -.22f, .0f}, {.25f, -.35f, .03f}}, fine{{-.1f, .1f, -.16f}, {-.06f, .0f, -.24f}, {-.05f, -.08f, -.15f}, {.0f, -.2f, -.26f}, {.02f, -.35f, -.23f}}; // one near, one far, both branching
    auto bolt = [&](const std::vector<V>& p, float w) { for (size_t i = 0; i + 1 < p.size(); i++) { float t = float(i) / p.size(); arc(S, fork, c + p[i], c + p[i + 1], .012f, 3, w * (1.1f - .5f * t)); if (i == 1 || i == 3) arc(S, fork, c + p[i], c + p[i] + V{.02f, -.17f, (i == 1 ? 1 : -1) * .16f}, .022f, 5, w * .5f); } lamp(sh, c + p[1] + V{.06f, 0, 0}, VOLT * 3, .18f, .04f); lamp(sh, c + p.back() + V{.04f, .07f, 0}, VOLT * 2, .14f, .03f); }; bolt(big, .0125f); bolt(fine, .009f); }
  lamp(sh, c + V{.34f, .1f, .28f}, VOLT * 1.6f, .12f, .05f); lamp(sh, c + V{.3f, .12f, -.25f}, VOLT * 2, .14f, .05f); S.halo(c + V{.1f, -.08f, 0}, .2f, VOLT, .45f); S.halo(c + V{.1f, .14f, .16f}, .1f, VOLT, .6f);
  // cork and wax
  S.group(.01f); S.cone(cork, c + V{0, .58f, 0}, c + V{0, .7f, 0}, .11f, .125f); S.group(.03f); S.ell(wax, c + V{0, .735f, 0}, {.145f, .055f, .145f}); for (int i = 0; i < 9; i++) { V p = c + polar(i * .7f, .135f, .72f); S.cone(wax, p, p - V{0, S.rng.r(.06f, .2f), 0}, .027f, .02f); }
  // straps, hoops and the loop it hangs by
  auto out = [&](float y) { float q = std::min(1.f, std::fabs(y) / .46f); return std::max(R * std::sqrt(1 - q * q), y > 0 ? .18f : .36f) + .03f; }; S.group(.006f); for (int i = 0; i < 5; i++) { float a = i * 1.2566f + .62f; for (int j = 0; j < 11; j++) { float y = mix(-.4f, .44f, j / 11.f), z = mix(-.4f, .44f, (j + 1) / 11.f); S.cone(iron, c + polar(a, out(y), y), c + polar(a, out(z), z), .03f, .03f, 0, 1, .35f, polar(a, 1, (y + z) * .8f)); } for (float y : {-.3f, .0f, .3f}) S.ell(rust, c + polar(a, out(y) + .012f, y), {.016f, .016f, .016f}); }
  S.ring(iron, c + V{0, .45f, 0}, {0, 1, 0}, .2f, .032f); S.ring(iron, c + V{0, -.42f, 0}, {0, 1, 0}, .38f, .045f);
  for (int s : {-1, 1}) S.tube(iron, {c + V{0, .45f, s * .2f}, c + V{0, .68f, s * .24f}, c + V{0, .88f, s * .12f}, c + V{0, .93f, 0}}, {.02f, .02f, .02f, .024f}, 9);
  // the crook
  pole(S, wood, iron, {-.1f, .3f, -.67f}, {-.06f, 1.35f, -.62f}, .055f); S.group(.01f); S.tube(iron, {{-.06f, 1.3f, -.62f}, {-.04f, 1.6f, -.58f}, {.0f, 1.84f, -.32f}, {.03f, 1.88f, .02f}, {.04f, 1.77f, .18f}, {.04f, 1.67f, .16f}, {.04f, 1.66f, .08f}}, {.055f, .05f, .044f, .037f, .03f, .024f, .01f}, 22); S.group(); wound(S, cord, {-.06f, 1.18f, -.625f}, {-.06f, 1.36f, -.62f}, .061f, .017f, 6);
}

// An angler's lamp on its own spine, with the jaw it used to light. Somebody has bound it to a stick.
inline void lure(Sculpt& S, Shot& sh) {
  sh.key = {1.6f, 1.75f, 1.95f}; sh.rimA = RIM_TIDE; sh.rimB = {1.0f, 1.0f, 2.4f}; sh.yaw = 24; sh.pitch = 3; sh.low = .04f; sh.high = 2.09f; sh.dx = -.07f; sh.mid = -.06f;
  int hide = S.mat(lit(skin(0x2c3d4d, 0x0b1118, HIDE, .012f, 2.5f, .24f), DEEP * 4, .35f, 3.4f)), bone = S.mat(skin(0xa9b2ac, 0x465156, BONE, .006f, 2, .36f)), tooth = S.mat([] { Mat m = lit(skin(0xd9e6e6, 0x7c9299, SMOOTH, .002f, 2, .08f), DEEP * 1.3f, 0, 1, .05f, .16f); m.through = .6f; return m; }()), bulb = S.mat(eyeMat(mix(GLIM, V{1, 1, 1}, .2f), 7)), vein = S.mat(eyeMat(GLIM, 7)), gum = S.mat(skin(0x54263a, 0x1f0c14, SMOOTH, .012f, 4, .2f)), dot = S.mat(eyeMat(DEEP, 5)), web = S.mat([] { Mat m = lit(skin(0x223c52, 0x0c1722, HIDE, .004f, 4, .25f), DEEP * 2.5f, .5f, 5, .02f); m.through = .5f; return m; }()), wood = S.mat(skin(0x54432f, 0x1f150e, FUR, .008f, 1.3f, .7f)), iron = S.mat(steel(0x4a4c52, 0x1f1c1b, .4f)), cord = S.mat(skin(0x76593c, 0x2e1e12, HIDE, .003f, 7, .7f));
  const std::vector<V> sp{{-.5f, .3f, 0}, {-.62f, .62f, 0}, {-.67f, 1.02f, 0}, {-.56f, 1.46f, 0}, {-.2f, 1.78f, 0}, {.28f, 1.84f, 0}, {.58f, 1.62f, 0}}; const V lp{.6f, 1.3f, 0};
  pole(S, wood, iron, {-.48f, .25f, 0}, {-.55f, .5f, 0}, .05f); S.group(); wound(S, cord, {-.5f, .32f, 0}, {-.55f, .5f, 0}, .06f, .017f, 7);
  S.group(.014f); S.tube(hide, sp, {.045f, .05f, .05f, .045f, .036f, .026f, .016f}, 24); S.group(.012f); std::vector<V> tips; const int N = 22; // vertebrae, each with its thorn, and a torn skin between the thorns
  for (int i = 0; i < N; i++) { float t = i / float(N), r = mix(.088f, .034f, t); V p = S.curve(sp, t), d = norm(S.curve(sp, t + .02f) - p), n{d.y, -d.x, 0}; S.ell(bone, p, {r * .52f, r, r}, d); float L = (.1f + .17f * std::sin(PI * clamp(t * 1.15f))) * (i % 2 ? 1 : .8f); S.horn(bone, p - n * (r * .6f), -n - d * .1f, -n - d * .7f, L, r * .34f, 4); tips.push_back(spine(p - n * (r * .6f), -n - d * .1f, -n - d * .7f, L, .86f)); }
  S.group(); for (int i = 2; i + 1 < N - 3; i++) { V a = S.curve(sp, i / float(N)), b = S.curve(sp, (i + 1) / float(N)); V q = mix(mix(a, b, .5f), mix(tips[i], tips[i + 1], .5f), S.rng.r(.4f, .75f)); S.tri(web, a, tips[i], q, .004f); S.tri(web, b, tips[i + 1], q, .004f); S.tri(web, a, b, q, .004f); }
  // the lamp: a bulb of clear skin, and what burns in it
  S.glass = std::make_shared<Sculpt>(); Mat gm = skin(0xffffff, 0xffffff, SMOOTH, .004f, 2, .12f, 2.4f); gm.c1 = {.82f, .94f, .98f}; gm.c2 = {.1f, .3f, .42f}; gm.through = .25f; S.glass->group(.05f); int gl = S.glass->mat(gm); S.glass->ell(gl, lp, {.2f, .215f, .2f}); S.glass->cone(gl, lp + V{0, .16f, 0}, lp + V{-.01f, .26f, 0}, .08f, .05f);
  S.group(.012f); for (int i = 0; i < 7; i++) S.horn(hide, lp + V{-.01f, .27f, 0}, polar(i * .898f, 1, -.1f), polar(i * .898f, .25f, -1), .3f, .024f, 6); S.ell(hide, lp + V{-.01f, .27f, 0}, {.07f, .06f, .07f});
  S.group(.03f); S.ell(bulb, lp - V{0, .015f, 0}, {.085f, .1f, .085f}); S.group(); for (int i = 0; i < 9; i++) { V d = norm(polar(i * 2.399f, 1, mix(-.8f, .9f, i / 8.f))); arc(S, vein, lp + d * .07f, lp + d * .175f, .014f, 3, .007f); } S.halo(lp, .3f, DEEP, 1.3f); S.halo(lp, .14f, GLIM, 1.1f); lamp(sh, lp - V{.02f, .27f, 0}, GLIM * 7, .42f, .09f); lamp(sh, lp + V{-.3f, .1f, -.14f}, GLIM * 3, .3f, .06f);
  // the jaw: two long bones under wet skin, gums, and teeth like splinters of glass
  auto J = [&](float a, float up) { return V{.06f + .5f * std::cos(a), .5f + .075f * (1 - std::cos(a)) + up, .31f * std::sin(a)}; }; S.group(.05f); for (int s : {-1, 1}) { std::vector<V> p{{-.64f, .86f, s * .05f}, {-.52f, .68f, s * .17f}, J(s * 2.1f, 0), J(s * 1.5f, -.01f), J(s * .8f, -.01f), J(0, -.02f)}; S.tube(hide, p, {.06f, .075f, .085f, .085f, .08f, .085f}, 15); } S.ell(hide, {.5f, .43f, 0}, {.09f, .07f, .1f}); S.ell(bone, {-.64f, .87f, 0}, {.08f, .1f, .12f});
  S.group(.03f); for (int i = 0; i < 17; i++) { float a = (i - 8) / 8.f * 2.25f; S.ell(gum, J(a, .065f), {.05f, .036f + .008f * (i % 2), .05f}); } S.ell(gum, {-.08f, .5f, 0}, {.42f, .05f, .2f});
  S.group(.004f); for (int i = 0; i < 17; i++) { float a = (i - 8) / 8.f * 2.2f, L = (.43f - .24f * std::pow(std::fabs(a) / 2.2f, 1.3f)) * (i % 2 ? .72f : 1) * S.rng.r(.9f, 1.1f); V p = J(a, .075f); S.horn(tooth, p, {.55f * std::cos(a), 1, .4f * std::sin(a)}, {-.6f, 1, -.1f * std::sin(a)}, L, .037f, 6); if (i % 2) S.horn(tooth, p - V{.05f * std::cos(a), 0, .05f * std::sin(a)}, {-.2f, 1, 0}, {-.7f, 1, 0}, L * .5f, .024f, 4); }
  S.group(); for (int i = 0; i < 9; i++) { float a = -2.1f + i * .33f; V n = norm(V{std::cos(a), -.15f, std::sin(a) * 1.5f}); S.ell(dot, J(a, -.02f) + n * .083f, V{.008f, .016f, .016f} * (i % 2 ? .7f : 1), n); } // small lights along the lip
}

// A standard nobody has dared to snuff: pale candles crowd on it, and one of them burns violet.
inline void votive(Sculpt& S, Shot& sh) {
  sh.key = {1.35f, 1.3f, 1.4f}; sh.rimA = RIM_FLAME; sh.rimB = {.8f, 1.05f, 2.3f}; sh.yaw = 68; sh.pitch = 7; sh.low = -.1f; sh.high = 1.93f; sh.dx = .02f;
  const V VIO = rgb(0x8a3cff); Mat w = lit(skin(0xe0d0aa, 0x947c54, SMOOTH, .007f, 2, .3f), rgb(0xff9a48) * 1.5f, 0, 4, 0, .5f); w.through = .25f; int wax = S.mat(w), cold = S.mat(skin(0xd2c29c, 0x7a6746, SMOOTH, .008f, 2, .28f)), wick = S.mat(skin(0x0c0808, 0x050303, SMOOTH, 0, 1, .9f)), wood = S.mat(skin(0x50392c, 0x1b110b, FUR, .008f, 1.3f, .72f)), iron = S.mat(steel(0x51463c, 0x211914, .42f)); w.glow = VIO * 1.2f; w.c1 = rgb(0xd6c8c0); w.c2 = rgb(0x85716e); int vio = S.mat(w), lick[2][7]; const float fire[7][2] = {{.95f, .9f}, {.55f, 1.6f}, {.08f, 2.3f}, {.1f, 2.3f}, {.3f, 2.1f}, {.58f, 1.8f}, {.85f, 1.5f}}; for (int i = 0; i < 7; i++) { lick[0][i] = S.mat(eyeMat(mix(rgb(0xffe0a8), rgb(0xff8a30), fire[i][0]), fire[i][1])); lick[1][i] = S.mat(eyeMat(mix(rgb(0xdcc8ff), VIO, fire[i][0]), fire[i][1] * 1.3f)); } // dim at the foot, pale in the belly, coloured at the point
  const float Y = .74f; pole(S, wood, iron, {0, .16f, 0}, {0, Y, 0}, .058f); S.group(.01f); S.box(wood, {0, Y, 0}, {.2f, .05f, .7f}, .015f); for (int s : {-1, 1}) { S.box(iron, {0, Y, s * .55f}, {.204f, .055f, .035f}, .01f); S.tube(iron, {{0, .38f, 0}, {.0f, .42f, s * .24f}, {0, Y - .05f, s * .46f}}, {.024f, .024f, .024f}, 9); S.ring(iron, {.02f, Y - .02f, s * .74f}, {1, 0, .2f}, .05f, .013f); }
  S.group(.06f); S.ell(cold, {.03f, Y + .06f, 0}, {.19f, .05f, .64f}); for (int i = 0; i < 17; i++) { float z = (i - 8) * .081f + S.rng.r(-.02f, .02f), L = (i % 3 == 1 ? .36f : i % 3 ? .2f : .1f) * S.rng.r(.8f, 1.2f); S.cone(cold, {.17f, Y + .05f, z}, {.215f, Y - .03f, z}, .04f, .036f); S.cone(cold, {.215f, Y - .03f, z}, {.21f, Y - .06f - L, z}, .034f, .007f); } // what has run over the edge
  // {x, z, height, radius}: no two alike, and never in order
  const float c[22][4] = {{-.1f, -.6f, .2f, .05f}, {-.11f, -.47f, .42f, .055f}, {-.09f, -.34f, .3f, .046f}, {-.12f, -.21f, .58f, .06f}, {-.1f, -.07f, .44f, .05f}, {-.12f, .06f, .5f, .052f}, {-.1f, .36f, .36f, .05f}, {-.1f, .48f, .5f, .056f}, {-.09f, .61f, .26f, .05f},
    {.0f, -.54f, .13f, .046f}, {.01f, -.41f, .24f, .05f}, {.0f, -.28f, .36f, .046f}, {.0f, -.14f, .22f, .05f}, {.0f, .0f, .32f, .048f}, {.01f, .42f, .2f, .05f}, {.0f, .55f, .13f, .046f}, {.1f, -.47f, .08f, .05f}, {.11f, -.33f, .14f, .045f}, {.1f, -.2f, .07f, .05f}, {.11f, -.05f, .17f, .046f}, {.1f, .34f, .1f, .05f}, {-.02f, .21f, .62f, .075f}};
  for (int i = 0; i < 22; i++) { auto& q = c[i]; bool v = i == 21; float r = q[3]; V a{q[0], Y + .06f, q[1]}, b = a + V{S.rng.r(-.03f, .03f), q[2], S.rng.r(-.035f, .035f)}; S.group(.02f, .012f); S.cone(v ? vio : wax, a, b, r * 1.12f, r); for (int d = 0; d < 3; d++) { V o = polar(S.rng.r(-1.3f, 1.3f) + (d == 2 ? 2 : 0), r * .96f, 0); float l = q[2] * S.rng.r(.25f, .75f); S.cone(v ? vio : wax, b + o + V{0, r * .4f, 0}, b + o - V{0, l, 0}, r * .24f, r * .3f, .95f, .4f); } S.cut(b + V{0, r * 1.05f, 0}, {r * .7f, r * .5f, r * .7f});
    V t = b + V{0, r * .55f, 0}, lean{0, 0, S.rng.r(-.03f, .03f)}; S.group(); S.cone(wick, t, t + V{0, .05f, .006f}, .007f, .005f); float h = v ? .36f : S.rng.r(.17f, .25f), f = v ? .046f : .03f; auto F = [&](float u) { return t + V{0, .045f + h * u, 0} + lean * (u * u); }; // each flame a drop
    S.group(.012f); const float fu[8] = {.02f, .09f, .2f, .34f, .48f, .63f, .8f, 1}, fr[8] = {.35f, .76f, 1, .97f, .78f, .53f, .28f, .04f}; for (int j = 0; j < 7; j++) S.cone(lick[v][j], F(fu[j]), F(fu[j + 1]), f * fr[j], f * fr[j + 1]); S.flame(F(0), F(1.3f), f * 2.2f, f * .5f, v ? VIO : FIRE, v ? VIO : EMBER, .5f, .8f); if (v) { S.halo(F(.4f), .15f, VIO, 1.2f); lamp(sh, F(.4f) + V{.14f, 0, 0}, VIO * 9, .22f, .05f); } }
  lamp(sh, {.14f, Y + .62f, -.4f}, FIRE * 2, .28f, .1f); lamp(sh, {.2f, Y + .5f, -.05f}, FIRE * 2, .28f, .1f); lamp(sh, {.14f, Y + .6f, .5f}, FIRE * 2, .28f, .1f); S.halo({0, Y + .5f, 0}, .4f, EMBER, .2f);
}

// Somebody is counting. The newest notches are still hot.
inline void tally(Sculpt& S, Shot& sh) {
  sh.key = {1.7f, 1.65f, 1.65f}; sh.rimA = {3.4f, .8f, .55f}; sh.rimB = {.95f, 1.25f, 2.5f}; sh.yaw = 70; sh.pitch = 2; sh.low = .03f; sh.high = 1.86f; sh.dx = -.03f;
  int w[3] = {S.mat(skin(0x94714c, 0x46311f, BARK, .0025f, 2.2f, .66f)), S.mat(skin(0x6e5037, 0x2e1d12, BARK, .003f, 2, .7f)), S.mat(skin(0xac8f68, 0x5c462f, BARK, .0025f, 2.4f, .62f))}, hot = S.mat(eyeMat(rgb(0xff2412), 7)), str = S.mat(skin(0xb0201a, 0x4c0c09, CLOTH, .002f, 10, .7f, .6f)), bone = S.mat([] { Mat m = skin(0xc2b392, 0x6b5a42, BONE, .003f, 3, .42f); m.through = .16f; return m; }());
  // seven sticks, fanned, each cut along one edge; on three of them somebody was at work just now
  const float turn[7] = {-.56f, -.37f, -.18f, .01f, .19f, .38f, .58f}, tall[7] = {1.24f, 1.56f, 1.38f, 1.64f, 1.42f, 1.6f, 1.2f}; const float hw = .08f;
  for (int i = 0; i < 7; i++) {
    float L = tall[i], e = i % 2 ? 1 : -1; V d = norm(V{0, std::cos(turn[i]), std::sin(turn[i])}), side = norm(cross(d, {1, 0, 0})), a = V{(i % 2 ? .07f : -.03f) + .01f * (i % 3), .66f, std::sin(turn[i]) * .12f} - d * (.5f - .05f * (i % 3)), f{1, 0, .25f * turn[i]};
    S.group(0, .006f); S.box(w[i % 3], a + d * (L / 2), {.034f, L / 2, hw}, .01f, f, d); S.cut(a + d * (L + .02f) + side * (hw * e), {.1f, .07f, .05f}, {1, 0, 0}, d + side * (.6f * e)); S.cut(a - d * .01f - side * (hw * .7f * e), {.1f, .05f, .04f}, {1, 0, 0}, d); // split ends
    for (int k = 0; k < 4; k++) S.box(0, a + d * (L * (.3f + .2f * k + S.rng.r(-.08f, .08f))) + side * (S.rng.r(-.6f, .6f) * hw) + norm(f) * .034f, {.007f, S.rng.r(.1f, .26f), .0025f}, .0015f, f, d + side * S.rng.r(-.03f, .03f), true); int n = int((L - .76f) / .086f), last = n - (i == 1 || i == 5 ? 5 : i == 3 ? 3 : 0); auto at = [&](int k) { return a + d * (.68f + .086f * k) + side * (hw * e); }; for (int k = 0; k < n; k++) S.box(0, at(k), {.08f, .022f, .022f}, .002f, {1, 0, 0}, d + side, true);
    S.group(); for (int k = last; k < n; k++) S.box(hot, at(k) - side * (.024f * e), {.033f, .0125f, .0125f}, .002f, f, d + side); if (last < n) { V c = mix(at(last), at(n - 1), .5f); S.halo(c + V{.05f, 0, 0}, .1f, BLOOD, .35f); lamp(sh, c + side * (.05f * e) + V{.09f, 0, 0}, BLOOD * 4, .13f, .03f); }
  }
  // red string round all of it, a knot, and what hangs on it
  S.group(); for (float y : {.54f, .76f}) for (int i = 0; i < 6; i++) { V c{.02f, y + i * .027f + S.rng.r(-.004f, .004f), S.rng.r(-.006f, .006f)}; hoop(S, str, c, .125f, .205f + .006f * std::fabs(i - 2.5f), .0155f, .9f, -PI, PI, 12); }
  S.group(.01f); S.ell(str, {.17f, .66f, .03f}, {.04f, .045f, .05f}); for (int s : {-1, 1}) S.tube(str, {{.17f, .66f, .03f}, {.22f, .72f, .03f + s * .11f}, {.2f, .62f, .03f + s * .13f}, {.18f, .645f, .03f + s * .02f}}, {.013f, .014f, .014f, .012f}, 9);
  const float tag[6][4] = {{-.72f, .6f, .3f, .0f}, {-.48f, .46f, .2f, .5f}, {-.24f, .4f, -.1f, .2f}, {.17f, .41f, .15f, .8f}, {.44f, .48f, -.25f, .3f}, {.69f, .62f, -.3f, .6f}};
  for (auto& t : tag) { V a{.14f, .58f + .12f * t[3], t[0] * .3f}, b{.2f, t[1], t[0]}, d = norm(V{0, -1, t[2] * .5f}), f = norm(V{1, .12f, t[2]}), sd = norm(cross(f, d)); S.group(.004f); S.tube(str, {a, mix(a, b, .5f) + V{.05f, .05f, 0}, b + f * .012f, b + d * .035f}, {.0105f, .0105f, .0105f, .009f}, 8); // slips of bone, thin enough for light to come through, broken below, scored like the sticks
    S.group(.02f, .004f); S.cone(bone, b + d * .045f, b + d * .22f, .05f, .068f, 0, 1, .12f, f); S.cut(b + d * .03f, {.05f, .014f, .014f}, f); S.box(0, b + d * .345f, {.05f, .07f, .2f}, .002f, f, d + sd * (1.1f * t[3] - .45f), true); S.cut(b + d * .2f + sd * (t[3] > .4f ? .075f : -.075f), {.05f, .03f, .02f}, f, d); int n = 2 + int(t[3] * 5) % 4; for (int k = 0; k < n; k++) S.box(0, b + d * (.14f + .03f * k) + f * .009f + sd * .03f, {.005f, .034f - .006f * (k % 2), .005f}, .001f, f, sd + d * .2f, true); }
}

// The bell of a drowned chapel. Something in it still answers.
inline void bell(Sculpt& S, Shot& sh) {
  sh.key = {1.6f, 1.65f, 1.7f}; sh.rimA = {.5f, 2.6f, 2.9f}; sh.rimB = {1.0f, 1.1f, 2.2f}; sh.yaw = 64; sh.pitch = -11; sh.low = 0; sh.high = 1.95f; sh.dx = -.01f;
  int bronze = S.mat([] { Mat m = skin(0x8a5f2e, 0x2f6a58, METAL, .01f, 3, .4f); m.metal = .6f; return m; }()), old = S.mat([] { Mat m = skin(0x5a9a82, 0x2a4a3e, METAL, .008f, 5, .58f); m.metal = .35f; return m; }()), wood = S.mat(skin(0x58463a, 0x1f1610, FUR, .01f, 1.3f, .76f)), beam = S.mat(skin(0x5c4a3d, 0x211811, BARK, .004f, 1.6f, .78f)), iron = S.mat(steel(0x4c4845, 0x241b15, .5f)), weed = S.mat(skin(0x3a7048, 0x10261a, SMOOTH, .004f, 2, .2f)), core = S.mat(eyeMat(TEAL, 6)), seam[3] = {S.mat(eyeMat(TEAL, 3.4f)), S.mat(eyeMat(TEAL, 1.9f)), S.mat(eyeMat(TEAL, .9f))};
  const V c{.1f, .84f, 0}; auto R = [](float y) { return y > .42f ? .27f : y > .1f ? mix(.32f, .27f, (y - .1f) / .32f) : y > -.16f ? mix(.42f, .32f, (y + .16f) / .26f) : mix(.5f, .43f, clamp((y + .34f) / .18f)); }; auto P = [&](float a, float y, float d) { return c + V{std::cos(a) * (R(y) + d), y, std::sin(a) * (R(y) + d)}; };
  pole(S, wood, iron, {-.3f, .3f, 0}, {-.3f, 1.82f, 0}, .055f); S.group(.0f, .01f); S.box(beam, {-.06f, 1.74f, 0}, {.09f, .09f, .72f}, .016f); for (int i = 0; i < 14; i++) S.box(0, {i % 2 ? .03f : -.06f + S.rng.r(-.06f, .06f), i % 2 ? 1.74f + S.rng.r(-.07f, .07f) : i % 4 ? 1.65f : 1.83f, S.rng.r(-.6f, .6f)}, {.01f, .0035f, S.rng.r(.08f, .24f)}, .002f, i % 2 ? V{1, 0, 0} : V{0, 1, 0}, i % 2 ? V{0, 1, .02f} : V{1, 0, .03f}, true); for (int s : {-1, 1}) S.cut({-.06f, 1.74f + .05f * s, .74f * s}, {.15f, .05f, .07f}); S.group(.01f); for (int s : {-1, 1}) { S.box(iron, {-.06f, 1.74f, s * .56f}, {.1f, .1f, .03f}, .01f); S.ell(iron, {.045f, 1.74f, s * .56f}, {.02f, .022f, .022f}); }
  S.group(.05f, .006f); S.ell(bronze, c + V{0, .5f, 0}, {.27f, .16f, .27f}); S.cone(bronze, c + V{0, .42f, 0}, c + V{0, .1f, 0}, .27f, .32f); S.cone(bronze, c + V{0, .1f, 0}, c + V{0, -.16f, 0}, .32f, .42f); S.ring(bronze, c + V{0, -.3f, 0}, {0, 1, 0}, .47f, .055f); S.cone(bronze, c + V{0, -.1f, 0}, c + V{0, -.18f, 0}, .42f, .46f); S.box(0, c + V{0, -.77f, 0}, {1, .42f, 1}, .01f, {1, 0, 0}, {0, 1, 0}, true); S.cut(c + V{0, -.1f, 0}, {.37f, .6f, .37f}); S.cut(c + V{0, -.34f, 0}, {.43f, .2f, .43f});
  // the crack: from the lip upwards, in jerks, with light behind it
  const float k[7][3] = {{-.1f, -.37f, .032f}, {-.17f, -.22f, .026f}, {-.05f, -.15f, .021f}, {-.2f, .0f, .016f}, {-.1f, .07f, .012f}, {-.26f, .24f, .007f}, {-.2f, .31f, .003f}};
  auto slit = [&](V a, V b, float w) { V d = norm(b - a), n = norm(V{a.x - c.x + b.x - c.x, .2f, a.z + b.z}); S.box(0, (a + b) * .5f, {.12f, len(b - a) * .5f + w * .6f, w}, .002f, n, d, true); }; for (int i = 0; i < 6; i++) slit(P(k[i][0], k[i][1], 0), P(k[i + 1][0], k[i + 1][1], 0), k[i][2]);
  S.group(); for (int i = 0; i < 6; i++) S.cone(seam[i / 2], P(k[i][0], k[i][1], -.045f), P(k[i + 1][0], k[i + 1][1], -.045f), k[i][2] + .004f, k[i + 1][2] + .004f);
  S.group(.004f); for (float y : {.35f, .3f, .0f, -.1f}) for (int i = 0; i < 30; i++) { float a = i * .2094f, b = a + .2094f, m = std::remainder(a + .105f + .2f, 2 * PI); if (y < .2f && std::fabs(m) < .16f) continue; S.cone(old, P(a, y, .012f), P(b, y, .012f), .0135f, .0135f); } // beading, broken where the crack runs
  S.group(.01f); for (int s : {-1, 1}) S.tube(bronze, {c + V{0, .6f, s * .05f}, c + V{0, .74f, s * .13f}, c + V{0, .84f, s * .06f}, c + V{0, .84f, 0}}, {.032f, .032f, .032f, .032f}, 8); S.group(.006f); S.tube(iron, {{-.05f, 1.87f, -.07f}, {.06f, 1.85f, -.05f}, {.1f, 1.67f, 0}, {.06f, 1.85f, .05f}, {-.05f, 1.87f, .07f}}, {.02f, .02f, .02f, .02f, .02f}, 12);
  S.group(.01f); S.cone(iron, c + V{0, .3f, 0}, c + V{.03f, -.34f, .02f}, .02f, .022f); S.ell(core, c + V{.03f, -.39f, .02f}, {.08f, .09f, .08f}); S.halo(c + V{.03f, -.37f, .02f}, .17f, TEAL, 1.2f); lamp(sh, c + V{.0f, -.22f, 0}, TEAL * 7, .3f, .1f); S.halo(P(-.2f, -.1f, .03f), .09f, TEAL, .7f); lamp(sh, P(-.2f, -.05f, .1f), TEAL * 1.6f, .12f, .04f);
  S.group(); for (int i = 0; i < 5; i++) { const float at[5] = {.5f, 1.4f, 2.6f, 3.5f, 4.6f}; int j = int(at[i]); float t = at[i] - j; V p = P(mix(k[j][0], k[j + 1][0], t), mix(k[j][1], k[j + 1][1], t), -.01f); S.horn(weed, p, {1, .1f, S.rng.r(-.5f, .5f)}, {.06f, -1, S.rng.r(-.25f, .25f)}, S.rng.r(.2f, .36f), .02f, 7, .3f, {1, 0, .3f}); }
  for (int i = 0; i < 13; i++) { float z = i < 8 ? S.rng.r(.3f, .68f) : S.rng.r(-.7f, -.35f); S.horn(weed, {.03f, 1.8f, z}, {1, .2f, S.rng.r(-.4f, .4f)}, {0, -1, S.rng.r(-.2f, .2f)}, S.rng.r(.2f, .44f), .021f, 6, .3f, {1, 0, .3f}); } // weed dried onto the beam
}
// Everything is modelled about two units high and then blown up: the tracer keeps every shape within a fixed tenth of a unit of a surface at hand, so a larger figure is quicker to draw.
inline void swell(Sculpt& S, float k) {
  for (auto& q : S.prims) { q.a = q.a * k; q.b = q.k == CONE || q.k == TRI || q.k == ELL || q.k == BOX ? q.b * k : V{q.b.x, q.b.y * k, q.b.z}; if (q.k == TRI) q.c = q.c * k; q.r1 *= k; q.r2 *= k; q.p1 *= k; q.p2 *= k; if (q.k == ROBE) q.flat *= k; q.ba = q.b - q.a; q.l2 = std::max(dot2(q.ba), 1e-9f); q.rr = q.r1 - q.r2; q.a2 = q.l2 - q.rr * q.rr; q.il2 = 1 / q.l2; }
  for (auto& b : S.blend) b *= k; for (auto& b : S.cutBlend) b *= k; for (auto& m : S.mats) { m.amp *= k; m.freq /= k; m.veinF /= k; } for (auto& g : S.glows) { g.a = g.a * k; g.b = g.b * k; g.r1 *= k; g.r2 *= k; g.power /= k; }
  if (S.glass) swell(*S.glass, k);
}
inline void grow(Sculpt& S, Shot& sh, float k) { swell(S, k); for (auto& l : sh.lamps) { l.at = l.at * k; l.soft *= k; l.reach *= k; } sh.low *= k; sh.high *= k; sh.mid *= k; sh.dist *= k; }
} // namespace coats

// Draws one piece of gear; does nothing for a key it does not know.
inline void gearCoat(Sculpt& S, Shot& sh, const std::string& key) {
  struct Piece { const char* key; void (*make)(Sculpt&, Shot&); float k; }; // k: how far it is blown up before it is traced
  static const Piece all[] = {{"g-kiln", coats::kiln, 5.0f}, {"g-cairn", coats::cairn, 5.0f}, {"g-flint", coats::flint, 5.0f}, {"g-barnacle", coats::barnacle, 5.0f}, {"g-moss", coats::moss, 5.0f}, {"g-door", coats::door, 5.0f},
    {"g-pack", coats::pack, 5.0f}, {"g-feather", coats::feather, 5.0f}, {"g-storm", coats::storm, 5.0f}, {"g-lure", coats::lure, 5.0f}, {"g-votive", coats::votive, 5.0f}, {"g-tally", coats::tally, 5.0f}, {"g-bell", coats::bell, 5.0f}};
  for (auto& a : all) if (key == a.key) { a.make(S, sh); coats::grow(S, sh, a.k); }
}
