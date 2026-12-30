#pragma once
#include "../pieces.h"

// The city registry. It runs away along x (x is depth, y is up, z is across) and is the same on both sides, to the inch.
// The polished floor is a real mirror image: what stands on it is built again below y = 0, each row fainter than the last (stone reflects less the
// steeper you look at it), and everything down there gives off the dull grey of the stone itself, so that the image sinks into the floor.
static void registry(Sculpt& S, Look& L, Cam& C) {
  C.eye = {-7.4f, 1.9f, 0}; C.at = {0, 1.9f, 0};
  const float W = 1.95f, far = 15.6f, H = 11.4f, row = .62f, book = .2f, x0 = -1.4f, mx = (x0 + far) * .5f, hx = (far - x0) * .5f; const int up = 18, down = 7, books = 85; const V cold{.88f, 1.f, .95f}, slab = V{.013f, .0155f, .0145f};
  auto stuff = [&](int a, int b, float rough, int fade) { Mat m = skin(a, b, SMOOTH, 0, 1, rough); if (fade) { float k = .46f * std::pow(.55f, float(fade - 1)); m.c1 = m.c1 * k; m.c2 = m.c2 * k; m.glow = slab; m.flat = 1; m.rough = .95f; } return S.mat(m); };
  int spine[9], label[9], wood[9], dark[9]; for (int i = 0; i < 9; i++) { spine[i] = stuff(0x5f6d67, 0x55625c, .56f, i); label[i] = stuff(0xf4f7f2, 0xe9eee8, .7f, i); wood[i] = stuff(0xc4ccc5, 0xb4bdb6, .55f, i); dark[i] = stuff(0x2a302d, 0x1c211f, .4f, i); }
  const int foot = S.mat(skin(0x39423d, 0x2e3632, SMOOTH, 0, 1, .8f));
  for (int m = 0; m < 2; m++) { // the room, and the room in the floor
    const float s = m ? -1 : 1; const int n = m ? down : up; auto M = [&](const int* p, int i) { return m ? p[std::min(8, i + 1)] : p[0]; };
    const float yc = s * (.16f + n * row * .5f), hy = n * row * .5f; S.mirrorOn = true;
    auto gaps = [&](float w, int upTo) { for (int k = 0; k < upTo; k++) { float g = w * mix(1.f, .45f, k / 60.f); S.box(0, {x0 + k * book, yc, W + .02f}, {g, hy, g}, .001f, {1, 0, 1}, {0, 1, 0}, true); } };
    auto lost = [&](float d) { if (m) return; S.mirrorOn = false; S.box(0, {x0 + 18.5f * book, .462f + 3 * row, -W - .1f}, {book * .5f - d, .28f, .4f}, .001f, {1, 0, 0}, {0, 1, 0}, true); S.mirrorOn = true; }; // one ledger is not where it should be
    S.group(0, .003f); for (int i = 0; i < n; i++) S.box(M(spine, i), {mx, s * (.462f + i * row), W + .17f}, {hx, .272f, .15f}, .006f); gaps(.02f, 56); lost(.006f);
    S.group(0, .003f); for (int i = 0; i < n; i++) S.box(M(label, i), {mx, s * (.55f + i * row), W + .163f}, {hx, .062f, .15f}, .002f); gaps(.05f, m ? 0 : 70); lost(-.03f);
    S.group(); for (int i = 0; i <= n; i++) S.box(M(wood, i), {mx, s * (.165f + i * row), W + .14f}, {hx, .016f, .15f}, .003f);
    for (int k = 0; k < 9; k++) for (int i = 0; i < (m ? n : 1); i++) S.box(M(wood, i), {x0 + (k * 10 + 5) * book, m ? s * (.16f + (i + .5f) * row) : yc, W + .15f}, {.014f, m ? row * .5f : hy + .1f, .15f}, .002f);
    S.box(m ? dark[1] : foot, {mx, s * .075f, W + .16f}, {hx, .075f, .15f}, .003f); S.box(M(dark, 5), {mx, yc, W + .42f}, {hx, hy + .2f, .1f}, .01f);
    // the end wall, shelved on either side of the window
    S.group(0, .003f); for (int i = 0; i < n; i++) S.box(M(spine, i), {far + .17f, s * (.462f + i * row), 1.38f}, {.15f, .272f, .6f}, .006f); for (int k = 0; k < 7; k++) S.box(0, {far + .02f, yc, .78f + k * book}, {.018f, hy, .018f}, .001f, {1, 0, 1}, {0, 1, 0}, true);
    S.group(0, .003f); for (int i = 0; i < n; i++) S.box(M(label, i), {far + .163f, s * (.55f + i * row), 1.38f}, {.15f, .062f, .6f}, .002f); for (int k = 0; k < 7; k++) S.box(0, {far + .02f, yc, .78f + k * book}, {.05f, hy, .05f}, .001f, {1, 0, 1}, {0, 1, 0}, true);
    S.group(); for (int i = 0; i <= n; i++) S.box(M(wood, i), {far + .14f, s * (.165f + i * row), 1.38f}, {.15f, .016f, .62f}, .003f); for (int i = 0; i < (m ? n : 1); i++) S.box(M(wood, i), {far + .1f, m ? s * (.16f + (i + .5f) * row) : yc, .72f}, {.24f, m ? row * .5f : hy + .1f, .05f}, .002f);
    S.mirrorOn = false;
  }
  S.group(); S.box(wood[0], {mx, H + .1f, 0}, {hx + .4f, .1f, W + .5f}, .01f); for (int k = 0; k < 9; k++) S.box(wood[0], {x0 + (k * 10 + 5) * book, H - .06f, 0}, {.05f, .08f, W + .3f}, .01f);
  { Mat q; q.c1 = q.c2 = {}; q.glow = slab; q.flat = 1; q.rough = 1.2f; int stone = S.mat(q); S.box(stone, {mx - 3, -4.8f, 0}, {hx + 3.4f, .1f, 7}, .01f); } // nothing but stone, as deep as the last reflection
  // fine joints in the floor
  int joint = S.mat(skin(0x222825, 0x1a1f1d, SMOOTH, 0, 1, .5f)); S.group(); for (int k = 0; k < 14; k++) S.box(joint, {x0 - 3 + k * 10 * book * .625f, 0, 0}, {.012f, .002f, W}, .001f); for (float z : {-1.17f, -.39f, .39f, 1.17f}) S.box(joint, {mx - 2, 0, z}, {hx + 2, .002f, .005f}, .001f);
  // the window
  const float y0 = 2.35f, y1 = 10.6f, ww = .66f; S.group(); S.box(wood[0], {far + .3f, y0 * .5f, 0}, {.2f, y0 * .5f, .7f}, .01f); S.box(wood[0], {far + .3f, y1 + .7f, 0}, {.2f, .7f, .7f}, .01f); S.box(wood[0], {far + .06f, y0, 0}, {.12f, .03f, .7f}, .006f);
  int glass = S.mat(eyeMat(cold, 2)); S.box(glass, {far + .42f, (y0 + y1) * .5f, 0}, {.02f, (y1 - y0) * .5f, ww}, .004f);
  for (float z : {-ww / 3, ww / 3}) S.box(wood[0], {far + .34f, (y0 + y1) * .5f, z}, {.02f, (y1 - y0) * .5f, .014f}, .004f); for (int i = 0; i <= 14; i++) S.box(wood[0], {far + .34f, mix(y0, y1, i / 14.f), 0}, {.02f, .014f, ww}, .004f);
  // the window again in the floor: as a mirror image as far down as that goes, and from there on drawn on the stone, along the same lines of sight
  auto shine = [&](float slope) { Mat q; q.c1 = q.c2 = {}; q.rough = 1.2f; q.flat = 1; q.glow = slab + cold * (.55f * std::exp(-7.f * (slope - .19f)) * smooth(.62f, .36f, slope)); return S.mat(q); };
  for (int i = 0; i < 8; i++) { float a = -y0 - .15f - i * .3f; S.box(shine((1.9f - a) / 23.4f), {far + .42f, a, 0}, {.02f, .15f, ww}, .001f); }
  for (int i = 0; i < 18; i++) { float D0 = 23.2f * std::pow(.955f, float(i)), D1 = D0 * .955f, D = (D0 + D1) * .5f; S.box(shine(6.6f / D), {D - 7.4f, -4.7f, 0}, {(D0 - D1) * .5f + .01f, .004f, ww * D / 23.4f}, .001f); } S.box(wood[1], {far + .3f, -y0 * .5f, 0}, {.2f, y0 * .5f, .7f}, .01f);
  S.shaft({far - .3f, -1.2f, 0}, {3.5f, -4.6f, 0}, .85f, .8f, cold, .035f); // and a soft light around it
  // one desk, one chair, one lamp
  int green = S.mat(lit(skin(0x2f8f5c, 0x1f6a42, SMOOTH, 0, 1, .15f), V{.12f, .8f, .36f}, 0, 5, .5f)), bulb = S.mat(eyeMat(cold, 3));
  for (int m = 0; m < 2; m++) {
    const float s = m ? -1 : 1, dx = 5.6f; int d = dark[m], p = wood[m]; auto P = [&](float x, float y, float z) { return V{dx + x, s * y, z}; };
    S.group(.003f); S.box(p, P(0, .8f, 0), {.44f, .024f, .8f}, .005f); S.box(p, P(-.04f, .39f, 0), {.36f, .37f, .74f}, .004f); S.box(d, P(-.03f, .03f, 0), {.34f, .03f, .71f}, .002f); // a block of a desk
    S.group(.003f); for (int k : {-1, 1}) { S.box(d, P(-1.12f, .55f, k * .22f), {.02f, .55f, .02f}, .003f); S.box(d, P(-.7f, .23f, k * .24f), {.02f, .23f, .02f}, .003f); } S.box(d, P(-.9f, .47f, 0), {.24f, .026f, .27f}, .006f); S.box(d, P(-1.12f, .9f, 0), {.014f, .19f, .22f}, .004f);
    if (!m) { S.group(.001f); S.box(spine[0], P(-.1f, .852f, -.52f), {.15f, .026f, .2f}, .004f); S.box(label[0], P(-.246f, .852f, -.52f), {.006f, .014f, .06f}, .002f); } // the ledger that is missing on the left
    S.group(.003f, .003f); S.cone(d, P(0, .83f, 0), P(0, .85f, 0), .11f, .1f); S.cone(d, P(0, .83f, 0), P(0, 1.42f, 0), .016f, .014f); if (!m) { S.group(0, .004f); S.ell(green, P(0, 1.36f, 0), {.12f, .13f, .25f}); S.box(0, P(0, 1.26f, 0), {.3f, .1f, .4f}, .002f, {1, 0, 0}, {0, 1, 0}, true); S.group(); S.ell(bulb, P(0, 1.35f, 0), {.07f, .022f, .19f}); }
  }
  L.skyTop = L.skyLow = cold * .13f; L.haze = cold * .11f; L.hazeFrom = 10; L.hazeDeep = 16; L.hazeFall = 1.2f; L.exposure = 1.2f;
  for (int s : {-1, 1}) { float k = s > 0 ? 1.f : .4f; lampAt(L, {far - .8f, s * 3.4f, 0}, cold * 11 * k, 5.5f, .5f); lampAt(L, {far - .8f, s * 8.f, 0}, cold * 13 * k, 6, .7f); }
  lampAt(L, {5.6f, 1.3f, 0}, V{.6f, 1, .75f} * 1.2f, .8f, .1f);
  if (getenv("ZX")) { float k = atof(getenv("ZK")); C.fov = 2 * std::atan(std::tan(C.fov * .5f * PI / 180) / k) * 180 / PI; C.cx = (C.cx + atof(getenv("ZX"))) * k; C.cy = (C.cy + atof(getenv("ZY"))) * k; L.dim = 0; }
}
