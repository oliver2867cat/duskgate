// What the backdrops are built from. The camera stands at z = -7.4 looking towards +z, so x is across, y is up, z is away.
#pragma once
#include "creatures.h"

struct Place { Sculpt S; Look L; Cam C; };
// Where every backdrop starts from: the camera, the dark, and a seed of its own.
static void ready(Place& P, const std::string& k) {
  P.S.rng = Rng(k.size() * 7 + k[0]); P.C.eye = {0, 1.9f, -7.4f}; P.C.at = {0, 1.9f, 0}; P.C.fov = 62; P.C.cy = -.26f; P.C.far = 26;
  P.L.exposure = 1.3f; P.L.bloom = .8f; P.L.hazeFrom = 7; P.L.hazeDeep = 12; P.L.steps = 110; P.L.dim = .9f; P.L.skyTop = {.010f, .012f, .02f}; P.L.skyLow = {.003f, .003f, .006f};
}

static int mats(Sculpt& S, int a, int b, Skin s, float amp, float freq, float rough) { return S.mat(skin(a, b, s, amp, freq, rough)); }
// How far to the side the frame's edge is at depth z (k = 1), for a picture half as wide as it is tall.
static float edge(float z, float k) { return k * .3f * (z + 7.4f); }

static void lampAt(Look& L, V at, V col, float reach, float size = .6f) { L.lamps.push_back({{0, 1, 0}, col, size, at, reach}); }
static void moon(Look& L, V dir, V col, float soft = .25f) { L.lamps.push_back({norm(dir), col, soft}); }

/* ---------- pieces ---------- */

static void ground(Sculpt& S, int m, float y = 0) { S.group(); S.box(m, {0, y - .3f, 6}, {13, .3f, 14}, .01f); }
static void boulder(Sculpt& S, int m, V p, float s) { S.box(m, p, {s * S.rng.r(.8f, 1.2f), s * .7f, s}, s * .25f, V{1, 0, 0} + S.rng.ball() * .5f, V{0, 1, 0} + S.rng.ball() * .5f); }
static void rubble(Sculpt& S, int m, int n, float k0, float k1, float z0, float z1, float s0, float s1) {
  S.group(.01f);
  for (int i = 0; i < n; i++) { float z = S.rng.r(z0, z1), x = edge(z, S.rng.r(k0, k1)) * (i % 2 ? 1 : -1), s = S.rng.r(s0, s1); boulder(S, m, {x, s * .3f, z}, s); }
}
// Six-sided stone columns packed in a clump, tallest in the middle.
static void basalt(Sculpt& S, int m, V c, float spread, int n, float h0, float h1, float r) {
  S.group(.01f); const float w = r * 2.04f;
  for (int i = 0; i < n; i++) {
    int a = int(S.rng.r(-spread, spread) / w), b = int(S.rng.r(-spread, spread) / (w * .87f)); V p = c + V{(a + (b & 1) * .5f) * w, 0, b * w * .87f};
    float k = 1 - len(V{p.x - c.x, 0, p.z - c.z}) / (spread * 1.5f); p.y = mix(h0, h1, clamp(k + S.rng.r(-.18f, .18f))); S.hexagon(m, p, r, p.y + .6f);
  }
}
static void fang(Sculpt& S, int m, V top, float L, float r) {
  S.group(.05f); S.horn(m, top, {S.rng.r(-.08f, .08f), -1, S.rng.r(-.08f, .08f)}, {S.rng.r(-.1f, .1f), -1, 0}, L, r, 6); S.horn(m, top + V{r * .9f, 0, .1f}, {0, -1, 0}, {.05f, -1, 0}, L * .55f, r * .6f, 5);
}
static void pillar(Sculpt& S, int m, V p, float h, float r, bool broken = false) {
  S.group(.02f); S.box(m, p + V{0, .14f, 0}, {r * 1.55f, .16f, r * 1.55f}, .03f); S.cone(m, p + V{0, .3f, 0}, p + V{0, h, 0}, r, r * .9f);
  for (int i = 0; i < 12; i++) { float a = i * PI / 6; S.cone(m, p + polar(a, r * .97f, .32f), p + polar(a, r * .88f, h), r * .16f, r * .14f); }
  if (broken) { for (int i = 0; i < 5; i++) S.box(m, p + V{S.rng.r(-.5f, .5f) * r, h + S.rng.r(-.1f, .15f), S.rng.r(-.5f, .5f) * r}, {r * .5f, .16f, r * .4f}, .03f, S.rng.ball(), {0, 1, .4f}); }
  else { S.ring(m, p + V{0, h - .06f, 0}, {0, 1, 0}, r * 1.02f, .06f); S.box(m, p + V{0, h + .12f, 0}, {r * 1.6f, .14f, r * 1.6f}, .03f); }
}
static void arch(Sculpt& S, int m, V a, V b, float y, float r) {
  V c = (a + b) * .5f + V{0, y, 0}, s = (b - a) * .5f; S.group(.02f);
  for (int i = 0; i <= 14; i++) { float t = i * PI / 14; V p = c - s * std::cos(t) + V{0, std::sin(t) * len(s) * 1.05f, 0}; S.box(m, p, {r * 1.3f, r * .8f, r}, .03f, norm(s) * std::sin(t) + V{0, std::cos(t), 0}, norm(s) * -std::cos(t) + V{0, std::sin(t), 0}); }
}
static void chain(Sculpt& S, int m, V a, V b, float sag, float r) {
  S.group(); int n = int(len(b - a) / (r * 2.6f));
  for (int i = 0; i < n; i++) { float t = (i + .5f) / n; V p = mix(a, b, t) - V{0, sag * 4 * t * (1 - t), 0}, d = norm(b - a - V{0, sag * 4 * (1 - 2 * t), 0}), side = norm(cross(d, {0, 1, .1f})); S.cone(m, p - d * r, p + d * r, r * .42f, r * .42f, 0, 1, .5f, i % 2 ? side : cross(d, side)); }
}
static void steps(Sculpt& S, int m, int n, float w, float z, float rise, float run) { S.group(.02f); for (int i = 0; i < n; i++) S.box(m, {0, .1f + i * rise, z + i * run}, {w - i * .16f, .1f, run * 1.2f}, .025f); }
static void paving(Sculpt& S, int m, int n, float w, float z0, float z1) { S.group(); for (int i = 0; i < n; i++) S.box(m, {S.rng.r(-w, w), 0, S.rng.r(z0, z1)}, {S.rng.r(.4f, .9f), .045f, S.rng.r(.35f, .8f)}, .02f, {1, S.rng.r(-.012f, .012f), S.rng.r(-.05f, .05f)}); }
static void ringGate(Sculpt& S, V c, float R, V hot, V cool, float power) {
  int m = S.mat(lit(skin(0x2b2932, 0x0c0b11, ROCK, .09f, .8f, .5f), cool * 5, .4f, .9f)); S.group(.06f);
  for (int i = 0; i < 44; i++) {
    float a = i * 2 * PI / 44; V d{std::cos(a), std::sin(a), 0}, p = c + d * (R * 1.09f); if (p.y < -.4f) continue; float s = S.rng.r(.1f, .17f) * R;
    S.box(m, p, {s * 1.1f, s * .8f, s}, s * .15f, d + S.rng.ball() * .5f, S.rng.ball()); if (i % 2) S.horn(m, p + d * (s * .4f), d + S.rng.ball() * .3f, d + V{0, .35f, 0}, S.rng.r(.22f, .55f) * R, s * .62f, 6);
  }
  S.portals.push_back({c, {0, 0, -1}, R * 1.03f, 1, hot, cool, 6.5f, power, 3, 1}); S.halo(c + V{0, 0, -.5f}, R * .55f, cool, .07f);
}
