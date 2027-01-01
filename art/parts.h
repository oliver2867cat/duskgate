// What every figure shares: how it is framed and lit, the materials, and the bodies of people.
// Figures face +x, stand on y = 0, and the camera sees their -z side.
#pragma once
#include "core.h"
#include <memory>

// With low and high set, the picture runs from one height to the other (a bust) and `mid` is the depth it turns about.
struct Shot { float yaw = 40, pitch = -3, dist = 6.5f, fill = 1, margin = .07f, foot = .07f, dx = 0, low = 0, high = 0, mid = 0; int ignoreFrom = 1 << 20; bool fell = false; V over{0, 0, -1}, head{1, 0, 0}; float turn = 24, down = 27, thick = .1f; V key{1.5f, 1.45f, 1.5f}, rimA{3, 3, 3}, rimB{.8f, 1.1f, 2}; float smoke = 1, aura = 0, soft = 1; std::string held; std::vector<Lamp> lamps; std::shared_ptr<Sculpt> like; }; // soft: how wide the lights are; lamps: small ones the figure brings along; held: the blade in the hunter's hand, and like: whom to take the distance from

const float PI = 3.14159265f;
const V HOT = rgb(0xffb040), EMBER = rgb(0xff4a10), LEAF = rgb(0x9dff4a), SAP = rgb(0x2fae2a), AMBER = rgb(0xffb45a), EARTH = rgb(0xc8641e), SPARK = rgb(0xfff0a0), VOLT = rgb(0xffc42a), GLIM = rgb(0xa8f4ff), DEEP = rgb(0x1787e0), ICE = rgb(0x9fdcff), VIOLET = rgb(0x6a4bff);
const V RIM_FLAME{4.3f, 1.4f, .36f}, RIM_THORN{1.0f, 2.9f, .6f}, RIM_STONE{3.0f, 1.8f, .85f}, RIM_STORM{3.3f, 2.6f, .75f}, RIM_TIDE{.35f, 1.9f, 3.5f};

// Looks: "wild" is a living thing in the light of its gate, "shadow" one of yours, "pale" one the gates have kept too long.
inline Look lights(const Cam& C, const Shot& sh, const std::string& look = "wild") {
  Look L; L.up = C.up; V o = norm(C.eye - C.at), r = norm(cross(-o, C.up)), u = cross(r, -o);
  auto at = [&](float a, float b, float c) { return norm(r * a + u * b + o * c); };
  if (look == "shadow") {
    L.shadow = true; L.smoke = sh.smoke;
    L.lamps = {{at(-.55f, .9f, .5f), V{.55f, .75f, 1.5f} * 1.7f, .3f}, {at(.95f, .35f, -.6f), V{.18f, .5f, 2.f} * 7.f, .16f}, {at(-.9f, .15f, -.75f), V{.55f, .22f, 1.9f} * 6.f, .16f}};
    L.skyTop = {.02f, .04f, .11f}; L.skyLow = {.004f, .006f, .02f}; L.exposure = 1.1f;
  } else if (look.rfind("pale", 0) == 0) {
    L.lamps = {{at(-.5f, .95f, .6f), V{1.5f, 1.55f, 1.75f} * 1.5f, .26f}, {at(.95f, .3f, -.62f), V{4.2f, .34f, .26f} * 2.1f, .14f}, {at(-.9f, .3f, -.75f), V{1.5f, 1.8f, 2.6f} * 1.9f, .14f}};
    L.skyTop = {.07f, .075f, .09f}; L.skyLow = {.02f, .012f, .013f}; L.exposure = 1.05f; L.smoke = sh.aura;
  } else {
    L.lamps = {{at(-.6f, .85f, .55f), sh.key * 1.7f, .22f}, {at(.95f, .4f, -.62f), sh.rimA * 1.9f, .14f}, {at(-.85f, .35f, -.8f), sh.rimB * 1.9f, .14f}};
    L.skyTop = {.05f, .06f, .08f}; L.skyLow = {.012f, .011f, .012f}; L.exposure = 1.05f; L.smoke = sh.aura;
  }
  for (auto& l : L.lamps) l.soft *= sh.soft; L.lamps.insert(L.lamps.end(), sh.lamps.begin(), sh.lamps.end()); return L;
}

/* ---------- shared parts ---------- */

inline Mat skin(int a, int b, Skin s, float amp, float freq, float rough = .62f, float sheen = 0) { Mat m; m.c1 = rgb(a); m.c2 = rgb(b); m.skin = s; m.amp = amp; m.freq = freq; m.rough = rough; m.sheen = sheen; return m; }
inline Mat lit(Mat m, V glow, float veins, float veinF = 5, float flat = 0, float tip = 0) { m.glow = glow; m.veins = veins; m.veinF = veinF; m.flat = flat; m.tip = tip; return m; }
inline Mat steel(int a, int b, float rough = .34f, float amp = .005f) { Mat m = skin(a, b, METAL, amp, 2.4f, rough); m.metal = .92f; return m; }
inline Mat eyeMat(V c, float p) { Mat m; m.c1 = m.c2 = {.02f, .02f, .02f}; m.eye = true; m.glow = c * p; m.rough = .1f; return m; }
inline V polar(float a, float r, float y) { return {std::cos(a) * r, y, std::sin(a) * r}; }

inline void paw(Sculpt& S, int m, int claw, V at, V fwd, float s, int toes = 4, float spread = .55f, float clawL = .11f) {
  fwd = norm(fwd); V side = norm(cross(fwd, {0, 1, 0}));
  for (int i = 0; i < toes; i++) {
    float t = toes == 1 ? 0 : (i / (toes - 1.f) - .5f) * 2; V d = norm(fwd + side * (t * spread)), a = at + side * (t * .05f * s) + d * (.03f * s), k = a + d * (.07f * s) + V{0, .012f * s, 0}, b = a + d * (.15f * s) + V{0, -.022f * s, 0};
    S.cone(m, a, k, .05f * s, .046f * s); S.cone(m, k, b, .046f * s, .036f * s);
    S.horn(claw, b, d + V{0, .3f, 0}, d + V{0, -1.2f, 0}, clawL * s, .023f * s, 4);
  }
}
// A leg through joints, with muscle on the upper part.
inline void leg(Sculpt& S, int m, std::vector<V> p, std::vector<float> r, float muscle = 1.25f) {
  for (size_t i = 0; i + 1 < p.size(); i++) {
    S.cone(m, p[i], p[i + 1], r[i], r[i + 1]);
    if (i + 2 < p.size()) { V d = p[i + 1] - p[i]; S.ell(m, p[i] + d * .4f - norm(cross(d, {0, 0, 1})) * (r[i] * .12f), {len(d) * .42f, r[i] * muscle, r[i] * muscle * .86f}, d, {0, 0, 1}); }
  }
}
// Loose stones packed round a point.
inline void stones(Sculpt& S, int m, V c, V r, int n, float s0, float s1) {
  for (int i = 0; i < n; i++) { V d = norm(S.rng.ball()), p = c + d * r; float s = S.rng.r(s0, s1); S.box(m, p, {s, s * S.rng.r(.6f, 1.1f), s * S.rng.r(.7f, 1.1f)}, s * .3f, d + S.rng.ball() * .5f, norm(S.rng.ball()) + V{0, 1.2f, 0}); }
}
inline void blade(Sculpt& S, int st, int grip, V at, V dir, V edge, float L, float w, float guard = .1f, float hilt = .13f, float curve = 0) {
  dir = norm(dir); edge = norm(edge - dir * dot(edge, dir)); V n = cross(dir, edge); const int N = 7;
  S.group(.004f);
  for (int i = 0; i < N; i++) { float a = float(i) / N, b = float(i + 1) / N; auto at2 = [&](float t) { return at + dir * (.02f + L * t) + edge * (curve * t * t * L); }; auto wd = [&](float t) { return t > .999f ? .002f : w * (t < .75f ? 1 - .15f * t : (1 - t) * 3.55f); }; S.cone(st, at2(a), at2(b), wd(a), wd(b), a, b, .2f, n); }
  S.group(.01f); S.cone(grip, at, at - dir * hilt, w * .5f + .004f, w * .44f + .004f); S.ell(st, at - dir * (hilt + .012f), {w * .8f, w * .8f, w * .8f});
  if (guard > 0) S.horn(st, at, edge, edge + dir * .5f, guard, w * .55f, 4), S.horn(st, at, -edge, dir * .5f - edge, guard, w * .55f, 4);
}
// A person: joints first, then flesh over them.
struct Fig {
  V hip{0, .97f, 0}, chest{.03f, 1.36f, 0}, neck{.05f, 1.56f, 0}, head{.09f, 1.71f, 0};
  V sh[2]{{.03f, 1.49f, -.2f}, {.03f, 1.49f, .2f}}, el[2]{{0, 1.2f, -.3f}, {0, 1.2f, .3f}}, ha[2]{{.12f, .98f, -.32f}, {.12f, .98f, .32f}};
  V hp[2]{{0, .94f, -.1f}, {0, .94f, .1f}}, kn[2]{{.14f, .52f, -.15f}, {-.04f, .52f, .15f}}, an[2]{{.12f, .08f, -.17f}, {-.16f, .08f, .17f}};
};
inline void flesh(Sculpt& S, int top, int low, int boot, int hand, const Fig& g, float b = 1, float limb = 1) {
  S.group(.055f);
  S.ell(top, g.chest, {.13f * b, .2f * b, .185f * b}, {1, 0, 0}, g.neck - g.hip); S.cone(top, g.hip, mix(g.hip, g.chest, .7f), .115f * b, .12f * b); S.cone(top, g.chest, g.neck, .1f * b, .052f * b);
  S.ell(low, g.hip, {.12f * b, .11f * b, .155f * b});
  for (int s = 0; s < 2; s++) {
    S.group(.04f); S.ell(top, g.sh[s], {.08f * b, .085f * b, .08f * b}); S.cone(top, g.sh[s], g.el[s], .065f * b * limb, .048f * b * limb); S.cone(top, g.el[s], g.ha[s], .052f * b * limb, .034f * b * limb); S.ell(top, mix(g.el[s], g.ha[s], .3f), {.1f * b, .05f * b * limb, .05f * b * limb}, g.ha[s] - g.el[s]);
    S.group(.02f); V f = norm(g.ha[s] - g.el[s]); S.ell(hand, g.ha[s] + f * .035f, {.05f, .038f, .034f}, f);
    S.group(.045f); S.cone(low, g.hp[s], g.kn[s], .092f * b * limb, .06f * b * limb); S.cone(low, g.kn[s], g.an[s], .066f * b * limb, .042f * b * limb); S.ell(low, mix(g.kn[s], g.an[s], .3f) - V{.02f, 0, 0}, {.12f, .062f * b * limb, .06f * b * limb}, g.an[s] - g.kn[s]);
    S.group(.03f); S.cone(boot, mix(g.kn[s], g.an[s], .45f), g.an[s], .066f * b * limb, .052f * b * limb); S.cone(boot, g.an[s] - V{.05f, .035f, 0}, g.an[s] + V{.12f, -.045f, 0}, .046f, .036f); S.box(boot, g.an[s] + V{.03f, -.07f, 0}, {.13f, .014f, .045f}, .012f);
  }
}
// Plates that overlap down a limb.
inline void plates(Sculpt& S, int m, V a, V b, float r0, float r1, int n, V out, float flare = .25f) {
  V d = norm(b - a);
  for (int i = 0; i < n; i++) { float t = (i + .5f) / n, r = mix(r0, r1, t); V c = mix(a, b, t) + out * (r * .22f); S.ell(m, c, {len(b - a) / n * .72f, r, r * .96f}, d - norm(out) * flare, out); }
}

/* ---------- the camera ---------- */

// Points the camera so that the figure fills a picture `wide` times as wide as it is tall.
inline Cam frame(const Sculpt& own, const Shot& sh, float wide = 1) {
  const Sculpt& S = sh.like ? *sh.like : own;
  const float D = 3.14159f / 180; Cam C;
  const bool bust = sh.high > sh.low; C.at = bust ? V{sh.mid, (sh.low + sh.high) * .5f, 0} : V{(S.lo.x + S.hi.x) * .5f, (S.lo.y + S.hi.y) * .5f, 0};
  V out{std::cos(sh.pitch * D) * std::sin(sh.yaw * D), std::sin(sh.pitch * D), -std::cos(sh.pitch * D) * std::cos(sh.yaw * D)};
  // Fallen: `over` is the side of it that is on top now, `head` the way its head lies, and you look down at it.
  if (sh.fell) { V front = norm(cross(sh.over, sh.head)); C.up = sh.over; out = (front * std::cos(sh.turn * D) + sh.head * std::sin(sh.turn * D)) * std::cos(sh.down * D) + sh.over * std::sin(sh.down * D); }
  C.eye = C.at + out * sh.dist;
  if (bust) { C.fov = 2 * std::atan((sh.high - sh.low) * .5f / sh.dist) / D; C.cx = sh.dx; return C; }
  V f = norm(C.at - C.eye), r = norm(cross(f, C.up)), u = cross(r, f);
  float x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  auto see = [&](V p, float rad) { V d = p - C.eye; float w = dot(d, f), X = dot(d, r) / w, Y = dot(d, u) / w, q = rad / w; x0 = std::min(x0, X - q); x1 = std::max(x1, X + q); y0 = std::min(y0, Y - q); y1 = std::max(y1, Y + q); };
  if (sh.fell) { // it rests on whatever is thick; what is thinner and sticks out lower has gone into the ground
    C.floor = 9; for (auto& q : S.prims) if (!q.cut) { if (q.k == CONE && std::max(q.r1, q.r2) > sh.thick) C.floor = std::min({C.floor, dot(q.a, C.up) - q.r1 * .9f, dot(q.b, C.up) - q.r2 * .9f}); if (q.k == ELL || q.k == BOX) if (float most = std::max({q.b.x, q.b.y, q.b.z}); most > sh.thick * 1.5f) C.floor = std::min(C.floor, dot(q.a, C.up) - .9f * std::sqrt(dot2({q.b.x * dot(norm(q.X), C.up), q.b.y * dot(norm(q.Y), C.up), q.b.z * dot(norm(q.Z), C.up)}))); }
  }
  for (auto& q : S.prims) {
    if (q.cut || q.group >= sh.ignoreFrom) continue;
    if (q.k == CONE) { see(q.a, q.r1); see(q.b, q.r2); } else if (q.k == ELL) see(q.a, std::min({len(q.X * q.b.x), len(q.Y * q.b.y), len(q.Z * q.b.z)}));
    else if (q.k == TRI) { see(q.a, 0); see(q.b, 0); see(q.c, 0); } else if (q.k == ROBE) { see(q.a, q.r1); see(q.a - V{0, q.p1, 0}, q.r2 * (sh.fell ? 1.12f : .8f)); } else if (q.k == RING) see(q.a, q.p1); else see(q.a, len(q.b) * .8f);
  }
  float half = std::max((x1 - x0) * .5f / wide, (y1 - y0) * .5f) / sh.fill, z = (1 - sh.margin) / half;
  C.fov = 2 * std::atan(1 / z) / D; C.cx = (x0 + x1) * .5f * z + sh.dx; C.cy = y0 * z + (1 - sh.foot);
  return C;
}
