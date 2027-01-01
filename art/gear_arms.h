// Five things a shadow can carry. They come out of graves, gatehouses and gutters: old, heavy, a bit uncanny, with a cold light that woke up in them.
// Each is made in a place of its own (x across it, y along it, z out of its face) and hung in the middle of the picture by `hang`. Their keys begin with g-, so that they never meet a creature's.
#pragma once
#include "parts.h"

namespace arms {
const V FROST = rgb(0x3f9dff), DUSK = rgb(0x8038ff), GRAVE = rgb(0x6f7dff), PALE = rgb(0x9ad6ff), WINE = rgb(0xff1a10);

struct Place {
  V o, X, Y, Z;
  V operator()(float x, float y, float z = 0) const { return o + X * x + Y * y + Z * z; }
  V to(float x, float y, float z = 0) const { return X * x + Y * y + Z * z; }
};
// The picture runs from -1 to 1 both ways. lean: how far it tips to the right, nod: how far its top comes towards you, turn: how far it is turned about its own length (degrees).
inline Place hang(Shot& sh, float x, float y, float lean, float nod, float turn) {
  const float D = PI / 180; const V right{-1, 0, 0}, up{0, 1, 0}, near{0, 0, -1}; sh.yaw = sh.pitch = 0; sh.low = -1; sh.high = 1;
  Place P; P.o = right * x + up * y; V side = right * std::cos(lean * D) - up * std::sin(lean * D); P.Y = (right * std::sin(lean * D) + up * std::cos(lean * D)) * std::cos(nod * D) + near * std::sin(nod * D);
  P.X = side * std::cos(turn * D) + cross(side, P.Y) * std::sin(turn * D); P.Z = cross(P.X, P.Y); return P;
}
inline void quad(Sculpt& S, int m, V a, V b, V c, V d, float th = .004f) { S.tri(m, a, b, c, th); S.tri(m, a, c, d, th); }
inline void lamp(Shot& sh, V at, V col, float reach, float soft = .05f) { sh.lamps.push_back({{0, 1, 0}, col, soft, at, reach}); }
// A thread of light with its shine in the air.
inline void thread(Sculpt& S, V a, V b, float r0, float r1, V c, float power) { S.glows.push_back({a, b, r0, r1, c, c, power, 0, 2}); }

// Cuts away what lies beyond a plane (through a, reaching along d, n pointing out of what stays), as far as `deep`: blades are solids with sharp faces. The blocks are no bigger than they need to be, or every ray that passes by has to look at them.
inline void pare(Sculpt& S, V a, V d, V n, float deep = .08f, float wide = .06f, float across = .16f) { n = norm(n); S.box(0, a + d * .5f + n * deep, {len(d) * .5f + wide, deep, across}, .0005f, d, n, true); }
// Moonlight from one more side: right, up and near say where it comes from.
inline void fill(Shot& sh, float right, float up, float near, V col, float soft = .2f) { sh.lamps.push_back({norm(V{-right, up, -near}), col, soft}); }
// Light that has burned its way along a line: it swells and thins out, and strays a little.
inline void seam(Sculpt& S, int m, const std::vector<V>& p, float r, float stray, float step) {
  V last = p[0]; float a = r; for (size_t i = 0; i + 1 < p.size(); i++) { int n = std::max(1, int(len(p[i + 1] - p[i]) / step)); for (int k = 1; k <= n; k++) { V q = mix(p[i], p[i + 1], k / float(n)) + (k < n ? S.rng.ball() * stray : V{}); float b = clamp(a + r * S.rng.r(-.45f, .45f), r * .72f, r * 1.35f); S.cone(m, last, q, a, b); last = q; a = b; } }
}
// A crack that runs over a face from one of its edges and forks: `on` turns a place on the face into one in the world, `way` is the way it runs there.
inline void crack(Sculpt& S, int m, const std::function<V(float, float)>& on, float x, float y, float wx, float wy, int n, float step, float r, bool fork = true) {
  V a = on(x, y); for (int i = 0; i < n; i++) { float t = i / float(n), j = S.rng.r(-1.1f, 1.1f); x += (wx - wy * j) * step * S.rng.r(.6f, 1.4f); y += (wy + wx * j) * step * S.rng.r(.6f, 1.4f); V b = on(x, y); S.cone(m, a, b, r * (1 - .7f * t), r * (1 - .7f * (t + 1.f / n))); a = b; if (fork && i == n / 3) crack(S, m, on, x, y, wx - wy * .9f, wy + wx * .9f, n / 2, step * .9f, r * .7f, false); }
}
// A strip of cloth along a path, with a fold running down it; `across` says which way its width lies at each point, so that it can turn over. Its end is torn to shreds.
inline void strip(Sculpt& S, int m, const std::vector<V>& path, const std::vector<V>& across, float w, int n, float fold = .4f, float th = .0035f) {
  S.group(); V a, b, c, on, d; for (int i = 0; i <= n; i++) {
    float t = i / float(n); V p = Sculpt::curve(path, t); on = norm(Sculpt::curve(path, std::min(1.f, t + .05f)) - Sculpt::curve(path, std::max(0.f, t - .05f))); d = Sculpt::curve(across, t); d = norm(d - on * dot(d, on));
    float s = w * smooth(-.3f, .25f, t) * (1 + .1f * std::sin(t * 23 + w * 99)); V l = p - d * s, r = p + d * s, q = p + d * (s * .3f * std::sin(t * 6 + 1)) + cross(on, d) * (s * fold * (.7f + .5f * std::sin(t * 8)));
    if (i) { quad(S, m, a, c, q, l, th); quad(S, m, c, b, r, q, th); } a = l; b = r; c = q;
  }
  for (int i = 0; i < 6; i++) { auto at = [&](float k) { return k < 1 ? mix(a, c, k) : mix(c, b, k - 1); }; V p = at(i / 3.f), q = at((i + 1) / 3.f); S.tri(m, p, q, mix(p, q, S.rng.r(-.4f, 1.4f)) + on * (w * S.rng.r(.4f, 2.4f)), th); } for (int i = 0; i < 4; i++) S.horn(m, mix(a, b, S.rng.u()), on, on + S.rng.ball() * .8f, w * S.rng.r(1, 3), .003f, 2);
}

/* ---------- the barrow sword ---------- */

// A sword far too big for a person, dug out of its mound an hour ago: the light in its groove still has to find its way between the clods.
inline void sword(Sculpt& S, Shot& sh) {
  Place P = hang(sh, .01f, .01f, 45, -8, 20); sh.dist = 4; sh.key = {1.6f, 1.68f, 1.95f}; sh.rimA = {.6f, 1.5f, 4.2f}; sh.rimB = {1.7f, .8f, 3.8f}; fill(sh, .8f, -.45f, .5f, V{.3f, .5f, 1.5f} * 1.6f);
  Mat fl = steel(0x323c48, 0x3a1b0c, .4f, .006f); fl.freq = 3.4f; fl.metal = .78f; Mat bv = steel(0x8793a0, 0x4a3a30, .3f, .0035f); bv.freq = 5; Mat gd = steel(0x24272e, 0x4a2410, .37f, .005f); gd.freq = 3.5f; gd.metal = .82f;
  int flat = S.mat(fl), bevel = S.mat(bv), iron = S.mat(gd), floor = S.mat(lit(skin(0x0a1a2c, 0x050a12, SMOOTH, .006f, 5, .5f), FROST * 2, .8f, 9, .35f)), hot = S.mat(eyeMat(mix(FROST, V{1, 1, 1}, .25f), 5.5f)), dim = S.mat(eyeMat(FROST, 3));
  int hide = S.mat(skin(0x4f3626, 0x170e09, HIDE, .005f, 5, .55f)), wood = S.mat(skin(0x5b4632, 0x21170f, BARK, .005f, 3, .8f)), earth = S.mat(skin(0x55402d, 0x1d130c, GROUND, .018f, 8, .95f)), root = S.mat(skin(0x8f7150, 0x3a291b, BARK, .003f, 4, .8f));
  const float yb = -.52f, h = .05f, in = .08f; const V E[3] = {{.245f, yb - .1f, 0}, {.2f, .9f, 0}, {0, 1.31f, 0}};
  auto line = [&](float y) { for (int i = 0; i < 2; i++) if (y <= E[i + 1].y) return mix(E[i].x, E[i + 1].x, (y - E[i].y) / (E[i + 1].y - E[i].y)); return 0.f; }; // how far out the edge is at a height
  struct Chip { int s; float y, deep, tilt; }; const Chip chips[] = {{-1, -.02f, .03f, .6f}, {-1, .42f, .05f, .9f}, {-1, .8f, .022f, .5f}, {1, -.2f, .03f, .8f}, {1, .05f, .05f, .6f}, {1, .66f, .036f, 1}, {1, .8f, .02f, .7f}}; const float bite = .34f;
  auto planes = [&](bool rim) { for (int s : {-1, 1}) for (int i = 0; i < 2; i++) { V a{E[i].x * s, E[i].y, 0}, d{(E[i + 1].x - E[i].x) * s, E[i + 1].y - E[i].y, 0}, o = norm(V{d.y * s, -d.x * s, 0}); if (rim) pare(S, P(a.x, a.y), P.to(d.x, d.y), P.to(o.x * h, o.y * h, in), i ? .13f : .06f, .06f, i ? .3f : .16f); else a = a - o * in, pare(S, P(a.x, a.y), P.to(d.x, d.y), P.to(o.x, o.y), i ? .13f : .05f); }
    S.cone(0, P(0, yb - .1f, h + .026f), P(0, .76f, h + .03f), .052f, .046f); S.prims.back().cut = true; S.cut(P(line(bite) + .035f, bite), {.11f, .075f, .3f}, P.to(1, .25f), P.to(-.25f, 1)); };
  S.group(0, .004f); S.box(bevel, P(0, .4f, h / 2 - .004f), {.25f, .95f, h / 2 + .004f}, .001f, P.X, P.Y); planes(true); for (auto& c : chips) { V d = P.to(c.s * std::cos(c.tilt), std::sin(c.tilt)), e = P.to(c.s * std::sin(c.tilt), -std::cos(c.tilt)); S.box(0, P((line(c.y) - c.deep) * c.s, c.y) + (d + e) * .05f, {.05f, .05f, .1f}, .001f, d, e, true); }
  S.group(0, .005f); S.box(flat, P(0, .4f, h / 2), {.172f, .95f, h / 2 + .004f}, .001f, P.X, P.Y); planes(false);
  S.group(); S.cone(floor, P(0, yb, h - .052f), P(0, .76f, h - .048f), .038f, .034f); seam(S, hot, {P(0, yb + .1f, h - .02f), P(.008f, .1f, h - .02f), P(-.006f, .72f, h - .018f)}, .0085f, .009f, .08f); // the light in the groove
  { std::vector<V> e{{-E[0].x, yb, 0}}; for (auto& c : chips) if (c.s < 0) { float w = line(c.y); e.push_back({-w, c.y - c.deep / std::tan(c.tilt), 0}); e.push_back({-w + c.deep, c.y, 0}); e.push_back({-w, c.y + c.deep * std::tan(c.tilt), 0}); } for (int i = 1; i < 3; i++) e.push_back({-E[i].x, E[i].y, 0}); std::sort(e.begin(), e.end(), [](V a, V b) { return a.y < b.y; }); std::vector<V> q; for (auto& v : e) q.push_back(P(v.x, v.y, .002f)); seam(S, hot, q, .005f, .0012f, .15f); } // and along one edge, down into each notch and out again
  { V a = P(.16f, bite - .01f, h * .7f); for (int i = 1; i <= 5; i++) { V b = P(.16f - .023f * i, bite - .01f - .012f * i + .016f * (i % 2 ? 1 : -1), h + .002f); S.cone(dim, a, b, .0045f, .0045f); a = b; } }

  S.group(.006f, .012f); S.box(iron, P(0, yb - .05f), {.37f, .052f, .06f}, .01f, P.X, P.Y); for (int s : {-1, 1}) S.box(iron, P(s * .385f, yb - .05f), {.036f, .08f, .078f}, .012f, P.to(s, .05f), P.to(-.05f * s, 1)); S.box(iron, P(0, yb + .015f, .006f), {.12f, .04f, .058f}, .008f, P.X, P.Y); // the guard: a plain bar, with the dents of what it has stopped
  S.cut(P(.2f, yb - .03f, .17f), {.08f, .07f, .122f}); S.cut(P(-.13f, yb - .06f, .17f), {.09f, .06f, .118f}); S.cut(P(-.33f, yb + .02f, .09f), {.03f, .05f, .03f}, P.to(.4f, 1), P.Z); S.cut(P(.37f, yb - .135f, .05f), {.05f, .03f, .05f});
  S.group(.003f); S.cone(wood, P(0, yb - .09f), P(0, yb - .56f), .044f, .036f); for (int i = 0; i < 11; i++) { if (i == 7) continue; float y = yb - .11f - i * .041f, r = .06f - .0006f * i; S.cone(hide, P(-.01f + S.rng.r(-.003f, .003f), y), P(.01f + S.rng.r(-.003f, .003f), y - .04f), r, r - .014f); }
  S.group(.012f); S.cone(iron, P(0, yb - .53f), P(0, yb - .575f), .055f, .043f); S.ring(iron, P(0, yb - .65f), P.to(.1f, 0, 1), .08f, .027f);
  auto hug = [&](float y, float a, float r) { bool b = y > yb + .07f, g = y > yb - .11f, k = y > yb - .55f; float w = b ? line(y) : g ? .24f : k ? .056f : .03f, d = b ? h : g ? .07f : k ? .056f : .03f; return P(std::cos(a) * (w + r), y, std::sin(a) * (d + r)); };
  auto wind = [&](std::vector<V> q, float r0, float r1, int seg) { std::vector<V> p; for (auto& v : q) p.push_back(hug(v.x, v.y, v.z)); S.tube(root, p, {r0, mix(r0, r1, .35f), r1}, seg); };
  S.group(.01f); wind({{-1.16f, 1.5f, 0}, {-1.06f, 1.2f, .01f}, {-.98f, 0, .012f}, {-.9f, -1.5f, .012f}, {-.82f, -3, .012f}, {-.74f, -4.4f, .012f}, {-.65f, -5, .012f}, {-.55f, -5.1f, .012f}, {-.43f, -5.3f, .01f}, {-.33f, -4.6f, .01f}, {-.24f, -4, .008f}, {-.13f, -3.6f, .008f}, {-.02f, -4.3f, .006f}, {.1f, -4.9f, .006f}, {.2f, -4.6f, .004f}, {.3f, -4.9f, .004f}}, .018f, .005f, 26);
  wind({{-.62f, .15f, .012f}, {-.58f, .6f, .012f}, {-.52f, 1.1f, .012f}, {-.44f, .8f, .01f}, {-.34f, .5f, .01f}, {-.24f, 1, .008f}, {-.15f, 1.6f, .006f}, {-.07f, 1.3f, .004f}}, .014f, .004f, 14);
  for (int i = 0; i < 8; i++) { V a = hug(mix(-1.1f, -.3f, i / 8.f), S.rng.r(.3f, 1.2f), .01f); S.horn(root, a, V{0, -1, 0} + S.rng.ball() * .9f, V{0, -1, 0} + S.rng.ball() * .7f, S.rng.r(.08f, .2f), .006f, 2); }
  S.group(.025f); for (int i = 0; i < 11; i++) { float u = S.rng.u(), x = S.rng.r(-.19f, .19f), y = yb + .05f + .15f * u * u + .1f * std::fabs(x); S.ell(earth, P(x, y, h + .004f), {S.rng.r(.025f, .055f), S.rng.r(.02f, .045f), S.rng.r(.014f, .03f)}, S.rng.ball()); } for (int i = 0; i < 6; i++) { float y = yb + .2f + i * .065f + S.rng.r(-.01f, .01f); S.ell(earth, P(S.rng.r(-.03f, .03f), y, h - .006f), {S.rng.r(.018f, .045f), S.rng.r(.01f, .026f), .016f}, P.X + S.rng.ball() * .5f, P.Y); }
  S.group(); for (int i = 0; i < 6; i++) { V c = P(S.rng.r(-.2f, .32f), yb + S.rng.r(-.1f, .2f), .03f) + V{0, -S.rng.r(.16f, .42f), 0}; float r = S.rng.r(.006f, .015f); S.ell(earth, c, {r, r * .8f, r * 1.1f}, S.rng.ball()); }
  thread(S, P(-.24f, yb, 0), P(-.2f, .9f, 0), .012f, .011f, FROST, .6f); thread(S, P(0, yb + .15f, h), P(0, .7f, h), .016f, .01f, FROST, .6f); for (float y : {-.05f, .3f, .6f}) lamp(sh, P(0, y, h + .03f), FROST * 6, .08f, .02f);
}

/* ---------- the patient spear ---------- */

// A spear that has stood behind a gate for a very long time: a leaf of black steel with a hook for whoever thinks he is past it, on what is left of its shaft.
inline void spear(Sculpt& S, Shot& sh) {
  Place P = hang(sh, .02f, .01f, 45, -4, 20); sh.dist = 4.5f; sh.key = {1.6f, 1.6f, 1.85f}; sh.rimA = {1.6f, .8f, 4.4f}; sh.rimB = {.7f, 1.0f, 3.2f}; fill(sh, .6f, -.3f, .8f, V{.7f, .5f, 1.9f} * .8f);
  Mat bl = steel(0x22222b, 0x0d0c12, .4f, .003f); bl.freq = 3; Mat ir = steel(0x3c3c44, 0x2a1c16, .38f, .006f); ir.freq = 4; Mat wd = skin(0xc4b08f, 0x6e5b40, BARK, .009f, 2.2f, .7f);
  int black = S.mat(bl), iron = S.mat(ir), hot = S.mat(eyeMat(mix(DUSK, V{1, 1, 1}, .16f), 5)), dim = S.mat(eyeMat(DUSK, 4)), wood = S.mat(wd), heart = S.mat(skin(0xd8c6a2, 0x94805c, BARK, .006f, 4, .75f)), cloth = S.mat(skin(0x40364f, 0x15101e, CLOTH, .0085f, 4.5f, .8f, 1));
  // the head: two hollow faces on each side of a ridge
  const float y0 = .05f, L = 1.27f, hr = .07f; const std::vector<float> W = {.05f, .15f, .228f, .266f, .268f, .245f, .208f, .16f, .106f, .05f, .001f}; const int N = 10;
  auto wide = [&](float t) { return Sculpt::curve(W, t); }; auto face = [&](float t, float k, float up = 0) { float h = hr * (1 - t) + .003f, z = std::fabs(k) < .6f ? mix(h, h * .36f, std::fabs(k) / .6f) : mix(h * .36f, 0.f, (std::fabs(k) - .6f) / .4f); return P(k * wide(t), y0 + L * t, z + up); }; // t up the leaf, k from edge (-1) to edge (1)
  S.group(.002f); S.cone(iron, P(0, y0 + .02f, 0), P(0, y0 + .9f * L, 0), .05f, .008f); S.group();
  for (int s : {-1, 1}) { std::vector<V> e; for (int i = 0; i <= N; i++) { float a = i / float(N), b = (i + 1) / float(N); e.push_back(face(a, s) + P.to(s * .003f, 0)); if (i < N) { quad(S, black, face(a, 0), face(b, 0), face(b, .6f * s), face(a, .6f * s)); quad(S, black, face(a, .6f * s), face(b, .6f * s), face(b, s), face(a, s)); } } e.erase(e.begin()); seam(S, hot, e, .0062f, .001f, .09f); }
  auto skin3 = [&](float x, float y) { float t = clamp((y - y0) / L, .02f, .98f); return face(t, clamp(x / wide(t), -1, 1), .0036f); }; crack(S, dim, skin3, .255f, .42f, -1, .55f, 9, .03f, .0042f); crack(S, dim, skin3, .19f, .88f, -1, -.5f, 7, .026f, .0036f); crack(S, dim, skin3, -.235f, .74f, 1, -.35f, 9, .028f, .004f); // where it has cracked, the same light
  // the hook, forged out of one of its shoulders
  { auto C = [&](float t) { V a{-.02f, .17f, 0}, b{-.5f, .36f, 0}, c{-.47f, -.2f, 0}; return a * ((1 - t) * (1 - t)) + b * (2 * t * (1 - t)) + c * (t * t); }; auto R = [&](float t, float k) { V d = norm(C(t + .01f) - C(t - .01f)), n{-d.y, d.x, 0}; float w = .075f * std::pow(1 - t, .7f) + .001f; V q = C(t) + n * (w * k); return P(q.x, q.y, (1 - std::fabs(k)) * (.05f * (1 - t) + .004f)); };
    const int M = 8; std::vector<V> e; for (int i = 0; i <= M; i++) { float a = i / float(M), b = (i + 1) / float(M); e.push_back(R(a, 1.03f)); if (i < M) for (int s : {-1, 1}) quad(S, black, R(a, 0), R(b, 0), R(b, s), R(a, s)); } e.erase(e.begin()); seam(S, hot, e, .0055f, .001f, .1f); }
  // the socket, its collar, and what held it
  S.group(.008f); S.cone(iron, P(0, y0 + .16f), P(0, y0 - .24f), .052f, .085f); for (float y : {.02f, -.1f, -.225f}) S.ring(iron, P(0, y0 + y), P.Y, y > 0 ? .066f : y > -.2f ? .078f : .086f, y < -.2f ? .018f : .011f); S.ell(iron, P(.02f, y0 - .165f, .078f), {.02f, .02f, .016f}, P.X, P.Y);
  S.group(.012f); S.cone(wood, P(0, y0 - .22f), P(.012f, -1.02f), .072f, .066f); S.ell(wood, P(.05f, -.72f, .03f), {.035f, .06f, .035f}, P.X, P.Y); for (int i = 0; i < 9; i++) { float a = i * 2 * PI / 9, r = .05f; S.horn(i % 2 ? heart : wood, P(.012f + std::cos(a) * r, -.97f, std::sin(a) * r), P.to(0, -1), P.to(S.rng.r(-.15f, .15f), -1, S.rng.r(-.1f, .1f)), S.rng.r(.1f, .3f), .028f, 2); }
  for (float y : {-.5f, -.53f, -.56f, -.59f}) S.box(0, P(-.03f, y, .075f), {.05f, .006f, .02f}, .002f, P.to(1, .25f), P.to(-.25f, 1), true); // somebody has counted something
  // the strip of cloth
  S.group(.012f); for (int i = 0; i < 4; i++) S.ring(cloth, P(0, y0 - .285f - i * .03f), P.to(.16f * (i % 2 ? 1 : -1), 1, .05f), .076f, .021f); V k = P(.055f, y0 - .33f, .075f); S.ell(cloth, k, {.05f, .038f, .034f}, P.to(1, .5f), P.Y);
  auto W2 = [&](float x, float y, float z) { return V{-x, y, -z}; }; // in the picture: right, up, near
  strip(S, cloth, {k, k + W2(.12f, -.01f, .05f), k + W2(.26f, -.12f, .02f), k + W2(.4f, -.16f, .04f), k + W2(.53f, -.3f, 0), k + W2(.7f, -.36f, .02f)}, {W2(.1f, 1, .2f), W2(.25f, 1, .5f), W2(.5f, .9f, .1f), W2(.3f, 1, -.5f), W2(.6f, .8f, 0), W2(.5f, 1, .5f)}, .068f, 24, .5f);
  strip(S, cloth, {k, k + W2(.05f, -.11f, .05f), k + W2(.06f, -.26f, .01f), k + W2(.14f, -.4f, .03f), k + W2(.13f, -.56f, 0)}, {W2(1, .2f, .1f), W2(1, .1f, .5f), W2(1, .3f, -.4f), W2(1, .2f, .3f), W2(1, 0, .5f)}, .054f, 16, .5f);
  for (int s : {-1, 1}) { thread(S, face(.12f, s), face(.45f, s), .012f, .012f, DUSK, .55f); thread(S, face(.45f, s), face(1, s), .012f, .009f, DUSK, .55f); } lamp(sh, P(.3f, .5f, .1f), DUSK * 3, .12f); lamp(sh, P(-.3f, .5f, .1f), DUSK * 3, .12f);
}

/* ---------- the coffin lid ---------- */

// The lid of an old coffin, carried as a tower shield. Whatever lay under it wanted out, and the light it left behind still comes through where it scratched.
inline void lid(Sculpt& S, Shot& sh) {
  Place P = hang(sh, -.01f, 0, 8, 3, 27); sh.dist = 4; for (V* a : {&P.X, &P.Y, &P.Z}) *a = *a * .94f; sh.key = {1.55f, 1.62f, 1.9f}; sh.rimA = {.7f, 1.0f, 3.4f}; sh.rimB = {1.4f, .9f, 3.6f};
  Mat wd = skin(0x634b3a, 0x21170f, BARK, .0065f, 3, .27f), w2 = wd; w2.c1 = rgb(0x46352a); w2.c2 = rgb(0x15100c); Mat ir = steel(0x33363d, 0x46230f, .38f, .006f); ir.freq = 4; ir.metal = .8f;
  int wood[2] = {S.mat(wd), S.mat(w2)}, iron = S.mat(ir), brass = S.mat(steel(0xc79a48, 0x5a3f18, .3f, .004f)), nail = S.mat(steel(0x6a6e77, 0x3a2418, .36f, .003f)), splint = S.mat(skin(0x8a6a4c, 0x3c2a1e, BARK, .003f, 5, .6f)), light = S.mat(eyeMat(mix(GRAVE, V{1, 1, 1}, .1f), 3.4f)), deep = S.mat(eyeMat(GRAVE * V{.8f, .8f, 1}, 1.5f));
  const float h = .06f; const V O[6] = {{-.33f, .93f, 0}, {.33f, .93f, 0}, {.56f, .5f, 0}, {.31f, -.93f, 0}, {-.31f, -.93f, 0}, {-.56f, .5f, 0}}; auto half = [&](float y) { return y > .5f ? mix(.56f, .33f, (y - .5f) / .43f) : mix(.31f, .56f, (y + .93f) / 1.43f); };
  // five boards, each of a few long strands, so that the grain stands up the way it does in old wet wood
  S.group(.012f, .005f); const float X[6] = {-.57f, -.33f, -.12f, .1f, .34f, .57f}; for (int i = 0; i < 5; i++) { int w = wood[i % 2]; float z = i % 2 ? -.014f : S.rng.r(0, .008f), low = -.93f + S.rng.r(0, .07f); S.box(w, P((X[i] + X[i + 1]) / 2, (1 + low) / 2, z - .012f), {(X[i + 1] - X[i]) / 2 - .012f, (1 - low) / 2, h - .012f}, .01f, P.X, P.Y); int n = 4; for (int k = 0; k < n; k++) { float x = mix(X[i] + .04f, X[i + 1] - .04f, k / (n - 1.f)), r = S.rng.r(.036f, .044f), top = z + h + (k % 3 ? .003f : -.004f) + S.rng.r(-.003f, .003f); S.cone(w, P(x + S.rng.r(-.008f, .008f), low + S.rng.r(-.02f, .03f), top - r), P(x + S.rng.r(-.008f, .008f), 1, top - r), r, r); } }
  for (int i = 0; i < 6; i++) { if (i == 3) continue; V a = O[i], b = O[(i + 1) % 6], d = b - a, n = norm(V{-d.y, d.x, 0}); if (dot(n, a) < 0) n = -n; pare(S, P(a.x, a.y), P.to(d.x, d.y), P.to(n.x, n.y), .14f, .1f, .2f); }
  struct Claw { float x, y, l, w; }; const Claw claws[] = {{-.2f, -.08f, .25f, .02f}, {-.075f, -.11f, .32f, .025f}, {.055f, -.13f, .33f, .025f}, {.185f, -.13f, .26f, .02f}}; const V cd = norm(V{.34f, 1, 0}), cn{cd.y, -cd.x, 0}; for (auto& c : claws) S.cut(P(c.x, c.y), {c.l, c.w, .3f}, P.to(cd.x, cd.y), P.to(cn.x, cn.y));
  for (int i = 1; i < 5; i++) S.box(0, P(X[i] + S.rng.r(-.004f, .004f), 0, h), {.0075f, 1, .055f}, .001f, P.to(1, S.rng.r(-.008f, .008f)), P.Y, true); // black gaps, or five boards look like one
  S.group(); for (auto& c : claws) { V a{c.x - cd.x * c.l * .8f, c.y - cd.y * c.l * .8f, 0}, b{c.x + cd.x * c.l * .8f, c.y + cd.y * c.l * .8f, 0}; S.ell(deep, P(c.x, c.y, -.005f), {c.l * .96f, c.w * 1.2f, .02f}, P.to(cd.x, cd.y), P.to(cn.x, cn.y)); S.cone(light, P(a.x, a.y, .012f), P(c.x, c.y, .012f), .002f, c.w * .42f); S.cone(light, P(c.x, c.y, .012f), P(b.x, b.y, .012f), c.w * .42f, .002f); } // what shines through it, and past it on every side
  { std::vector<V> e; for (int i = 0; i <= 6; i++) { V a = O[i % 6]; e.push_back(P(a.x > 0 ? a.x + .012f : a.x - .074f, a.y > 0 ? a.y * 1.012f : a.y - .03f, -h)); } seam(S, light, e, .0072f, .002f, .4f); }
  for (auto& c : claws) for (int k : {-1, 1}) for (int i = 0; i < 2; i++) { float t = S.rng.r(-.75f, .75f), w = c.w * std::sqrt(1 - t * t); V p{c.x + cd.x * c.l * t + cn.x * w * k, c.y + cd.y * c.l * t + cn.y * w * k, 0}; S.horn(splint, P(p.x, p.y, h - .02f), P.to(cn.x * k * .2f, cn.y * k * .2f, 1), P.to(cd.x * S.rng.r(-.6f, .6f) + cn.x * k * .5f, cd.y * S.rng.r(-.6f, .6f) + cn.y * k * .5f, .7f), S.rng.r(.05f, .09f), .012f, 1); } // splinters, pushed outwards

  S.group(.004f, .006f); for (float y : {.5f, -.6f}) { float w = half(y); S.box(iron, P(0, y, h + .006f), {w + .012f, .058f, .013f}, .006f, P.X, P.Y); for (int s : {-1, 1}) S.box(iron, P(s * (w + .008f), y, .012f), {.012f, .058f, h}, .006f, P.X, P.Y); } S.cut(P(-.2f, .565f, h + .01f), {.05f, .022f, .05f}); S.cut(P(.3f, -.66f, h + .01f), {.07f, .02f, .05f}, P.to(1, .2f), P.Y);
  S.group(.003f); auto head = [&](V c, float r) { S.ell(nail, c, {r, r, r * .5f}, P.to(1, .4f), P.to(-.4f, 1)); }; for (float y : {.5f, -.6f}) for (int i = 0; i < 5; i++) if (y > 0 ? i != 3 : i != 1) head(P((i - 2) * half(y) * .43f, y + S.rng.r(-.012f, .012f), h + .022f), .028f);
  auto pulled = [&](float x, float y, V way, float l) { V a = P(x, y, h - .01f), b = a + P.to(0, 0, 1) * (l * .5f), c = b + P.to(way.x, way.y, .6f) * (l * .3f), d = c + P.to(way.x, way.y, -.6f) * (l * .42f); S.cone(nail, a, b, .014f, .014f); S.cone(nail, b, c, .014f, .0135f); S.cone(nail, c, d, .0135f, .012f); V f = norm(d - c); S.ell(nail, d, {.012f, .034f, .034f}, f, P.Y); }; // half out, and bent over
  pulled(.11f, .5f, {.3f, 1, 0}, .2f); pulled(-.135f, -.6f, {-.7f, -.7f, 0}, .2f); pulled(-.43f, .66f, {-1, .4f, 0}, .2f); pulled(.47f, .2f, {1, .3f, 0}, .2f); pulled(-.4f, -.2f, {-1, -.25f, 0}, .19f);
  for (auto& c : {V{-.25f, .85f, 0}, V{.43f, .66f, 0}, V{-.49f, .3f, 0}, V{.45f, -.04f, 0}, V{.4f, -.34f, 0}, V{-.36f, -.44f, 0}, V{-.24f, -.84f, 0}, V{.02f, .86f, 0}, V{.25f, -.82f, 0}}) head(P(c.x, c.y, h + .004f), .025f);
  S.group(.003f, .004f); S.box(brass, P(-.01f, .3f, h + .01f), {.19f, .085f, .008f}, .008f, P.to(1, .05f), P.to(-.05f, 1)); for (int a : {-1, 1}) for (int b : {-1, 1}) if (a + b < 2) S.ell(nail, P(-.01f + a * .165f, .3f + b * .062f + a * .008f, h + .02f), {.013f, .013f, .008f}, P.X, P.Y); S.cut(P(.13f, .2f, h + .02f), {.06f, .007f, .03f}, P.to(cd.x, cd.y), P.to(cn.x, cn.y)); // a plate with nobody on it
  thread(S, P(.57f, .5f, -h), P(.32f, -.93f, -h), .014f, .014f, GRAVE, .3f); thread(S, P(-.6f, .5f, -h), P(-.36f, -.93f, -h), .014f, .014f, GRAVE, .3f); thread(S, P(.1f, .2f, .04f), P(-.12f, -.42f, .04f), .05f, .05f, GRAVE, .07f);
}

/* ---------- the impatient hourglass ---------- */

// An hourglass in a hurry: the sand does not fall, it is sucked through, and it beats about in the lower glass until that gives way.
inline void hourglass(Sculpt& S, Shot& sh) {
  Place P = hang(sh, -.01f, 0, 9, 19, 0); sh.dist = 4; sh.key = {1.7f, 1.78f, 2.05f}; sh.rimA = {.7f, 1.6f, 4.2f}; sh.rimB = {1.7f, 1, 4}; fill(sh, .7f, -.4f, .5f, V{.3f, .5f, 1.5f} * .8f);
  Mat ir = steel(0x666b76, 0x4a2a18, .37f, .008f); ir.freq = 4; ir.metal = .78f; Mat sd = lit(skin(0x8fb0d0, 0x54779f, SMOOTH, .006f, 11, .95f), PALE, 1.1f, 105, .045f);
  int iron = S.mat(ir), glass = S.mat(lit(skin(0x40596a, 0x1c2c38, SMOOTH, 0, 1, .12f), PALE, 0, 1, .07f)), sand = S.mat(sd), pull = S.mat(lit(sd, PALE, 1.1f, 105, .045f, .9f)), hot = S.mat(eyeMat(PALE, 3)), rush = S.mat(eyeMat(PALE, .7f)), shine = S.mat(eyeMat(V{.5f, .72f, 1}, .42f)), split = S.mat(eyeMat(mix(PALE, V{1, 1, 1}, .3f), 1.3f));
  const float c = .42f, R = .345f, Rg = .36f; auto in = [&](float y) { y = std::fabs(y); float q = y - c; return std::max(std::sqrt(std::max(0.f, R * R - q * q)), y < .17f ? mix(.045f, .21f, y / .17f) : .02f); }; // how wide the glass is at a height
  auto at = [&](float a, float r, float y) { return P(std::sin(a) * r, y, std::cos(a) * r); }; // a runs round it: 0 is the front, then to the right

  // the frame: two plates, three posts, all of it knocked about
  for (int s : {-1, 1}) { S.group(.02f, .05f); V m = P(0, s * .79f), up = P.to(s * .035f, 1, s * .03f); S.ell(iron, m, {.49f, .046f, .49f}, P.X, up); S.ring(iron, m, up, .465f, .042f); S.ring(iron, m - P.Y * (s * .035f), up, .37f, .03f); S.cut(P(s * .3f, s * .79f + .097f, .36f), {.17f, .085f, .13f}); S.cut(P(s * -.27f, s * .79f - .07f, .44f), {.13f, .075f, .13f}); S.cut(P(s * -.2f, s * .79f + s * .1f, .1f), {.16f, .07f, .12f}); }
  S.group(.012f); for (float q : {-62.f, 74.f, 188.f}) { float a = q * PI / 180, bow = q > 0 && q < 90 ? .075f : .01f; S.tube(iron, {at(a, .43f, -.78f), at(a, .44f + bow * .3f, -.38f), at(a, .43f + bow, .1f), at(a, .43f + bow * .4f, .47f), at(a, .43f, .78f)}, {.031f, .027f, .026f, .027f, .031f}, 6); for (float y : {-.7f, .7f}) S.ring(iron, at(a, .43f, y), P.Y, .034f, .017f); for (int s : {-1, 1}) S.ell(iron, at(a, .43f, s * .845f), {.047f, .038f, .047f}, P.X, P.Y); }

  // the glass: clear, so all there is to see of it is its outline and what it reflects. (Hollowed out of a solid it would hide what moves in it: cells of the grid deep inside a solid forget small shapes.)
  const V near{0, 0, -1}, v = norm(P.Y - near * dot(P.Y, near)); S.group(); for (int s : {-1, 1}) S.ring(glass, P(0, s * c), near, Rg, .0085f); S.box(0, P(0, 0), {.172f, .1f, .4f}, .001f, P.X, P.Y, true);
  S.group(.01f); for (int s : {-1, 1}) for (int q : {-1, 1}) { V a = P(0, s * c) + (P.X * (.5f * q) - v * (.866f * s)) * Rg; S.cone(glass, a, P(q * .066f, s * .03f), .0085f, .01f); S.cone(glass, P(q * .066f, s * .03f), P(q * .06f, 0), .01f, .01f); }
  S.group(); for (int s : {-1, 1}) S.tube(shine, {at(-.95f, Rg, s * c + .2f), at(-.9f, Rg, s * c + .1f), at(-.9f, Rg, s * c - .02f), at(-1, Rg, s * c - .12f)}, {.001f, .0065f, .005f, .001f}, 5); S.tube(shine, {at(1.1f, Rg, c - .17f), at(1.05f, Rg, c - .05f), at(1.1f, Rg, c + .08f)}, {.001f, .004f, .001f}, 3);

  // above, it is drawn down in a funnel
  S.group(.012f, .02f); S.ell(sand, P(0, c), {R, R, R}, P.X, P.Y); S.cone(pull, P(0, .22f), P(0, .01f), .205f, .043f); S.box(0, P(0, .55f + .3f), {.6f, .3f, .6f}, .001f, P.to(1, .05f), P.to(-.05f, 1), true); S.cone(0, P(0, .6f), P(0, .27f), .3f, .01f); S.prims.back().cut = true;
  S.group(); for (int i = 0; i < 9; i++) { float a0 = -1.5f + i * .34f, y0 = S.rng.r(.28f, .5f); std::vector<V> p; for (int k = 0; k <= 4; k++) { float t = k / 4.f, y = mix(y0, .05f, t); p.push_back(at(a0 + t * t * 1.2f, in(y) * 1.005f, y)); } S.tube(rush, p, {.001f, .0035f, .005f}, 4); }
  // it comes through as if somebody were pulling at the other end
  S.group(.02f); { const float r[] = {.04f, .032f, .038f, .029f, .036f, .05f}; for (int i = 0; i < 5; i++) S.cone(hot, P(.005f * std::sin(i * 2.f), .05f - i * .115f), P(.005f * std::sin(i * 2 + 2.f), .05f - (i + 1) * .115f), r[i], r[i + 1]); }
  // and below it finds no rest: a heap with a hole blown in it, and the rest goes round and round
  S.group(.012f, .03f); S.ell(sand, P(0, -.65f), {.265f, .09f, .265f}, P.X, P.Y); S.cone(sand, P(0, -.66f), P(0, -.545f), .225f, .11f); S.cut(P(0, -.49f), {.1f, .07f, .1f}, P.X, P.Y);
  auto wave = [&](float a0, float turns, float y0, float y1, float w, int n, int m) { S.group(.01f); V l; for (int i = 0; i <= n; i++) { float t = i / float(n), a = a0 + turns * 2 * PI * t, y = mix(y0, y1, std::pow(t, 1.15f)) + .012f * std::sin(a * 3), k = w * std::pow(1 - t, .6f) + .003f; V q = at(a, in(y) * .96f - k * .3f, y); if (i) S.cone(m, l, q, w * std::pow(1 - (i - 1.f) / n, .6f) + .003f, k, (i - 1.f) / n, t, .42f, at(a, 1, 0) - at(a, 0, 0)); l = q; } };
  wave(-2.7f, 1.35f, -.63f, -.17f, .085f, 18, pull); wave(-.4f, .95f, -.56f, -.2f, .03f, 12, pull);
  S.group(); for (int i = 0; i < 46; i++) { float t = S.rng.u(), a = -2.7f + 1.35f * 2 * PI * t + S.rng.r(-.1f, .5f), y = mix(-.56f, -.13f, std::pow(t, 1.15f)) + S.rng.r(-.02f, .06f), d = S.rng.r(.0035f, .008f); S.ell(i % 3 ? rush : hot, at(a, in(y) * S.rng.r(.55f, .95f), y), {d, d, d}); }
  // where the glass has gone, and what gets out
  auto pane = [&](float x, float y) { float r = in(y) * 1.075f; return P(x, y, std::sqrt(std::max(0.f, r * r - x * x))); }; const V hole{.285f, -.44f, 0}; V h0; for (int i = 0; i <= 6; i++) { float a = i * PI / 3 + .4f, r = i % 2 ? .046f : .03f, x = hole.x + std::cos(a) * r * .7f, y = hole.y + std::sin(a) * r * 1.2f; V q = pane(x, y); if (i) { S.cone(split, h0, q, .003f, .003f); if (i == 1 || i == 3 || i == 4) crack(S, split, pane, x, y, std::cos(a + .1f), std::sin(a + .1f), i == 3 ? 8 : 5, .036f, .0032f); } h0 = q; }
  for (int i = 0; i < 14; i++) { float t = (i + S.rng.u()) / 14; V q = pane(hole.x, hole.y) + V{-.4f * t, .06f * t - .36f * t * t, -.12f * t} + S.rng.ball() * (.012f + .05f * t); float d = S.rng.r(.0055f, .0105f) * (1.15f - .5f * t); S.ell(hot, q, {d, d, d}); }
  thread(S, P(0, .06f), P(0, -.5f), .03f, .035f, FROST, .22f); S.halo(P(0, -.47f), .2f, FROST, .35f); S.halo(P(0, .5f), .16f, FROST, .35f); const V lc = mix(FROST, PALE, .45f); lamp(sh, P(0, .03f, .26f), lc * 14, .13f, .05f); lamp(sh, P(.0f, -.4f, .24f), lc * 12, .13f, .05f);
}

/* ---------- the beggar's cup ---------- */

// A beggar's cup, held out for so long that something has come and filled it. The cup stands askew, what is in it does not: so it runs out where the lip is bent.
inline void cup(Sculpt& S, Shot& sh) {
  Place W = hang(sh, .04f, .1f, 0, 35, 0), P = hang(sh, .04f, .1f, 11, 35, 0); sh.dist = 4; sh.key = {1.7f, 1.78f, 2.05f}; sh.rimA = {1.3f, .9f, 2.9f}; sh.rimB = {.9f, 1.2f, 4.2f}; fill(sh, .7f, -.5f, .6f, V{.5f, .5f, 1.3f}); // W stands level, P is the cup
  Mat pw = steel(0x8f929c, 0x3a393f, .38f, .008f); pw.freq = 4; pw.metal = .72f; Mat fl = lit(skin(0x7a0c07, 0x300302, SMOOTH, .003f, 4, .3f), WINE, 0, 1, .05f);
  int tin = S.mat(pw), wine = S.mat(fl), swirl = S.mat(lit(fl, WINE, 0, 1, .07f, 1.7f)), spilt = S.mat(lit(skin(0x7c0d07, 0x3c0402, SMOOTH, .002f, 5, .22f), WINE, 0, 1, .13f)), rag = S.mat(skin(0x9a8460, 0x43331f, CLOTH, .0085f, 4.5f, .85f, .8f));
  const std::vector<V> out = {{.12f, -.36f, 0}, {.27f, -.32f, 0}, {.43f, -.235f, 0}, {.56f, -.1f, 0}, {.645f, .08f, 0}, {.69f, .27f, 0}, {.705f, .45f, 0}}; // its outline: how wide (to the middle of the wall) at what height
  auto girth = [&](float y) { for (size_t k = 0; k + 1 < out.size(); k++) if (y <= out[k + 1].y) return mix(out[k].x, out[k + 1].x, clamp((y - out[k].y) / (out[k + 1].y - out[k].y))); return out.back().x; };
  auto at = [&](float a, float r, float y) { return P(std::sin(a) * r, y, std::cos(a) * r); }; // a runs round the cup: 0 is the front, then to the right
  const float lip = .6f; auto edge = [&](float a) { float d = std::remainder(a - lip, 2 * PI), k = std::exp(-d * d * 6), b = std::remainder(a + 2.1f, 2 * PI), j = std::exp(-b * b * 8); return at(a, .712f + .07f * k - .08f * j, .475f + .012f * std::sin(a * 2 + 1) - .15f * k + .03f * j); };
  // bowl, stem and foot: rings that melt together, so that it is hollow and still shows how it was turned
  S.group(.06f, .05f); const int N = 12; for (int i = 0; i < N; i++) { V q = Sculpt::curve(out, i / (N - 1.f)); S.ring(tin, P(0, q.y), P.to(S.rng.r(-.014f, .014f), 1, S.rng.r(-.014f, .014f)), q.x, .05f); } S.cut(at(-.45f, .92f, .3f), {.2f, .15f, .22f}); S.cut(at(1.5f, .9f, .05f), {.2f, .2f, .2f}); S.cut(at(.12f, .74f, -.2f), {.16f, .12f, .16f}); S.cut(at(lip, .74f, .54f), {.22f, .16f, .22f});
  S.group(.035f, .04f); S.cone(tin, P(0, -.36f), P(0, -.7f), .11f, .09f); S.ring(tin, P(0, -.5f), P.Y, .1f, .05f); S.ell(tin, P(0, -.75f), {.4f, .062f, .4f}, P.X, P.to(.03f, 1)); S.ring(tin, P(0, -.775f), P.to(.03f, 1, .02f), .4f, .036f); S.ring(tin, P(0, -.715f), P.Y, .22f, .022f); S.cut(at(-.6f, .46f, -.7f), {.13f, .06f, .13f});
  S.group(.01f); const int M = 20; for (int i = 0; i < M; i++) S.cone(tin, edge(i * 2 * PI / M), edge((i + 1) * 2 * PI / M), .036f, .036f);
  // what is in it turns, slowly, and is brightest in the middle. (Its surface is made of triangles: an ellipsoid as flat as that misjudges how far off it is, and every ray beside the cup pays for it.)
  const float top = .29f; S.group(.03f); for (int i = 1; i < 7; i++) { auto c = [&](int k) { return W(.05f + .72f * std::sin(k * PI / 4), top, .72f * std::cos(k * PI / 4)); }; S.tri(wine, c(0), c(i), c(i + 1), .014f); } for (int i = 0; i < 3; i++) { float a = i * 2.1f; std::vector<V> p; for (int k = 0; k <= 4; k++) { float t = k / 4.f, r = .58f * (1 - t) + .02f, b = a + 2.6f * t; p.push_back(W(.05f + std::sin(b) * r, top + .004f, std::cos(b) * r)); } S.tube(swirl, p, {.01f, .06f, .05f, .04f}, 5, .3f, W.Y); }
  for (int i = 0; i < 5; i++) { float a = S.rng.r(1.5f, 5.5f), r = S.rng.r(.3f, .58f), d = S.rng.r(.014f, .03f); S.ell(spilt, W(.05f + std::sin(a) * r, top + .014f, std::cos(a) * r), {d, d * .8f, d}, W.X, W.Y); }
  // where it runs over: a tongue across the lip, which gathers into a strand and hangs free from the belly of the cup
  auto run = [&](float a, float to, float w, float wide, int n) { S.group(.03f); const V o = at(a, 1, 0) - at(a, 0, 0); std::vector<V> p{W(.05f + std::sin(a) * .42f, top - .075f, std::cos(a) * .42f), edge(a) + P.Y * .02f - o * .04f, edge(a) + P.Y * .004f + o * .03f}, q{W.Y, W.Y, o + P.Y}; std::vector<float> r{wide * 1.3f, wide * 1.15f, wide * .9f};
    for (int i = 1; i <= n; i++) { float t = i / float(n), y = mix(.3f, to, t); p.push_back(at(a + .035f * std::sin(i * 1.7f), girth(y) + .052f, y)); q.push_back(o); r.push_back(wide > w ? mix(w * 1.5f, w * .8f, t) : w); } for (size_t i = 0; i + 1 < p.size(); i++) S.cone(spilt, p[i], p[i + 1], r[i], r[i + 1], 0, 1, .6f, q[i] + q[i + 1]); return p.back(); };
  auto drop = [&](V q, float r) { S.ell(spilt, q, {r, r * 1.2f, r}); S.horn(spilt, q, {0, 1, 0}, {0, 1, 0}, r * 3.4f, r * .85f, 2); };
  V d = run(lip, .02f, .05f, .13f, 3), e = d + V{.012f, -.24f, -.02f}; S.cone(spilt, d, d - V{0, .09f, .02f}, .038f, .02f); S.cone(spilt, d - V{0, .09f, .02f}, e, .02f, .016f); drop(e, .036f); V f = run(lip + .6f, .17f, .02f, .013f, 2); S.ell(spilt, f, {.032f, .042f, .032f}); f = run(lip - .52f, .17f, .019f, .012f, 2); S.ell(spilt, f, {.028f, .038f, .028f});
  S.group(.02f); drop(e - V{-.01f, .2f, 0}, .028f); S.group(.05f); S.ell(spilt, P(.2f, -.692f, .2f), {.075f, .016f, .05f}, P.X, P.Y); S.ell(spilt, P(.28f, -.7f, .17f), {.05f, .014f, .03f}, P.X, P.Y); S.ell(spilt, P(.17f, -.7f, .275f), {.032f, .014f, .045f}, P.X, P.Y);
  // and a rag, to keep it together
  S.group(.012f); for (int i = 0; i < 4; i++) { float y = .17f - .055f * i; S.ring(rag, P(0, y), P.to(.03f + .04f * (i % 3 - 1), 1, .05f * (1 - i % 3)), girth(y) + .035f, .038f); } V k = at(-.95f, .74f, .1f); S.ell(rag, k, {.07f, .06f, .06f}, P.to(1, .4f), P.Y); S.ell(rag, k + P.to(.03f, .02f, .03f), {.04f, .065f, .04f}, P.to(1, -.3f), P.Y);
  auto R = [&](float x, float y, float z) { return V{-x, y, -z}; }; strip(S, rag, {k, k + R(-.06f, -.07f, .07f), k + R(-.07f, -.24f, .04f), k + R(-.11f, -.4f, .06f), k + R(-.06f, -.54f, .03f), k + R(-.08f, -.65f, .04f)}, {R(1, .5f, .2f), R(1, .2f, .4f), R(1, .2f, -.2f), R(1, .3f, .3f), R(1, .1f, -.2f), R(1, .2f, .2f)}, .078f, 9); strip(S, rag, {k, k + R(.03f, -.1f, .08f), k + R(.06f, -.24f, .07f), k + R(.05f, -.4f, .08f)}, {R(1, .2f, .1f), R(1, 0, .4f), R(1, .2f, -.3f), R(1, 0, .2f)}, .06f, 6);
  S.halo(W(.05f, top + .03f), .26f, mix(WINE, V{1, .4f, .15f}, .2f), .8f); thread(S, edge(lip) + P.Y * .04f, d, .03f, .016f, WINE, .15f); S.halo(e, .07f, WINE, .5f); lamp(sh, W(.05f, top + .34f), WINE * 18, .2f, .1f); lamp(sh, at(lip, .98f, .1f), WINE * 4, .14f, .05f);
}
}

inline bool gearArm(Sculpt& S, Shot& sh, const std::string& key) {
  using F = void (*)(Sculpt&, Shot&); static const std::pair<const char*, F> all[] = {{"g-sword", arms::sword}, {"g-spear", arms::spear}, {"g-lid", arms::lid}, {"g-glass", arms::hourglass}, {"g-cup", arms::cup}};
  for (auto& a : all) if (key == a.first) { a.second(S, sh); S.G = 60; return true; } // small shapes close together: a finer grid than a creature needs saves about a tenth of the time
  return false;
}
