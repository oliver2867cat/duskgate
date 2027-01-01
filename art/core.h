// A small ray-traced sculpting kit. Shapes are signed distance fields blended together,
// given surface detail by noise, and lit with soft area lights. Everything in the game's art comes from here.
#pragma once
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <memory>
#include <string>
#include <thread>
#include <vector>

/* ---------- maths ---------- */

struct V { float x = 0, y = 0, z = 0; };
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator-(V a) { return {-a.x, -a.y, -a.z}; }
inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
inline V operator*(float s, V a) { return a * s; }
inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline V operator/(V a, float s) { return a * (1.f / s); }
inline V& operator+=(V& a, V b) { a = a + b; return a; }
inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V a) { return std::sqrt(dot(a, a)); }
inline V norm(V a) { float l = len(a); return l > 1e-9f ? a * (1.f / l) : V{0, 1, 0}; }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline V mix(V a, V b, float t) { return a + (b - a) * t; }
inline float clamp(float v, float a = 0, float b = 1) { return v < a ? a : v > b ? b : v; }
inline float smooth(float a, float b, float v) { float t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }
inline float lum(V c) { return c.x * .2126f + c.y * .7152f + c.z * .0722f; }
inline void basis(V n, V& a, V& b) { a = norm(std::fabs(n.y) < .9f ? cross(n, {0, 1, 0}) : cross(n, {1, 0, 0})); b = cross(n, a); }
inline V rgb(int h) { auto f = [](int v) { float c = v / 255.f; return std::pow(c, 2.2f); }; return {f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)}; }

struct Rng {
  uint32_t s;
  explicit Rng(uint32_t seed = 1) : s(seed * 2654435761u + 1013904223u) { u(); u(); }
  uint32_t n() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
  float u() { return (n() >> 8) * (1.f / 16777216.f); }
  float r(float a, float b) { return a + (b - a) * u(); }
  V ball() { for (;;) { V p{r(-1, 1), r(-1, 1), r(-1, 1)}; if (dot(p, p) < 1) return p; } }
};

/* ---------- noise ---------- */

inline uint32_t hash3(int x, int y, int z) { uint32_t h = uint32_t(x) * 374761393u + uint32_t(y) * 668265263u + uint32_t(z) * 1440662683u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
inline int ifloor(float v) { int i = int(v); return i - (v < i); }
inline float grad3(uint32_t h, float x, float y, float z) {
  switch (h & 15) {
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x + z; case 5: return -x + z; case 6: return x - z; case 7: return -x - z;
    case 8: return y + z; case 9: return -y + z; case 10: return y - z; case 11: return -y - z; case 12: return x + y; case 13: return -y + z; case 14: return -x + y; default: return -y - z;
  }
}
inline float noise(V p) { // -1..1
  int X = ifloor(p.x), Y = ifloor(p.y), Z = ifloor(p.z);
  float x = p.x - X, y = p.y - Y, z = p.z - Z;
  auto f = [](float t) { return t * t * t * (t * (t * 6 - 15) + 10); };
  float u = f(x), v = f(y), w = f(z);
  auto g = [&](int i, int j, int k) { return grad3(hash3(X + i, Y + j, Z + k), x - i, y - j, z - k); };
  return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
inline float fbm(V p, int o = 4) { float s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * noise(p); p = V{p.y * 2.03f + 7.1f, p.z * 2.03f + 3.7f, p.x * 2.03f + 1.3f}; a *= .5f; } return s; }
inline float ridged(V p, int o = 4) { float s = 0, a = .5f; for (int i = 0; i < o; i++) { float n = 1 - std::fabs(noise(p)); s += a * n * n; p = V{p.y * 2.05f + 5.1f, p.z * 2.05f + 9.7f, p.x * 2.05f + 2.3f}; a *= .5f; } return s; }
// Distance to the nearest and second nearest scattered point.
inline void cells(V p, float& f1, float& f2, uint32_t& id) {
  int X = ifloor(p.x), Y = ifloor(p.y), Z = ifloor(p.z);
  f1 = f2 = 9; id = 0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    uint32_t h = hash3(X + i, Y + j, Z + k);
    V q{X + i + (h & 1023) / 1023.f - p.x, Y + j + (h >> 10 & 1023) / 1023.f - p.y, Z + k + (h >> 20 & 1023) / 1023.f - p.z};
    float d = dot(q, q);
    if (d < f1) { f2 = f1; f1 = d; id = h; } else if (d < f2) f2 = d;
  }
  f1 = std::sqrt(f1); f2 = std::sqrt(f2);
}

/* ---------- materials ---------- */

enum Skin { SMOOTH, FUR, HIDE, SCALE, ROCK, BARK, CLOTH, METAL, BONE, CHITIN, FEATHER, GROUND };
struct Mat {
  V c1{.1f, .1f, .1f}, c2{.1f, .1f, .1f};
  float rough = .6f, metal = 0;
  Skin skin = SMOOTH;
  float amp = 0, freq = 1;   // surface detail
  float sheen = 0;           // soft light on fur and cloth edges
  float through = 0;         // light passing through thin parts
  V glow{};                  // emitted light
  float flat = 0, veins = 0, tip = 0; // how the glow is spread: everywhere, in cracks, towards the tip
  float veinF = 5;
  float stain = 0;           // dark patches in its colour and its glow alike, as on the face of the moon; veinF sets their size
  float snow = 0;            // white settles on anything facing up
  bool eye = false;
  float deep = 0;            // solid glass: how far you see into it, bent and dyed, past whatever burns inside (Sculpt::inner)
};

/* ---------- shapes ---------- */

enum Kind : uint8_t { CONE, ELL, BOX, TRI, RING, ROBE, HEX };
struct Prim {
  Kind k; bool cut = false; uint16_t group = 0; int16_t mat = 0;
  V a, b, c, X{1, 0, 0}, Y{0, 1, 0}, Z{0, 0, 1};
  float r1 = 0, r2 = 0, flat = 1, u0 = 0, u1 = 1, p1 = 0, p2 = 0, p3 = 0;
  // worked out once
  V ba; float l2 = 1, rr = 0, a2 = 0, il2 = 1;
};
inline float dot2(V a) { return dot(a, a); }
inline float coneDist(const Prim& q, V p) {
  V pa = p - q.a;
  float y = dot(pa, q.ba), z = y - q.l2, x2 = dot2(pa * q.l2 - q.ba * y), y2 = y * y * q.l2, z2 = z * z * q.l2;
  float k = (q.rr > 0 ? 1.f : q.rr < 0 ? -1.f : 0.f) * q.rr * q.rr * x2;
  if ((z > 0 ? 1.f : -1.f) * q.a2 * z2 > k) return std::sqrt(x2 + z2) * q.il2 - q.r2;
  if ((y > 0 ? 1.f : -1.f) * q.a2 * y2 < k) return std::sqrt(x2 + y2) * q.il2 - q.r1;
  return (std::sqrt(x2 * q.a2 * q.il2) + y * q.rr) * q.il2 - q.r1;
}
inline float dist(const Prim& q, V p) {
  switch (q.k) {
    case CONE: {
      if (q.flat >= 1) return coneDist(q, p);
      V w = p + q.Z * (dot(p - q.a, q.Z) * (1 / q.flat - 1));
      return coneDist(q, w) * std::min(1.f, q.flat * 1.6f);
    }
    case ELL: {
      V d = p - q.a, l{dot(d, q.X), dot(d, q.Y), dot(d, q.Z)};
      V e{l.x / q.b.x, l.y / q.b.y, l.z / q.b.z}, f{e.x / q.b.x, e.y / q.b.y, e.z / q.b.z};
      float k0 = len(e), k1 = len(f);
      return k1 < 1e-6f ? -std::min({q.b.x, q.b.y, q.b.z}) : k0 * (k0 - 1) / k1;
    }
    case BOX: {
      V d = p - q.a, l{std::fabs(dot(d, q.X)) - q.b.x + q.r1, std::fabs(dot(d, q.Y)) - q.b.y + q.r1, std::fabs(dot(d, q.Z)) - q.b.z + q.r1};
      return len({std::max(l.x, 0.f), std::max(l.y, 0.f), std::max(l.z, 0.f)}) + std::min(std::max({l.x, l.y, l.z}), 0.f) - q.r1;
    }
    case TRI: {
      V ba = q.b - q.a, cb = q.c - q.b, ac = q.a - q.c, pa = p - q.a, pb = p - q.b, pc = p - q.c, n = cross(ba, ac);
      auto sg = [](float v) { return v > 0 ? 1.f : -1.f; };
      float in = sg(dot(cross(ba, n), pa)) + sg(dot(cross(cb, n), pb)) + sg(dot(cross(ac, n), pc));
      float d = in < 2 ? std::min({dot2(ba * clamp(dot(ba, pa) / dot2(ba)) - pa), dot2(cb * clamp(dot(cb, pb) / dot2(cb)) - pb), dot2(ac * clamp(dot(ac, pc) / dot2(ac)) - pc)}) : dot(n, pa) * dot(n, pa) / dot2(n);
      return std::sqrt(d) - q.r1;
    }
    case RING: {
      V d = p - q.a; float y = dot(d, q.Y), r = std::sqrt(std::max(0.f, dot2(d) - y * y));
      return std::sqrt((r - q.p1) * (r - q.p1) + y * y) - q.r1;
    }
    case ROBE: { // hanging cloth: a cone with folds. a = top centre, p1 = height, r1/r2 = radii, p2 = fold depth, p3 = number of folds, b.x = squash in z, b.y = lean
      V d = p - q.a; float t = clamp(-d.y / q.p1);
      d.x -= q.b.y * t * t; d.z /= q.b.x;
      float an = std::atan2(d.z, d.x), r = std::sqrt(d.x * d.x + d.z * d.z);
      float fold = std::sin(an * q.p3 + 2.2f * std::sin(t * 2.4f + q.c.x) + q.c.x) * .6f + std::sin(an * q.p3 * 2.3f + t * 3 + q.c.x * 3) * .4f;
      float R = mix(q.r1, q.r2, std::pow(t, .8f)) + q.p2 * t * fold;
      float hem = q.p1 * (1 - q.c.y * (.5f + .5f * std::sin(an * 5 + q.c.x * 7)) - q.c.y * .6f * (.5f + .5f * std::sin(an * 13 + q.c.x)));
      float shell = std::fabs(r - R) - q.flat * .02f, cap = std::max(d.y, -d.y - hem);
      return std::max(shell, cap) * .55f;
    }
    case HEX: { // a hexagonal block, a = centre of the top face, r1 = inner radius, p1 = depth
      V d = p - q.a; float x = std::fabs(d.x), z = std::fabs(d.z);
      const float kx = -.8660254f, ky = .5f, kz = .57735f;
      float t = 2 * std::min(kx * z + ky * x, 0.f); z -= t * kx; x -= t * ky;
      float cx = clamp(z, -kz * q.r1, kz * q.r1);
      float dx = std::sqrt((x - q.r1) * (x - q.r1) + (z - cx) * (z - cx)) * (x > q.r1 ? 1.f : -1.f), dy = std::fabs(d.y + q.p1 * .5f) - q.p1 * .5f;
      return std::min(std::max(dx, dy), 0.f) + std::sqrt(std::max(dx, 0.f) * std::max(dx, 0.f) + std::max(dy, 0.f) * std::max(dy, 0.f)) - .01f;
    }
  }
  return 9;
}
inline float along(const Prim& q, V p) { return q.k == CONE ? mix(q.u0, q.u1, clamp(dot(p - q.a, q.ba) * q.il2)) : 0.f; }

// Fire, lightning and light that hangs in the air.
struct Glow { V a, b; float r1, r2; V hot, cool; float power, wild; int kind; }; // kind 0 flame, 1 halo, 2 bolt, 3 shaft of light
// A flat disc of swirling light: the surface of a gate.
struct Portal { V c, n; float R, tall; V hot, cool; float twist, power, seed, fine = 0; }; // fine adds thin bright threads and dark troughs, for gates seen up close
inline bool portal(const Portal& q, V o, V d, float& t, V& out) {
  float k = dot(d, q.n); if (std::fabs(k) < 1e-4f) return false; float tp = dot(q.c - o, q.n) / k; if (tp <= 0 || tp >= t) return false;
  V p = o + d * tp - q.c, side = norm(cross(q.n, {0, 1, 0})), up = cross(side, q.n); float a = dot(p, side) / q.R, b = dot(p, up) / (q.R * q.tall), r = std::sqrt(a * a + b * b), an = std::atan2(b, a);
  if (r + noise({a * 5, b * 5, q.seed}) * .05f > 1) return false;
  float th = an + q.twist * std::pow(std::max(0.f, 1 - r), 1.6f), n = fbm({std::cos(th) * r * 2.6f, std::sin(th) * r * 2.6f, q.seed}, 5), arms = std::sin(th * 3 + 7 * r + n * 4) * .5f + .5f, lift = smooth(-.25f, .4f, n) * (.35f + .65f * arms);
  float core = std::exp(-r * r * 9), rim = smooth(.74f, 1, r), v = lift * (.35f + .9f * core) + core * 1.1f + rim * (.7f + .8f * smooth(-.2f, .3f, n));
  if (q.fine > 0) {
    float e = std::sqrt(r) * 5, n2 = fbm({std::cos(th) * e + n, std::sin(th) * e, q.seed + 4}, 5), thread = std::pow(1 - std::min(1.f, std::fabs(n2) * 2.4f), 6.f) * smooth(.04f, .3f, r);
    v = lift * (.16f + .8f * core) * (.45f + 1.1f * smooth(-.2f, .35f, n2)) + std::exp(-r * r * 22) * 1.5f + core * .35f + rim * (.45f + .8f * smooth(-.2f, .3f, n)) + thread * .5f * q.fine * (.5f + arms);
  }
  out = mix(q.cool, q.hot, smooth(.45f, 1.5f, v)) * (.05f + v * v * 1.2f) * q.power; t = tp; return true;
}

/* ---------- a sculpture ---------- */

struct Sculpt {
  std::vector<Prim> prims; std::vector<float> blend, cutBlend; std::vector<Mat> mats; std::vector<Glow> glows, inner; std::vector<Portal> portals; // inner: light shut up in glass, which is only seen through it
  std::shared_ptr<Sculpt> glass; // clear glass round or in front of it: a sculpt of its own, whose materials say how it lets light through (see render)
  V lo{9, 9, 9}, hi{-9, -9, -9};
  Rng rng{7};
  bool mirrorOn = false;
  float noiseShift = 0;

  int mat(Mat m) { mats.push_back(m); return int(mats.size()) - 1; }
  void group(float k = 0, float kc = .03f) { blend.push_back(k); cutBlend.push_back(kc); }
  Prim& add(Prim q) {
    if (blend.empty()) group();
    q.group = uint16_t(blend.size() - 1);
    q.ba = q.b - q.a; q.l2 = std::max(dot2(q.ba), 1e-9f); q.rr = q.r1 - q.r2; q.a2 = q.l2 - q.rr * q.rr; q.il2 = 1 / q.l2;
    prims.push_back(q);
    return prims.back();
  }
  // Tapered limb between two points. Flattened along `n` when flat < 1.
  void cone(int m, V a, V b, float r1, float r2, float u0 = 0, float u1 = 1, float flat = 1, V n = {0, 0, 1}) {
    if (len(b - a) <= std::fabs(r1 - r2) + 1e-4f) b = a + norm(b - a) * (std::fabs(r1 - r2) + 2e-4f);
    Prim q; q.k = CONE; q.mat = int16_t(m); q.a = a; q.b = b; q.r1 = r1; q.r2 = r2; q.u0 = u0; q.u1 = u1; q.flat = flat;
    if (flat < 1) { V d = norm(b - a); q.Z = norm(n - d * dot(n, d)); }
    add(q);
    if (mirrorOn && (std::fabs(a.z) > 1e-4f || std::fabs(b.z) > 1e-4f)) { q.a.z = -a.z; q.b.z = -b.z; q.Z.z = -q.Z.z; add(q); }
  }
  void ell(int m, V c, V r, V fwd = {1, 0, 0}, V up = {0, 1, 0}, bool cut = false) {
    Prim q; q.k = ELL; q.mat = int16_t(m); q.a = c; q.b = r; q.cut = cut;
    auto set = [&](V f, V u) { q.X = norm(f); q.Z = norm(cross(q.X, u)); q.Y = cross(q.Z, q.X); };
    set(fwd, up); V keep = q.b; add(q); prims.back().b = keep;
    if (mirrorOn && std::fabs(c.z) > 1e-4f) { q.a.z = -c.z; set({fwd.x, fwd.y, -fwd.z}, {up.x, up.y, -up.z}); add(q); prims.back().b = keep; }
  }
  void cut(V c, V r, V fwd = {1, 0, 0}, V up = {0, 1, 0}) { ell(0, c, r, fwd, up, true); }
  void box(int m, V c, V h, float round = .01f, V fwd = {1, 0, 0}, V up = {0, 1, 0}, bool cutIt = false) {
    Prim q; q.k = BOX; q.mat = int16_t(m); q.a = c; q.r1 = round; q.cut = cutIt;
    auto set = [&](V f, V u) { q.X = norm(f); q.Z = norm(cross(q.X, u)); q.Y = cross(q.Z, q.X); };
    set(fwd, up); q.b = h; add(q); prims.back().b = h;
    if (mirrorOn && std::fabs(c.z) > 1e-4f) { q.a.z = -c.z; set({fwd.x, fwd.y, -fwd.z}, {up.x, up.y, -up.z}); add(q); prims.back().b = h; }
  }
  void tri(int m, V a, V b, V c, float th = .008f) {
    Prim q; q.k = TRI; q.mat = int16_t(m); q.a = a; q.b = b; q.c = c; q.r1 = th; add(q); prims.back().r1 = th;
    if (mirrorOn) { q.a.z = -a.z; q.b.z = -b.z; q.c.z = -c.z; add(q); prims.back().r1 = th; }
  }
  void ring(int m, V c, V axis, float R, float r) { Prim q; q.k = RING; q.mat = int16_t(m); q.a = c; q.Y = norm(axis); add(q); prims.back().p1 = R; prims.back().r1 = r; }
  void robe(int m, V top, float h, float r1, float r2, float depth, float folds, float squash = 1, float lean = 0, float seed = 1, float torn = .1f, float thick = 1) {
    Prim q; q.k = ROBE; q.mat = int16_t(m); q.a = top; add(q); Prim& p = prims.back();
    p.b = {squash, lean, 0}; p.c = {seed, torn, 0}; p.p1 = h; p.r1 = r1; p.r2 = r2; p.p2 = depth; p.p3 = folds; p.flat = thick;
  }
  void hexagon(int m, V top, float R, float depth) { Prim q; q.k = HEX; q.mat = int16_t(m); q.a = top; add(q); prims.back().r1 = R; prims.back().p1 = depth; }

  // A smooth tube through points.
  static V curve(const std::vector<V>& p, float t) {
    int n = int(p.size()) - 1; float f = clamp(t) * n; int i = std::min(int(f), n - 1); f -= i;
    V a = p[std::max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[std::min(i + 2, n)];
    return (b * 2 + (c - a) * f + (a * 2 - b * 5 + c * 4 - d) * (f * f) + (b * 3 - a - c * 3 + d) * (f * f * f)) * .5f;
  }
  static float curve(const std::vector<float>& r, float t) { int n = int(r.size()) - 1; float f = clamp(t) * n; int i = std::min(int(f), n - 1); f -= i; f = f * f * (3 - 2 * f); return mix(r[i], r[i + 1], f); }
  void tube(int m, const std::vector<V>& p, const std::vector<float>& r, int seg = 0, float flat = 1, V n = {0, 0, 1}, float u0 = 0, float u1 = 1) {
    if (!seg) seg = std::max(2, int(p.size() - 1) * 4);
    for (int i = 0; i < seg; i++) { float a = float(i) / seg, b = float(i + 1) / seg; cone(m, curve(p, a), curve(p, b), curve(r, a), curve(r, b), mix(u0, u1, a), mix(u0, u1, b), flat, n); }
  }
  // Curved spike: starts along d1 and bends towards d2.
  void horn(int m, V base, V d1, V d2, float L, float r, int seg = 6, float flat = 1, V n = {0, 0, 1}) {
    d1 = norm(d1); d2 = norm(d2); V p = base;
    for (int i = 0; i < seg; i++) {
      float a = float(i) / seg, b = float(i + 1) / seg; V q = p + norm(mix(d1, d2, (a + b) * .5f)) * (L / seg);
      auto rad = [&](float t) { return std::max(.0015f, r * std::pow(std::max(1 - t, 1e-6f), .85f)); }; // 1 - t can round below zero
      cone(m, p, q, rad(a), rad(b), a, b, flat, n); p = q;
    }
  }
  // Many spikes along a path: manes, hackles, crests.
  void bristle(int m, const std::vector<V>& path, int count, float spread, V d1, V d2, float L0, float L1, float r, float fan = 1.2f, int seg = 3, float t0 = 0, float t1 = 1) {
    bool keep = mirrorOn; mirrorOn = false;
    for (int i = 0; i < count; i++) {
      float t = mix(t0, t1, (i + rng.u()) / count), z = rng.r(-1, 1);
      V b = curve(path, t); b.z += z * spread; b.y -= z * z * spread * .7f;
      V j = rng.ball() * .28f, side{0, -std::fabs(z) * .35f, z * fan};
      horn(m, b, d1 + j + side * .5f, d2 + j + side, mix(L0, L1, rng.u()) * (1 - .35f * std::fabs(z)), r * rng.r(.7f, 1.15f), seg);
    }
    mirrorOn = keep;
  }
  void teeth(int m, V a, V b, int n, V dir, float L, float r, float bend = 0) {
    for (int i = 0; i < n; i++) { float t = (i + .5f) / n; V p = mix(a, b, t); float k = .65f + .5f * rng.u(); horn(m, p, dir, dir + V{bend, 0, 0}, L * k, r * k, 3); }
  }
  void eye(int m, V p, V r, V fwd = {1, 0, 0}, V up = {0, 1, 0}) { ell(m, p, r, fwd, up); }
  void flame(V a, V b, float r1, float r2, V hot, V cool, float power = 1, float wild = 1) { glows.push_back({a, b, r1, r2, hot, cool, power, wild, 0}); if (mirrorOn && std::fabs(a.z) > 1e-4f) { a.z = -a.z; b.z = -b.z; glows.push_back({a, b, r1, r2, hot, cool, power, wild, 0}); } }
  void halo(V a, float r, V c, float power = 1) { glows.push_back({a, a + V{0, .001f, 0}, r, r, c, c, power, 0, 1}); }
  void shaft(V a, V b, float r1, float r2, V c, float power = 1) { glows.push_back({a, b, r1, r2, c, c, power, 0, 3}); }
  void bolt(V a, V b, V c, float jag, int seg, float power = 1, float w = .008f) {
    V p = a; for (int i = 1; i <= seg; i++) { V q = i == seg ? b : mix(a, b, float(i) / seg) + rng.ball() * jag; glows.push_back({p, q, w, w * .7f, c, c, power, 0, 2}); p = q; }
  }

  /* ----- finding the surface ----- */

  int G = 44; V cell; std::vector<uint32_t> start; std::vector<uint16_t> list;
  int B = 0, Bx = 0, By = 0, Bz = 0; float bs = 1; V blo; std::vector<float> baked;

  void box3(const Prim& q, V& a, V& b) const {
    float r = std::max(q.r1, q.r2); V p0 = q.a, p1 = q.a;
    if (q.k == CONE) p1 = q.b; else if (q.k == ELL) { V e{std::fabs(q.X.x) * q.b.x + std::fabs(q.Y.x) * q.b.y + std::fabs(q.Z.x) * q.b.z, std::fabs(q.X.y) * q.b.x + std::fabs(q.Y.y) * q.b.y + std::fabs(q.Z.y) * q.b.z, std::fabs(q.X.z) * q.b.x + std::fabs(q.Y.z) * q.b.y + std::fabs(q.Z.z) * q.b.z}; a = q.a - e; b = q.a + e; return; }
    else if (q.k == BOX) { float e = len(q.b); a = q.a - V{e, e, e}; b = q.a + V{e, e, e}; return; }
    else if (q.k == RING) r = q.p1 + q.r1;
    else if (q.k == ROBE) { float e = std::max(q.r1, q.r2) + q.p2 + .05f; a = q.a + V{-e + std::min(0.f, q.b.y), -q.p1, -e * std::max(1.f, q.b.x)}; b = q.a + V{e + std::max(0.f, q.b.y), .02f, e * std::max(1.f, q.b.x)}; return; }
    else if (q.k == HEX) { float e = q.r1 * 1.16f; a = q.a + V{-e, -q.p1, -e}; b = q.a + V{e, .02f, e}; return; }
    a = {std::min(p0.x, p1.x) - r, std::min(p0.y, p1.y) - r, std::min(p0.z, p1.z) - r}; b = {std::max(p0.x, p1.x) + r, std::max(p0.y, p1.y) + r, std::max(p0.z, p1.z) + r};
    if (q.k == TRI) { a = {std::min(a.x, q.c.x - r), std::min(a.y, q.c.y - r), std::min(a.z, q.c.z - r)}; b = {std::max(b.x, q.c.x + r), std::max(b.y, q.c.y + r), std::max(b.z, q.c.z + r)}; }
  }
  void prepare(int bakeRes = 150) {
    for (auto& q : prims) if (!q.cut) { V a, b; box3(q, a, b); lo = {std::min(lo.x, a.x), std::min(lo.y, a.y), std::min(lo.z, a.z)}; hi = {std::max(hi.x, b.x), std::max(hi.y, b.y), std::max(hi.z, b.z)}; }
    V pad{.09f, .09f, .09f}; lo = lo - pad; hi = hi + pad; cell = (hi - lo) / float(G);
    float h = len(cell) * .5f; int total = G * G * G;
    std::vector<std::vector<uint16_t>> lists(total); parallel(G, [&](int k) {
      std::vector<float> d(prims.size());
      for (int j = 0; j < G; j++) for (int i = 0; i < G; i++) {
        V c = lo + V{(i + .5f) * cell.x, (j + .5f) * cell.y, (k + .5f) * cell.z}; float m = 1e9f;
        for (size_t n = 0; n < prims.size(); n++) { d[n] = dist(prims[n], c); if (!prims[n].cut) m = std::min(m, d[n]); }
        auto& L = lists[(k * G + j) * G + i];
        for (size_t n = 0; n < prims.size(); n++) { float kk = blend[prims[n].group] + .1f, loose = prims[n].k == ELL || prims[n].flat < 1 ? 1.35f : 1; if (d[n] - h * loose < m + h + kk) L.push_back(uint16_t(n)); }
      }
    });
    start.assign(total + 1, 0); list.clear();
    for (int i = 0; i < total; i++) { start[i] = uint32_t(list.size()); list.insert(list.end(), lists[i].begin(), lists[i].end()); }
    start[total] = uint32_t(list.size());
    // A coarse copy of the whole field makes shadows and smoke cheap.
    blo = lo - V{.35f, .1f, .35f}; V bhi = hi + V{.35f, .7f, .35f}, s = bhi - blo; bs = std::max({s.x, s.y, s.z}) / bakeRes;
    Bx = int(s.x / bs) + 2; By = int(s.y / bs) + 2; Bz = int(s.z / bs) + 2; baked.resize(size_t(Bx) * By * Bz);
    parallel(Bz, [&](int k) { for (int j = 0; j < By; j++) for (int i = 0; i < Bx; i++) baked[(size_t(k) * By + j) * Bx + i] = field(blo + V{i * bs, j * bs, k * bs}); });
    if (glass) glass->prepare(24);
  }
  static void parallel(int n, const std::function<void(int)>& f) {
    static const int T = getenv("ART_THREADS") ? atoi(getenv("ART_THREADS")) : std::max(1u, std::thread::hardware_concurrency()); std::atomic<int> next{0}; std::vector<std::thread> t;
    for (int i = 0; i < T; i++) t.emplace_back([&] { for (int k; (k = next++) < n;) f(k); });
    for (auto& x : t) x.join();
  }
  float outside(V p) const { V d{std::max({lo.x - p.x, p.x - hi.x, 0.f}), std::max({lo.y - p.y, p.y - hi.y, 0.f}), std::max({lo.z - p.z, p.z - hi.z, 0.f})}; return len(d); }
  float field(V p, int* hit = nullptr) const {
    float o = outside(p); if (o > 0) { V q{clamp(p.x, lo.x + 1e-4f, hi.x - 1e-4f), clamp(p.y, lo.y + 1e-4f, hi.y - 1e-4f), clamp(p.z, lo.z + 1e-4f, hi.z - 1e-4f)}; return std::max(o, field(q, hit) * .5f + o * .7f); }
    int i = std::min(G - 1, int((p.x - lo.x) / cell.x)), j = std::min(G - 1, int((p.y - lo.y) / cell.y)), k = std::min(G - 1, int((p.z - lo.z) / cell.z)), c = (k * G + j) * G + i;
    const uint16_t *it = &list[0] + start[c], *end = &list[0] + start[c + 1]; float best = 1e3f; int bp = -1;
    while (it < end) {
      int g = prims[*it].group, gp = -1; float K = blend[g], d = 1e3f, dm = 1e3f, ct = 1e3f;
      for (; it < end && prims[*it].group == g; ++it) {
        const Prim& q = prims[*it]; float e = dist(q, p);
        if (q.cut) { ct = std::min(ct, e); continue; }
        if (e < dm) { dm = e; gp = *it; }
        if (K > 0) { float h = std::max(K - std::fabs(d - e), 0.f) / K; d = std::min(d, e) - h * h * K * .25f; } else d = std::min(d, e);
      }
      if (ct < 1e2f) { float kc = cutBlend[g], h = std::max(kc - std::fabs(d + ct), 0.f) / kc; d = std::max(d, -ct) + h * h * kc * .25f; }
      if (d < best) { best = d; bp = gp; }
    }
    if (hit) *hit = bp;
    return best;
  }
  float coarse(V p) const {
    V q = (p - blo) / bs; if (q.x < 0 || q.y < 0 || q.z < 0 || q.x >= Bx - 1 || q.y >= By - 1 || q.z >= Bz - 1) return .4f;
    int i = int(q.x), j = int(q.y), k = int(q.z); float x = q.x - i, y = q.y - j, z = q.z - k;
    const float* b = &baked[(size_t(k) * By + j) * Bx + i]; size_t dy = Bx, dz = size_t(By) * Bx;
    return mix(mix(mix(b[0], b[1], x), mix(b[dy], b[dy + 1], x), y), mix(mix(b[dz], b[dz + 1], x), mix(b[dz + dy], b[dz + dy + 1], x), y), z);
  }
  // Surface detail, as a height.
  float detail(const Prim& q, V p) const {
    const Mat& m = mats[q.mat]; if (m.amp <= 0) return 0;
    V w = p * m.freq + V{noiseShift, 0, 0};
    switch (m.skin) {
      case FUR: case FEATHER: { V d = q.k == CONE ? norm(q.ba) : norm(V{.8f, -.5f, 0}), a, b; basis(d, a, b); float warp = noise(p * 5) * .12f; V s{dot(p, d) * 2.2f * m.freq, (dot(p, a) + warp * .3f) * 15 * m.freq, (dot(p, b) + warp * .3f) * 15 * m.freq}; float n = 1 - std::fabs(noise(s)); return m.amp * (n * .75f + noise(s * 2.3f) * .3f - .3f); }
      case BARK: { V d = q.k == CONE ? norm(q.ba) : V{0, 1, 0}, a, b; basis(d, a, b); V s{dot(p, d) * 1.6f * m.freq, dot(p, a) * 8 * m.freq, dot(p, b) * 8 * m.freq}; float n = std::fabs(noise(s + V{0, noise(p * 6), 0})); return m.amp * (n * 1.7f - .5f + noise(s * 3) * .25f); }
      case HIDE: return m.amp * (ridged(w * 2, 3) * 1.4f - .7f + noise(w * 9) * .22f);
      case ROCK: { float f1, f2; uint32_t id; cells(w * 1.5f + V{noise(w * 2) * .3f, 0, 0}, f1, f2, id); return m.amp * ((id & 255) / 255.f * .9f - .5f - .9f * smooth(.12f, 0, f2 - f1) + fbm(w * 5, 4) * .8f); }
      case SCALE: { float f1, f2; uint32_t id; cells(w * 6, f1, f2, id); return m.amp * (smooth(0, .35f, f2 - f1) - .5f + noise(w * 24) * .1f); }
      case CLOTH: return m.amp * (fbm(V{w.x * 3, w.y * .7f, w.z * 3}, 3) * 1.6f + noise(w * 30) * .06f);
      case METAL: return m.amp * (fbm(w * 3, 3) * .8f - .5f * smooth(.9f, 1, ridged(w * 2.2f, 2) * 1.35f));
      case BONE: { V d = q.k == CONE ? norm(q.ba) : V{1, 0, 0}, a, b; basis(d, a, b); return m.amp * (noise(V{dot(p, d) * 3, dot(p, a) * 26, dot(p, b) * 26}) * .7f + fbm(w * 5, 3) * .6f); }
      case CHITIN: return m.amp * (fbm(w * 2.2f, 3) + .35f * noise(w * 13));
      case GROUND: return m.amp * (fbm(w * 1.3f, 5) * 1.6f + ridged(w * 3, 3) * .4f - .2f);
      default: return m.amp * fbm(w * 4, 3);
    }
  }
  float full(V p, int* hit = nullptr) const { int h; float d = field(p, &h); if (hit) *hit = h; if (h >= 0 && d < .09f) d -= detail(prims[h], p); return d; }
  bool trace(V o, V d, float& t, float tmax, int& hit, float eps) const {
    // clip to the bounding box first
    float a = t, b = tmax; const float O[3]{o.x, o.y, o.z}, D[3]{d.x, d.y, d.z}, L[3]{lo.x, lo.y, lo.z}, H[3]{hi.x, hi.y, hi.z};
    for (int i = 0; i < 3; i++) { float inv = 1 / (std::fabs(D[i]) < 1e-9f ? 1e-9f : D[i]), t0 = (L[i] - O[i]) * inv, t1 = (H[i] - O[i]) * inv; if (t0 > t1) std::swap(t0, t1); a = std::max(a, t0); b = std::min(b, t1); }
    if (a > b) return false;
    t = a;
    for (int i = 0; i < 220 && t < b; i++) { float s = full(o + d * t, &hit); if (s < eps) return true; t += std::max(s * .72f, eps * .6f); }
    return false;
  }
  float clear(V o, V d, float tmax) const { // 1 when nothing is in the way
    float t = bs * 1.4f;
    for (int i = 0; i < 60 && t < tmax; i++) { V p = o + d * t; float s = coarse(p); if (s < bs * .12f) return 0; if (s >= .4f && outside(p) > .3f) return 1; t += std::max(s * .9f, bs * .5f); }
    return 1;
  }
};

/* ---------- light and camera ---------- */

struct Lamp { V dir, col; float soft; V at{}; float reach = 0; }; // with a reach it is a lamp standing at `at`, dimming with distance; without, moonlight
struct Look {
  std::vector<Lamp> lamps; V skyTop{.02f, .03f, .05f}, skyLow{.004f, .005f, .008f};
  bool shadow = false;        // one of yours: black, smoking, lit from within
  V aura{.05f, .22f, 1}, aura2{.3f, .08f, .9f}; float smoke = 0, exposure = 1, bloom = 1;
  V eye{.35f, .75f, 1};
  V mist{}, haze{}; float mistTop = 0, mistHex = 0, hazeFrom = 0, hazeDeep = 0, hazeFall = 3; // ground mist, and the colour things fade to far away
  V up{0, 1, 0}; int steps = 46; float dim = 0; // how finely hanging light is sampled, and how much the frame darkens at its edges
};
struct Cam { V eye, at; float fov = 22; float cx = 0, cy = 0; bool flat = false; float size = 2, far = 8; V up{0, 1, 0}; float floor = -99; }; // floor: how high the ground is that a body lies on, if there is any
struct Image { int w, h; std::vector<V> col, glow; std::vector<float> a, depth; };

inline V sky(const Look& L, V d) {
  V c = mix(L.skyLow, L.skyTop, smooth(-.3f, .9f, dot(d, L.up)));
  for (auto& l : L.lamps) if (l.reach <= 0) c += l.col * (.34f * smooth(.72f, .97f, dot(d, l.dir)));
  return c;
}
inline float ggx(V n, V v, V l, float a) {
  V h = norm(v + l); float nh = clamp(dot(n, h)), nv = clamp(dot(n, v), .02f), nl = clamp(dot(n, l), .02f), a2 = a * a, d = nh * nh * (a2 - 1) + 1;
  float D = a2 / (3.14159f * d * d + 1e-7f), k = (a + 1) * (a + 1) / 8;
  return D / (4 * (nl * (1 - k) + k) * (nv * (1 - k) + k));
}

inline Image render(const Sculpt& S, const Look& L, const Cam& C, int W, int H, int aa, int lightSamples, uint32_t seed = 1) {
  Image I{W, H, std::vector<V>(W * H), std::vector<V>(W * H), std::vector<float>(W * H), std::vector<float>(W * H)};
  V f = norm(C.at - C.eye), r = norm(cross(f, C.up)), u = cross(r, f);
  float z = 1 / std::tan(C.fov * .5f * 3.14159f / 180), R = len(C.at - C.eye), tmax = R + C.far, px = C.flat ? C.size * 2 / H : 2 * R / (z * H);
  Sculpt::parallel(H, [&](int y) {
    Rng g(seed * 7919u + uint32_t(y) * 104729u);
    for (int x = 0; x < W; x++) {
      V col, em; float cover = 0, dep = 0; int N = aa * aa;
      for (int s = 0; s < N; s++) {
        float sx = (x + (s % aa + g.u()) / aa) * 2 - W, sy = H - (y + (s / aa + g.u()) / aa) * 2; sx = sx / H + C.cx; sy = sy / H + C.cy;
        V o = C.eye, d = norm(f * z + r * sx + u * sy);
        if (C.flat) { o = C.eye + r * (sx * C.size) + u * (sy * C.size); d = f; }
        // Clear glass: what stands behind it is seen through its walls, a little bent, and each wall throws back the lamps and the sky, most where it is seen edge on.
        // c1 is what one wall lets through, c2 the colour of its thick edges, sheen how strongly it shines, through how much it bends.
        V veil{}, thru{1, 1, 1}, edge{}; float ahead = 0; auto wall = [&](float at) {
          const Sculpt& Q = *S.glass; V p = o + d * at; int h = -1; float e = std::max(px, .0015f); Q.full(p, &h); const Mat& m = Q.mats[Q.prims[std::max(h, 0)].mat];
          float a1 = Q.full(p + V{e, -e, -e}), a2 = Q.full(p + V{-e, -e, e}), a3 = Q.full(p + V{-e, e, -e}), a4 = Q.full(p + V{e, e, e}); V n = norm(V{a1 - a2 - a3 + a4, -a1 - a2 + a3 + a4, -a1 + a2 - a3 + a4}); if (dot(n, d) > 0) n = -n;
          float nv = clamp(-dot(n, d)), F = (.04f + .96f * std::pow(1 - nv, 5.f)) * m.sheen, thick = .6f / std::max(nv, .12f); V rf = norm(d - n * (2 * dot(d, n))), q = p + n * (S.bs * 2), add = S.clear(q, rf, 2) > 0 ? sky(L, rf) * F : V{};
          for (auto& l : L.lamps) { V to = l.reach > 0 ? l.at - p : l.dir, ld = norm(to); float gap = l.reach > 0 ? len(to) : 4, dim = l.reach > 0 ? 1 / (1 + gap * gap / (l.reach * l.reach)) : 1, nl = dot(n, ld); if (nl > 0 && dim > .004f) add += l.col * (std::min(F * ggx(n, -d, ld, m.rough * m.rough + l.soft * .07f) * nl, 1.2f) * dim * S.clear(q, ld, std::min(gap, 14.f))); }
          V let{std::pow(m.c1.x, thick), std::pow(m.c1.y, thick), std::pow(m.c1.z, thick)}; veil += thru * (add + m.c2 * (V{1, 1, 1} - let)); thru = thru * let; edge = n * (m.through * (1 - nv));
        };
        if (S.glass) { float at = .01f, front = .01f; int h; if (S.glass->trace(o, d, at, tmax, h, px * .35f) && !(S.trace(o, d, front, at, h, px * .35f) && h >= 0)) { wall(at); o = o + d * at; d = norm(d - edge); ahead = at; } }
        float t = .01f; int hit = -1; bool ok = S.trace(o, d, t, tmax, hit, px * .35f) && hit >= 0, through = false;
        if (ahead > 0) { float at = px * 8, far = ok ? t : tmax; while (at < far) { float in = -S.glass->full(o + d * at); if (in < px * .3f) { wall(at); break; } at += std::max(in * .8f, px * .5f); } em += veil; if (!ok) cover += 1 - thru.y; }
        V pc; for (auto& q : S.portals) { float tp = ok ? t : tmax; if (portal(q, o, d, tp, pc)) { ok = false; t = tp; through = true; } }
        // Of the ground you see only the dark a body leaves on it: how much of what is above that spot is in the way.
        if (C.floor > -9) if (float dn = dot(d, C.up); dn < -1e-4f) if (float tf = (C.floor - dot(o, C.up)) / dn; tf > 0 && (!ok || tf < t)) {
          ok = false; V p = o + d * tf + C.up * (S.bs * .6f); float shut = 0; for (int k = 0; k < 20; k++) shut += 1 - S.clear(p, norm(C.up + norm(g.ball()) * .98f), 1.6f);
          cover += clamp(shut / 20 * 1.4f - .06f) * smooth(.3f, .02f, S.outside(p)) * .94f;
        }
        if (through) { cover++; dep += t + ahead; em += pc * thru; }
        else if (ok) {
          V p = o + d * t; float e = std::max(px * .6f, .0011f);
          float a1 = S.full(p + V{e, -e, -e}), a2 = S.full(p + V{-e, -e, e}), a3 = S.full(p + V{-e, e, -e}), a4 = S.full(p + V{e, e, e});
          V n = norm(V{a1 - a2 - a3 + a4, -a1 - a2 + a3 + a4, -a1 + a2 - a3 + a4}), v = -d;
          const Prim& q = S.prims[hit]; const Mat& m = S.mats[q.mat]; float al = along(q, p);
          cover++; dep += t + ahead;
          float mixN = smooth(-.28f, .32f, fbm(p * 3.1f + V{4, 2, 9}, 4)); V c = mix(m.c1, m.c2, mixN); float rough = clamp(m.rough + .12f * noise(p * 11), .08f, 1);
          const float stain = m.stain > 0 ? 1 - m.stain * smooth(-.05f, .22f, fbm(p * m.veinF, 5)) : 1; c = c * stain;
          if (m.skin == ROCK || m.skin == GROUND) c = c * (.75f + .5f * smooth(-.3f, .4f, noise(p * 17)));
          if (m.snow > 0) c = mix(c, V{.62f, .68f, .8f}, m.snow * smooth(.45f, .8f, n.y + noise(p * 9) * .3f));
          V glow{};
          if (m.eye) glow = L.shadow ? L.eye * (lum(m.glow) * .9f + 2) : m.glow;
          else if (lum(m.glow) > 0) {
            float k = m.flat; if (m.veins > 0) { float w = 1 - std::fabs(noise(p * m.veinF + V{noise(p * m.veinF * 2.1f) * .5f, 0, 0})); k += m.veins * std::pow(w, 46.f) * smooth(-.02f, .4f, noise(p * m.veinF * .4f + V{9, 9, 9})); }
            if (m.tip > 0) k += m.tip * std::pow(al, 2.2f); glow = m.glow * (k * stain);
          }
          V behind{}; if (m.deep > 0) { // the look goes on into the glass, bends, loses its red first, and comes out into the dark at the back
            float ci = clamp(-dot(d, n)), st = m.deep / 12, s1 = st * g.u(); V in = d * .667f + n * (.667f * ci - std::sqrt(1 - .445f * (1 - ci * ci))), dye{13, 2.6f, 2.8f};
            for (int i = 0; i < 12; i++, s1 += st) for (auto& e : S.inner) { V ba = e.b - e.a, pa = p + in * s1 - e.a; float h = clamp(dot(pa, ba) / std::max(dot(ba, ba), 1e-9f)), rad = mix(e.r1, e.r2, h), w = dot2(pa - ba * h) / (rad * rad); if (w < 6) glow += e.hot * V{std::exp(-dye.x * s1), std::exp(-dye.y * s1), std::exp(-dye.z * s1)} * (std::exp(-w * 1.6f) * e.power * st); }
            behind = sky(L, in) * (c * 2.5f + V{.004f, .012f, .014f});
          }
          if (L.shadow && !m.eye) { float k = .010f + .10f * lum(c); c = V{k * .72f, k * .86f, k * 1.35f}; rough = clamp(rough * .85f, .16f, .8f); glow = mix(L.aura, L.aura2, .25f) * std::min(1.4f, lum(glow) * 1.1f); }
          V f0 = mix(V{.04f, .04f, .04f}, c, m.metal), df = c * (1 - m.metal), out = behind; float a = rough * rough, nv = clamp(dot(n, v)); V p2 = p + n * (S.bs * .75f);
          for (auto& l : L.lamps) for (int k = 0; k < lightSamples; k++) {
            V to = l.reach > 0 ? l.at + g.ball() * l.soft - p : l.dir + g.ball() * l.soft; float gap = l.reach > 0 ? len(to) : 4, dim = l.reach > 0 ? 1 / (1 + gap * gap / (l.reach * l.reach)) : 1; if (dim < .004f) continue;
            V ld = norm(to); float nl = dot(n, ld), wrap = m.through > 0 ? clamp(-nl) * m.through : 0;
            if (nl <= 0 && wrap <= 0) continue;
            float vis = S.clear(nl > 0 ? p2 : p - n * (S.bs * 1.5f), ld, std::min(gap, 14.f)) * dim; if (vis <= 0) continue;
            V hh = norm(v + ld); float fr = std::pow(1 - clamp(dot(v, hh)), 5.f); V F = f0 + (V{1, 1, 1} - f0) * fr;
            V add = nl > 0 ? (df * .318f + F * ggx(n, v, ld, a) + df * (m.sheen * std::pow(1 - nv, 3.f))) * nl : V{};
            out += l.col * (add + df * wrap) * (vis / lightSamples);
          }
          int B = std::max(1, lightSamples);
          for (int k = 0; k < B; k++) {
            V h = norm(n + norm(g.ball()) * .98f); float vis = S.clear(p2, h, 1.6f); out += (vis > 0 ? sky(L, h) : L.skyLow * .3f) * df * (1.f / B);
            V rf = norm(d - n * (2 * dot(d, n)) + g.ball() * (a * .9f)); if (dot(rf, n) > 0) { V F = f0 + (V{1, 1, 1} - f0) * (std::pow(1 - nv, 5.f) * (1 - rough * .8f)); bool open = S.clear(p2, rf, S.portals.empty() ? 2 : 14) > 0; V see = open ? sky(L, rf) : V{}, pc; float far = 60; if (open) for (auto& q : S.portals) if (portal(q, p2, rf, far, pc)) see = pc * .8f; out += see * F * (1.f / B); }
          }
          // soot and dirt towards the ground, and shadows that melt into the floor
          if (L.hazeDeep > 0) { float most = std::max({out.x, out.y, out.z}); if (most > 3) out = out * (3 / most); } // no stray sparkles in the big pictures
          col += out * thru; em += glow * thru;
        } else t = tmax;
        // light that hangs in the air: fire, bolts, smoke
        if ((!S.glows.empty() || L.smoke > 0 || L.mistTop > 0) && s % 2 == 0) {
          V lo = S.blo, hi = S.blo + V{(S.Bx - 1) * S.bs, (S.By - 1) * S.bs, (S.Bz - 1) * S.bs}; float a = .01f, b = t; const float O[3]{o.x, o.y, o.z}, D[3]{d.x, d.y, d.z}, A[3]{lo.x, lo.y, lo.z}, Z[3]{hi.x, hi.y, hi.z};
          for (int i = 0; i < 3; i++) { float inv = 1 / (std::fabs(D[i]) < 1e-9f ? 1e-9f : D[i]), t0 = (A[i] - O[i]) * inv, t1 = (Z[i] - O[i]) * inv; if (t0 > t1) std::swap(t0, t1); a = std::max(a, t0); b = std::min(b, t1); }
          if (a < b) {
            const int M = L.steps; float st = (b - a) / M, tt = a + st * g.u(); V sum{}, fire{}; float w = 2.f / N;
            for (int i = 0; i < M; i++, tt += st) {
              V p = o + d * tt;
              if (L.smoke > 0) {
                // It hangs behind the figure and thins out before the volume ends.
                float thin = smooth(0, .3f, std::min({p.x - lo.x, hi.x - p.x, p.z - lo.z, hi.z - p.z, (hi.y - p.y) * .8f, (p.y - lo.y) * 2})) * (ok ? .26f : 1);
                float hgt = thin * smooth(-.1f, .35f, p.y), d1 = std::min(S.coarse(p - V{0, .16f, 0}), S.coarse(p - V{.03f, .34f, 0}) + .05f);
                if (d1 < .2f) { V wp = p * 2.7f + V{0, -1.7f, 0}; float n1 = noise(wp * 1.3f), k = fbm(wp + V{n1, n1 * .5f, -n1} * .9f, 4), dn = smooth(.2f, -.03f, d1) * smooth(.02f, .36f, k) * hgt; sum += mix(L.aura, L.aura2, smooth(.02f, .17f, d1 + n1 * .05f)) * (dn * st * L.smoke * 7); }
                float low = thin * smooth(.34f, .0f, p.y) * smooth(.34f, 0, S.coarse({p.x, std::max(p.y, .12f), p.z})); if (low > 0) sum += L.aura2 * (low * st * L.smoke * 1.3f * smooth(-.15f, .4f, fbm(p * 3.4f, 3)));
              }
              if (L.mistTop > 0 && p.y < L.mistTop) sum += L.mist * (st * (L.mistHex > 0 ? smooth(L.mistHex, L.mistHex * .62f, std::max(std::fabs(p.x), std::fabs(p.z) * .866f + std::fabs(p.x) * .5f)) : 1) * smooth(L.mistTop, 0, p.y) * smooth(-.25f, .45f, fbm(V{p.x * .9f, p.y * 1.8f, p.z * .9f} + V{3, 1, 5}, 4)));
              for (auto& e : S.glows) {
                V ba = e.b - e.a, pa = p - e.a; float h = clamp(dot(pa, ba) / std::max(dot(ba, ba), 1e-9f)), rad = mix(e.r1, e.r2, h);
                if (e.kind == 0) {
                  float q = len(pa - ba * h); if (q > rad * 2.4f) continue; V wp = p * 4.2f + V{0, -3, 0}; float n1 = fbm(wp, 3) * e.wild; q = len(pa - ba * h + V{n1, n1 * .3f, -n1} * (rad * 1.7f)) / rad;
                  float k = smooth(1, .1f, q) * (1 - .35f * h); if (k > 0) fire += mix(e.cool, e.hot, smooth(.25f, .85f, k)) * (k * k * st * e.power * 9);
                } else if (e.kind == 1) { float q = dot(pa, pa) / (rad * rad); if (q < 9) fire += e.hot * (std::exp(-q * 2.2f) * st * e.power * 2); }
                else if (e.kind == 3) { float q = len(pa - ba * h) / rad; if (q < 1) sum += e.hot * ((1 - q) * (1 - q) * smooth(0, .12f, h) * (1 - .75f * h) * st * e.power * (.75f + .5f * noise(p * 1.3f))); }
                else { float q = len(pa - ba * h) / rad; if (q < 14) fire += e.hot * (st * e.power * 14 / (1 + q * q * 1.5f)); }
              }
            }
            if (L.shadow) { float l = lum(fire); fire = mix(L.aura, L.eye, clamp(l * .6f)) * (l * 1.3f); }
            em += (sum + fire) * thru * (w * N * .5f);
          }
        }
      }
      int i = y * W + x; I.col[i] = col * (1.f / N); I.glow[i] = em * (1.f / N); I.a[i] = cover / N; I.depth[i] = cover > 0 ? dep / cover : tmax;
      if (L.hazeDeep > 0) { V d = norm(f * z + r * ((x * 2.f - W) / H + C.cx) + u * ((H - y * 2.f) / H + C.cy)); V hz = L.haze * ((.12f + std::exp(-std::fabs(d.y) * L.hazeFall)) * (.8f + .9f * fbm(V{d.x * 2.6f, d.y * 5, d.z * 2.6f} + V{L.hazeFall, 0, 0}, 5))); I.col[i] = mix(hz, I.col[i], std::exp(-std::max(0.f, I.depth[i] - L.hazeFrom) / L.hazeDeep) * I.a[i]); }
    }
  });
  return I;
}

/* ---------- finishing ---------- */

inline void blur(std::vector<V>& a, int W, int H, float s) {
  int r = int(s * 2.6f) + 1; std::vector<float> k(r + 1); float t = 0; for (int i = 0; i <= r; i++) { k[i] = std::exp(-.5f * i * i / (s * s)); t += i ? 2 * k[i] : k[i]; } for (auto& v : k) v /= t;
  std::vector<V> b(a.size());
  Sculpt::parallel(H, [&](int y) { for (int x = 0; x < W; x++) { V c{}; for (int i = -r; i <= r; i++) { int q = x + i; if (q >= 0 && q < W) c += a[y * W + q] * k[std::abs(i)]; } b[y * W + x] = c; } });
  Sculpt::parallel(H, [&](int y) { for (int x = 0; x < W; x++) { V c{}; for (int i = -r; i <= r; i++) { int q = y + i; if (q >= 0 && q < H) c += b[q * W + x] * k[std::abs(i)]; } a[y * W + x] = c; } });
}
inline V film(V c) { auto f = [](float x) { x = std::max(0.f, x); return clamp((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)); }; return {f(c.x), f(c.y), f(c.z)}; }
// Writes 8-bit RGBA with ordinary (not premultiplied) alpha.
inline std::vector<uint8_t> finish(Image& I, const Look& L, bool opaque = false) {
  int W = I.w, H = I.h; std::vector<V> b1 = I.glow, b2 = I.glow, b3 = I.glow; float u = W / 512.f;
  for (auto* b : {&b1, &b2, &b3}) for (auto& c : *b) { float l = std::max({c.x, c.y, c.z}); if (l > 6) c = c * (6 / l); }
  blur(b1, W, H, 2.2f * u); blur(b2, W, H, 7 * u); blur(b3, W, H, 22 * u);
  std::vector<uint8_t> o(size_t(W) * H * 4);
  for (int i = 0; i < W * H; i++) {
    // Light has to die away before the edge of the picture, or the frame shows.
    float ex = std::fabs((i % W) * 2.f / W - 1), ey = std::fabs((i / W) * 2.f / H - 1), rag = noise({(i % W) * 5.f / W, (i / W) * 5.f / H, 3}) * .22f, a = I.a[i];
    float edge = opaque ? 1 : smooth(1, .42f, std::pow(ex, 4.f) + std::pow(ey, 4.f) + rag * smooth(.5f, .9f, std::max(ex, ey))) * smooth(1, .95f, std::max(ex, ey));
    V g = I.glow[i] * mix(edge, 1, a) + (b1[i] * .55f + b2[i] * .34f + b3[i] * .2f) * (L.bloom * edge), c = (I.col[i] + g) * L.exposure;
    if (L.dim > 0) { float low = smooth(.05f, 1, (i / W) * 2.f / H - 1), high = smooth(-.72f, -1, (i / W) * 2.f / H - 1); c = c * (1 - L.dim * clamp(std::pow(ex, 2.4f) * .55f + low * .82f + high * .5f)); }
    V s = film(c); float al = opaque ? 1 : clamp(a + (1 - a) * std::pow(clamp(std::max({s.x, s.y, s.z}) * 1.05f), .8f));
    auto e = [&](float v) { v = al > 1e-3f ? v / al : 0; return uint8_t(clamp(std::pow(clamp(v), 1 / 2.2f)) * 255 + .5f); };
    o[i * 4] = e(s.x); o[i * 4 + 1] = e(s.y); o[i * 4 + 2] = e(s.z); o[i * 4 + 3] = uint8_t(al * 255 + .5f);
  }
  return o;
}
inline void writeRaw(const std::string& path, const std::vector<uint8_t>& d, int W, int H) { FILE* f = fopen(path.c_str(), "wb"); int32_t h[2] = {W, H}; fwrite(h, 4, 2, f); fwrite(d.data(), 1, d.size(), f); fclose(f); }
