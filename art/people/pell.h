#pragma once
#include "../parts.h"

// Pell, the clerk from the city registry. One straight line runs down the middle of him: hat, bridge of the glasses, buttons, ribbon, pen.
inline void pell(Sculpt& S, Shot& sh, int) {
  sh.low = .96f; sh.high = 1.90f; sh.mid = .05f; sh.yaw = 66; sh.pitch = -5; sh.dist = 5;
  sh.key = {.93f, 1.0f, .97f}; sh.rimA = {2.2f, 2.65f, 2.5f}; sh.rimB = {1.9f, 2.4f, 2.25f};
  if (const char* z = getenv("PELL_Z")) sscanf(z, "%f,%f,%f", &sh.low, &sh.high, &sh.dx);
  if (const char* z = getenv("PELL_L")) { float a = 1, b = 1, c = 1; sscanf(z, "%f,%f,%f", &a, &b, &c); sh.key = sh.key * a; sh.rimA = sh.rimA * b; sh.rimB = sh.rimB * c; }

  const V pale{.9f, 1, .95f};
  auto ink = [&](Mat m, float k) { m.metal = k; m.sheen /= 1 - k; return S.mat(m); }; // black that swallows light and only shines along its edges
  const int wool = ink(skin(0x1c2121, 0x101415, CLOTH, .0006f, 8, 1, 4.5f), .75f), silk = S.mat(skin(0x141818, 0x090b0c, SMOOTH, .0002f, 3, .3f, .3f)), satin = S.mat(skin(0x141818, 0x0a0c0d, SMOOTH, .0002f, 3, .33f, .6f)), felt = ink(skin(0x1d2222, 0x111515, CLOTH, .0006f, 9, .95f, 4), .7f), under = S.mat(skin(0x080a0a, 0x050606, SMOOTH, 0, 1, .3f));
  const int dark = ink(skin(0x0d1010, 0x0a0c0c, SMOOTH, 0, 1, 1, 4), .8f), pearl = S.mat(skin(0xd5ddd8, 0xaab4ae, SMOOTH, .0002f, 9, .22f)), leaf = S.mat(skin(0x8a8f84, 0x757a70, SMOOTH, 0, 1, .9f)), thread = S.mat(skin(0x59625e, 0x454d4a, SMOOTH, 0, 1, .7f));
  const int cuff = S.mat(skin(0xe6ece6, 0xccd6d0, CLOTH, .0003f, 12, .75f, .2f)), linen = S.mat(lit(skin(0xe6ece6, 0xccd6d0, CLOTH, .0003f, 12, .75f, .2f), pale * .09f, 0, 1, 1)), glove = S.mat(skin(0xccd4cf, 0xabb5af, CLOTH, .0004f, 14, .72f, .5f)), dart = S.mat(skin(0x98a29d, 0x7c8681, SMOOTH, 0, 1, .8f));
  const int hide = S.mat(skin(0x10311c, 0x081c10, SCALE, .0002f, 48, .36f)), page = S.mat(lit(skin(0xe4e8dc, 0xc4c9bc, SMOOTH, .0002f, 9, .85f), pale * .10f, 0, 1, 1)), gap = S.mat(skin(0x23272a, 0x15181a, SMOOTH, 0, 1, .9f));
  const int st = S.mat(steel(0xc4ccc8, 0x7d8784, .2f, .0003f)), lens = S.mat(eyeMat(pale, .7f)), red = S.mat(skin(0xa01322, 0x6a0a15, SMOOTH, .0003f, 3, .45f, .4f));

  // How far a point is from one group of shapes, and where a line meets it, so that seams and buttons lie on the cloth and not near it.
  auto now = [&] { return int(S.blend.size()) - 1; };
  auto away = [&](int g, V p) { float K = S.blend[g], d = 9; for (auto& q : S.prims) if (q.group == g && !q.cut) { float e = dist(q, p); if (K > 0) { float h = std::max(K - std::fabs(d - e), 0.f) / K; d = std::min(d, e) - h * h * K * .25f; } else d = std::min(d, e); } return d; };
  auto onto = [&](int g, V p, V d) { d = norm(d); for (int i = 0; i < 160; i++) { float e = away(g, p); if (e < .0003f) break; p += d * (e * .7f); } return p; };
  auto on2 = [&](int g, int h, V p, V d) { d = norm(d); for (int i = 0; i < 160; i++) { float e = std::min(away(g, p), away(h, p)); if (e < .0003f) break; p += d * (e * .7f); } return p; };
  auto seam = [&](int m, int g, const std::vector<V>& path, V d, float r, int n) { V last{}; for (int i = 0; i <= n; i++) { V p = onto(g, S.curve(path, float(i) / n), d); if (i) S.cone(m, last, p, r, r); last = p; } };
  // A round block with sharp edges; a button; everything past a plane taken off the group.
  auto drum = [&](int m, V top, float h, float r0, float r1, float squash) { float T = std::max(r0, r1) * .51f; S.robe(m, top, h, r0 - T, r1 - T, 0, 1, squash, 0, 1, 0, T / .02f); };
  auto button = [&](V p, V n, float r) { S.group(.0015f); S.ell(pearl, p, {r * .5f, r, r}, n, {0, 1, .01f}); S.ring(st, p + n * (r * .12f), n, r * .98f, r * .16f); };
  auto trim = [&](V p, V n) { n = norm(n); S.box(0, p + n * .1f, {.1f, .1f, .1f}, .0005f, n, std::fabs(n.y) < .8f ? V{0, 1, 0} : V{1, 0, 0}, true); };

  /* ---------- the coat ---------- */
  S.group(.024f); const int body = now();
  S.box(wool, {0, 1.33f, 0}, {.084f, .19f, .122f}, .05f, {1, .05f, 0}); S.robe(wool, {-.006f, 1.34f, 0}, .56f, .072f, .098f, 0, 1, 1.42f, .012f, 1, 0, .4f);
  S.cone(wool, {-.002f, 1.49f, 0}, {.005f, 1.57f, 0}, .078f, .056f);
  V el[2], wr[2], sd[2]; int sleeve[2]; for (int s : {0, 1}) { float z = s ? 1.f : -1.f; sd[s] = {-.008f, 1.448f, z * .1635f}; el[s] = {-.095f, s ? 1.203f : 1.185f, z * .206f}; S.box(wool, {-.006f, 1.500f, z * .094f}, {.056f, .031f, .0985f}, .028f, {1, 0, 0}, {0, 1, .21f * z}); S.cone(wool, sd[s], mix(sd[s], el[s], .3f), .0425f, .0415f); }
  const V Bc{.158f, 1.3f, 0}; const float tl = 7 * PI / 180; const V N{std::cos(tl), std::sin(tl), 0}, U{-std::sin(tl), std::cos(tl), 0}; auto P = [&](float u, float w, float n) { return Bc + U * u + V{0, 0, w} + N * n; };
  for (int s : {0, 1}) {
    float z = s ? 1.f : -1.f; wr[s] = P(-.042f, z * .148f, -.075f);
    V a = norm(el[s] - sd[s]), f = norm(wr[s] - el[s]), n = norm(cross(a, f)), e1 = mix(el[s], wr[s], .86f), e0 = mix(el[s], wr[s], .62f);
    S.group(.012f, .002f); const int sl = sleeve[s] = now(); S.cone(wool, sd[s], el[s], .0425f, .0380f); S.cone(wool, mix(sd[s], el[s], .1f), el[s], .049f, s ? .037f : .0455f, 0, 1, .25f, n); S.cone(wool, el[s], wr[s], .0385f, .0325f); S.cone(wool, el[s], wr[s], s ? .037f : .045f, .037f, 0, 1, .28f, n); trim(e1 - f * .004f, f); // pressed to an edge front and back
    S.group(); { V b1, b2; basis(a, b1, b2); for (int k : {0, 1}) { V c = mix(sd[s], el[s], .56f) + a * (.0095f * k), last{}; for (int i = 0; i <= 22; i++) { float t = i * 2 * PI / 22; V d = b1 * std::cos(t) + b2 * std::sin(t), p = onto(sl, c + d * .09f, -d) + d * .0012f; if (i) S.cone(st, last, p, k ? .0021f : .0029f, k ? .0021f : .0029f); last = p; } } } // sleeve garter
    S.group(.002f, .001f); S.cone(satin, e0, wr[s], .0395f, .0375f); trim(e1, f); trim(e0, -f); S.group(); S.ring(silk, e1, f, .037f, .0014f); S.ring(silk, e0, f, .039f, .0014f); // the cuff
    S.group(.002f, .001f); S.cone(cuff, e0, wr[s] + f * .02f, .0325f, .0315f); trim(e1 + f * .007f, f);
    for (int i = 0; i < 3; i++) { V c = mix(e0, e1, .22f + i * .28f), o = norm(V{0, .25f, z} - f * dot(V{0, .25f, z}, f)); button(c + o * .0392f, o, .0042f); }
  }

  for (int s : {0, 1}) { // piping: round the armholes, along the shoulders and down the back of the sleeves
    float z = s ? 1.f : -1.f; const int sl = sleeve[s]; V last{}, o = norm(V{-.22f, 0, z}); S.group();
    for (int i = 0; i <= 16; i++) { float a = -.7f + i * .19f; V c{-.006f, 1.468f, z * (.142f - .012f * (1 - std::cos(a)))}, d{std::sin(a), std::cos(a), 0}, p = on2(body, sl, c + d * .2f, -d); if (i) S.cone(wool, last, p, .0018f, .0018f); last = p; }
    for (int i = 0; i <= 8; i++) { V p = onto(body, {-.012f, 1.7f, z * mix(.07f, .1425f, i / 8.f)}, {0, -1, 0}); if (i) S.cone(silk, last, p, .0016f, .0016f); last = p; }
    for (int i = 0; i <= 14; i++) { float t = i / 14.f; V c = mix(sd[s] + V{0, .03f, 0}, el[s], t), p = on2(body, sl, c + o * .12f, -o); if (i) S.cone(silk, last, p, .0016f, .0016f); last = p; }
  }

  /* ---------- the ledger ---------- */
  const float H = .158f, W = .096f, D = .06f;
  S.group(); S.box(hide, P(0, 0, -.0025f), {.0028f, H, W}, .002f, N, U); S.box(hide, P(0, 0, -D), {.0028f, H, W}, .002f, N, U); S.box(hide, P(0, W - .003f, -D * .5f), {D * .5f, H, .004f}, .003f, N, U);
  S.box(gap, P(0, .004f, -D * .5f), {D * .5f - .004f, H - .006f, W - .0095f}, .001f, N, U);
  for (int i = 0; i < 17; i++) S.box(i % 2 ? leaf : page, P(0, .003f + S.rng.r(-.0005f, .0005f), -.0058f - i * .0031f), {.0017f, H - .0045f, W - .0065f}, .0006f, N, U);
  S.group(.001f); for (int a : {-1, 1}) for (int b : {-1, 1}) { S.tri(st, P(a * (H + .001f), b * (W + .001f), .0008f), P(a * (H - .034f), b * (W + .001f), .0008f), P(a * (H + .001f), b * (W - .034f), .0008f), .0016f); S.tri(st, P(a * (H - .0035f), b * (W - .0035f), .0024f), P(a * (H - .0225f), b * (W - .0035f), .0024f), P(a * (H - .0035f), b * (W - .0225f), .0024f), .0008f); S.ell(st, P(a * (H - .009f), b * (W - .009f), .003f), {.0028f, .003f, .003f}, N, U); }
  S.group(); for (float k : {.013f, .0165f}) { V c[4] = {P(H - k, W - k, .0004f), P(H - k, k - W, .0004f), P(k - H, k - W, .0004f), P(k - H, W - k, .0004f)}; for (int i = 0; i < 4; i++) S.cone(st, c[i], c[(i + 1) % 4], .0008f, .0008f); }
  for (float u : {.088f, -.1f}) { S.group(.001f); S.box(hide, P(u, -W - .0005f, -D * .5f), {D * .5f + .002f, .0085f, .0016f}, .001f, N, U); S.box(st, P(u, -W + .0085f, .0014f), {.0014f, .0085f, .011f}, .001f, N, U); S.box(st, P(u, -W - .0024f, -.012f), {.009f, .0062f, .001f}, .0008f, N, U); S.ell(st, P(u, -W + .012f, .0032f), {.0026f, .0034f, .0034f}, N, U); } // two clasps, both shut
  // ribbon and pen
  S.group(.001f); S.cone(red, P(H - .004f, 0, -.024f), P(H + .004f, 0, -.02f), .007f, .007f, 0, 1, .12f, U); S.cone(red, P(H + .004f, 0, -.02f), P(H + .004f, 0, 0), .007f, .007f, 0, 1, .12f, U); S.cone(red, P(H + .002f, 0, .002f), P(H - .04f, 0, .0015f), .007f, .007f, 0, 1, .12f, N);
  for (int b : {-1, 1}) S.tri(red, P(H - .04f, 0, .0015f), P(H - .04f, b * .0065f, .0015f), P(H - .056f, b * .0065f, .0015f), .0006f);
  const float pn = .0052f; S.group(.001f); S.cone(st, P(-.108f, 0, pn), P(.037f, 0, pn), .0042f, .0052f); S.ring(st, P(.037f, 0, pn), U, .005f, .0013f); S.cone(st, P(.037f, 0, pn), P(.05f, 0, pn), .005f, .0042f); S.cone(st, P(.048f, 0, pn), P(.06f, 0, pn), .0044f, .0062f, 0, 1, .45f, N); S.cone(st, P(.06f, 0, pn), P(.09f, 0, pn), .0062f, .0006f, 0, 1, .45f, N); S.group(); S.cone(under, P(.066f, 0, pn + .0024f), P(.088f, 0, pn + .0004f), .0007f, .0005f); S.ell(under, P(.065f, 0, pn + .0024f), {.0008f, .0013f, .0013f}, N, U);

  /* ---------- white gloves ---------- */
  for (int s : {0, 1}) {
    float z = s ? 1.f : -1.f; const float fi = 6 * PI / 180, uk = -.012f; V F = V{0, 0, -z} * std::cos(fi) + U * std::sin(fi), T = U * std::cos(fi) + V{0, 0, z} * std::sin(fi), K = P(uk, z * .108f, .017f), M = norm(K - wr[s]), O = norm(cross(M, T)) * -z;
    if (O.z * z < 0) O = -O;
    const float t[4] = {.0300f, .0101f, -.0101f, -.0292f}, L[4] = {.0915f, .0995f, .0935f, .074f}, r[4] = {.0093f, .0096f, .0093f, .0084f}, in[4] = {.001f, 0, .001f, .004f}, drop[4] = {.2f, 0, .9f, 2.2f};
    S.group(.012f); const int palm = now(); for (int i = 0; i < 4; i++) S.cone(glove, wr[s] + T * (t[i] * .42f), K + T * t[i] - F * in[i] - N * .001f, .0148f, .0106f); S.ell(glove, mix(wr[s], K, .52f), {.046f, .033f, .0135f}, M, T); S.cone(glove, wr[s] - norm(wr[s] - el[s]) * .03f, wr[s], .0265f, .0245f);
    for (int i = 0; i < 4; i++) {
      S.group(.003f); V p = K + T * t[i] - F * in[i]; const float part[3] = {.47f, .29f, .24f}; float a = (.6f + drop[i]) * PI / 180;
      for (int j = 0; j < 3; j++) { V d = F * std::cos(a) - N * std::sin(a), q = p + d * (L[i] * part[j]); float r0 = r[i] * (1 - .07f * j), r1 = r[i] * (1 - .07f * (j + 1)); S.cone(glove, p, q, r0, r1); if (j) S.ell(glove, p, {r0 * 1.3f, r0 * 1.01f, r0 * 1.03f}, d, T); p = q; a += (1.4f + drop[i]) * PI / 180; }
    }
    S.group(.01f); V b0 = mix(wr[s], K, .2f) + T * .018f, b1 = P(uk + .046f, z * .114f, -.056f), b2 = P(uk + .07f, z * .09f, -.075f); S.cone(glove, b0, b1, .0145f, .011f); S.cone(glove, b1, b2, .011f, .0088f);
    S.group(); for (int i = 0; i < 3; i++) { float tt = .0195f - i * .0195f; seam(dart, palm, {wr[s] + M * .035f + T * (tt * .75f) + O * .07f, K - M * .012f + T * tt + O * .07f}, -O, .0011f, 6); } // three darts on the back of each hand
  }

  /* ---------- collar, head, hat ---------- */
  const float ey = 1.7185f, hx = .036f; // the height of his eyes and how far the head is carried forward; everything above the shoulders hangs on these
  const V top{hx + .0105f, ey + .0015f, 0}; const float cs = .8f, ch = .175f, c0 = .1025f, c1 = .073f, cl = -.027f; auto lid = [&](float y0) { V n = norm(V{.1f, 1, 0}); S.box(0, V{hx + .104f, y0, 0} + n * .15f, {.4f, .15f, .4f}, .001f, {1, -.1f, 0}, {.1f, 1, 0}, true); };
  S.group(.002f, .002f); const int coll = now(); S.robe(satin, top, ch, c0, c1, 0, 1, cs, cl, 1, 0, .2f); lid(ey - .0485f);
  S.group(); { V last{}; for (int i = 0; i <= 36; i++) { float a = i * 2 * PI / 36, t = .3f; V p; for (; t < 1; t += .004f) { float R = mix(c0, c1, std::pow(t, .8f)) + .004f; p = {top.x + cl * t * t + R * std::cos(a), top.y - ch * t, R * std::sin(a) * cs}; if (away(body, p) < .0005f) break; } if (i) S.cone(silk, last, p, .0022f, .0022f); last = p; } } // where it is sewn on
  S.group(); seam(silk, coll, {{.4f, ey - .051f, .0125f}, {.4f, 1.56f, .0125f}}, {-1, 0, 0}, .0013f, 8);
  for (int i = 0; i < 30; i++) { float a = -2.f + i * .115f, y = ey - .056f - .01f * (std::cos(a) - 1), t = (top.y - y) / ch, R = mix(c0, c1, std::pow(t, .8f)) + .0045f; auto q = [&](float b) { return V{top.x + cl * t * t + R * std::cos(b), y, R * std::sin(b) * cs}; }; if (std::fabs(a) > .14f) S.cone(thread, q(a), q(a + .062f), .0008f, .0008f); }
  S.group(.002f, .002f); S.robe(linen, top, ch, c0 - .0065f, c1 - .0065f, 0, 1, cs, cl, 1, 0, .1f); lid(ey - .0412f);
  S.group(.02f); S.ell(dark, {hx, ey + .0045f, 0}, {.092f, .115f, .07f}); S.cone(dark, {hx - .006f, ey - .06f, 0}, {.01f, 1.55f, 0}, .052f, .052f);
  const V ht{hx + .004f, ey + .1435f, 0};
  S.group(.001f); drum(felt, ht, .09f, .0905f, .0975f, .85f); drum(felt, ht - V{0, .0015f, 0}, .088f, .0925f, .0975f, .85f); drum(felt, ht - V{0, .004f, 0}, .085f, .0937f, .0975f, .85f);
  S.group(.001f); drum(silk, ht - V{0, .056f, 0}, .034f, .0985f, .0995f, .852f); S.group(.001f); { V d = norm(V{std::cos(-1.05f) / .0995f, 0, std::sin(-1.05f) / .0848f}), c = ht + V{std::cos(-1.05f) * .1f, -.0725f, std::sin(-1.05f) * .0852f}, w = norm(cross(d, {0, 1, 0})); for (int k : {-1, 1}) S.box(silk, c + w * (.0155f * k) - d * .0008f, {.0032f, .0125f, .0145f}, .0026f, d + w * (.12f * k), {0, 1, 0}); S.box(silk, c + d * .001f, {.0042f, .0135f, .0055f}, .003f, d, {0, 1, 0}); }
  S.group(); drum(felt, ht - V{0, .0865f, 0}, .0075f, .137f, .137f, .87f); drum(satin, ht - V{0, .0862f, 0}, .0086f, .1378f, .1378f, .87f); drum(satin, ht - V{0, .0874f, 0}, .0062f, .1392f, .1392f, .87f); drum(under, ht - V{0, .092f, 0}, .0042f, .133f, .133f, .87f);
  // two flat discs of light; the head is turned to whoever is looking
  const float hb = 12 * PI / 180; const V h1{std::cos(hb), 0, -std::sin(hb)}, h2{std::sin(hb), 0, std::cos(hb)}; auto Q = [&](float f, float y, float w) { return V{hx + .004f, y, 0} + h1 * f + h2 * w; };
  for (float z : {-1.f, 1.f}) { V c = Q(.106f, ey, z * .0308f); S.group(); S.ell(silk, c, {.0016f, .0166f, .0166f}, h1); S.eye(lens, c + h1 * .0022f, {.0012f, .0149f, .0149f}, h1); S.ring(st, c, h1, .0171f, .0015f); S.cone(st, Q(.105f, ey + .005f, z * .0476f), Q(-.015f, ey + .0085f, z * .0738f), .0015f, .0015f); }
  S.tube(st, {Q(.106f, ey + .003f, -.0143f), Q(.111f, ey + .007f, 0), Q(.106f, ey + .003f, .0143f)}, {.0013f, .0013f, .0013f}, 8);

  S.shaft({-.36f, 2.4f, .185f}, {-.36f, .7f, .185f}, .2f, .3f, V{.62f, .76f, .7f}, 3.2f); // a tall, dim strip of cold light behind him, so that the black hat and collar stand out in any room

  /* ---------- closing and seams ---------- */
  auto strip = [&](int m, int g, float y0, float y1, float w, float lift, int n) { V a[2], b[2]; for (int i = 0; i <= n; i++) { float y = mix(y0, y1, float(i) / n), x = onto(g, {.4f, y, 0}, {-1, 0, 0}).x + lift; b[0] = {x, y, -w}; b[1] = {x, y, w}; if (i) S.tri(m, a[0], a[1], b[1], .0014f), S.tri(m, a[0], b[1], b[0], .0014f); a[0] = b[0]; a[1] = b[1]; } };
  S.group(); strip(wool, body, 1.575f, .82f, .0175f, .0018f, 20);
  S.group(); for (int z : {-1, 1}) for (int i = 0; i < 3; i++) seam(wool, body, {{.4f, 1.56f - i * .005f, z * (.036f + i * .010f)}, {.4f, .82f, z * (.036f + i * .010f)}}, {-1, 0, 0}, .002f, 26);
  for (int i = 0; i < 4; i++) { float y = ey - .077f - i * .0262f; V p = onto(coll, {.4f, y, 0}, {-1, 0, 0}); button(p, norm(V{1, -.3f, 0}), .0058f); }
  for (int i = 0; i < 26; i++) { float y = ey - .186f - i * .0262f; if (y < 1.46f && y > 1.15f) continue; V p = onto(body, {.4f, y, 0}, {-1, 0, 0}); button(p + V{.003f, 0, 0}, {1, .1f, 0}, .0058f); }
}
