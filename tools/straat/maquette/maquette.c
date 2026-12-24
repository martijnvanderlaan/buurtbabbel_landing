// maquette.c: een klein beeldhouwtafeltje. Leest een lijst vormen (groepen), kijkt er recht van voren tegenaan
// en zegt per beeldpunt: welke stof, hoe diep, welke kant kijkt het op, en valt de zon erop.
// gcc -O3 -march=native -ffast-math -fopenmp maquette.c -o maquette -lm
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float cl(float a, float lo, float hi) { return a < lo ? lo : a > hi ? hi : a; }

enum { ELL, CONE, BOX, TORUS, PLANE, CYL, BEZ };
typedef struct { int type, op; float k, m[12], s, a[12]; } Item; // m = wereld naar eigen ruimte, s = schaal van de afstand
typedef struct { int first, n; float inflate, shell; V c; float r; int hide; } Group;
static Item *I; static Group *G; static int nI, nG;

static float prim(const Item *t, V w) {
  const float *m = t->m, *a = t->a;
  V p = v(m[0] * w.x + m[1] * w.y + m[2] * w.z + m[3], m[4] * w.x + m[5] * w.y + m[6] * w.z + m[7], m[8] * w.x + m[9] * w.y + m[10] * w.z + m[11]);
  float d = 0;
  switch (t->type) {
    case ELL: { // a = stralen, a[3] = macht (2 = ellips, meer = vierkanter)
      if (a[3] > 2.01f) {
        float n = a[3]; V q = v(fabsf(p.x / a[0]), fabsf(p.y / a[1]), fabsf(p.z / a[2]));
        float f = powf(powf(q.x, n) + powf(q.y, n) + powf(q.z, n), 1 / n); V g = v(p.x / a[0], p.y / a[1], p.z / a[2]);
        float l = len(p), g0 = len(g); d = l < 1e-4f ? -mn(a[0], mn(a[1], a[2])) : (f - 1) * l / mx(f, 1e-4f); (void)g0; d *= .8f; break;
      }
      V q = v(p.x / a[0], p.y / a[1], p.z / a[2]), q2 = v(q.x / a[0], q.y / a[1], q.z / a[2]);
      float k0 = len(q), k1 = len(q2); d = k1 < 1e-6f ? -mn(a[0], mn(a[1], a[2])) : k0 * (k0 - 1) / k1; break;
    }
    case CONE: { // ronde kegel van a naar b: a[0..2], a[3..5], r1 = a[6], r2 = a[7]
      V A = v(a[0], a[1], a[2]), B = v(a[3], a[4], a[5]), ba = sub(B, A), pa = sub(p, A);
      float l2 = dot(ba, ba), rr = a[6] - a[7], a2 = l2 - rr * rr, il2 = 1 / l2, y = dot(pa, ba), z = y - l2; V xx = sub(mul(pa, l2), mul(ba, y)); float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2;
      float k = (rr > 0 ? 1 : rr < 0 ? -1 : 0) * rr * rr * x2;
      if ((z > 0 ? 1 : -1) * a2 * z2 > k) d = sqrtf(x2 + z2) * il2 - a[7];
      else if ((y > 0 ? 1 : -1) * a2 * y2 < k) d = sqrtf(x2 + y2) * il2 - a[6];
      else d = (sqrtf(x2 * a2 * il2) + y * rr) * il2 - a[6];
      break;
    }
    case BOX: { V q = v(fabsf(p.x) - a[0] + a[3], fabsf(p.y) - a[1] + a[3], fabsf(p.z) - a[2] + a[3]); V o = v(mx(q.x, 0), mx(q.y, 0), mx(q.z, 0)); d = len(o) + mn(mx(q.x, mx(q.y, q.z)), 0) - a[3]; break; }
    case TORUS: { // ligt in x-z. a[0] = straal x, a[1] = straal z, a[2] = dikte rond, a[3] = dikte hoog
      float ra = a[0], rb = a[1], q = atan2f(p.z / rb, p.x / ra), cx = ra * cosf(q), cz = rb * sinf(q);
      for (int i = 0; i < 2; i++) { float tx = -ra * sinf(q), tz = rb * cosf(q), ex = p.x - cx, ez = p.z - cz; q += (ex * tx + ez * tz) / (tx * tx + tz * tz + 1e-3f); cx = ra * cosf(q); cz = rb * sinf(q); }
      float r = sqrtf((p.x - cx) * (p.x - cx) + (p.z - cz) * (p.z - cz)), h = p.y; float e = sqrtf(r * r / (a[2] * a[2]) + h * h / (a[3] * a[3])); d = (e - 1) * mn(a[2], a[3]); break;
    }
    case PLANE: d = p.x * a[0] + p.y * a[1] + p.z * a[2] - a[3]; break; // binnen = onder het vlak
    case CYL: { // kegelstomp rond y, van y0 (r0) naar y1 (r1), ellips door schaal z = a[5], ronding a[4]
      float r = sqrtf(p.x * p.x + (p.z / a[5]) * (p.z / a[5])), y0 = a[0], y1 = a[1], r0 = a[2], r1 = a[3], h = y1 - y0, u = cl((p.y - y0) / h, 0, 1), R = r0 + (r1 - r0) * u, co = h / sqrtf(h * h + (r1 - r0) * (r1 - r0));
      float dx = (r - R) * co, dy = mx(y0 - p.y, p.y - y1); dx += a[4]; dy += a[4]; d = mn(mx(dx, dy), 0) + sqrtf(mx(dx, 0) * mx(dx, 0) + mx(dy, 0) * mx(dy, 0)) - a[4]; d *= mn(1, a[5]); break;
    }
    case BEZ: { // buis langs een kromme: A, B, C, r0 = a[9], r1 = a[10], plat = a[11] (in z van de kromme niet: gewone buis)
      V A = v(a[0], a[1], a[2]), B = v(a[3], a[4], a[5]), C = v(a[6], a[7], a[8]); float best = 1e9f, bt = 0;
      for (int i = 0; i <= 8; i++) { float q = i / 8.f, w0 = (1 - q) * (1 - q), w1 = 2 * q * (1 - q), w2 = q * q; V c = v(A.x * w0 + B.x * w1 + C.x * w2, A.y * w0 + B.y * w1 + C.y * w2, A.z * w0 + B.z * w1 + C.z * w2), e = sub(p, c); float f = dot(e, e); if (f < best) best = f, bt = q; }
      for (int i = 0; i < 4; i++) { float q = bt, w0 = (1 - q) * (1 - q), w1 = 2 * q * (1 - q), w2 = q * q; V c = v(A.x * w0 + B.x * w1 + C.x * w2, A.y * w0 + B.y * w1 + C.y * w2, A.z * w0 + B.z * w1 + C.z * w2); V dd = add(mul(sub(B, A), 2 * (1 - q)), mul(sub(C, B), 2 * q)), e = sub(p, c); bt = cl(q + dot(e, dd) / (dot(dd, dd) + 1e-4f), 0, 1); }
      { float q = bt, w0 = (1 - q) * (1 - q), w1 = 2 * q * (1 - q), w2 = q * q; V c = v(A.x * w0 + B.x * w1 + C.x * w2, A.y * w0 + B.y * w1 + C.y * w2, A.z * w0 + B.z * w1 + C.z * w2); d = len(sub(p, c)) - (a[9] + (a[10] - a[9]) * q); } break;
    }
  }
  return d * t->s;
}
static inline float su(float a, float b, float k) { if (k <= 0) return mn(a, b); float h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * k * .25f; }
static float group(const Group *g, V p) {
  float d = 1e9f;
  for (int i = g->first; i < g->first + g->n; i++) {
    const Item *t = I + i; float e = prim(t, p);
    if (t->op == 0) d = su(d, e, t->k);
    else if (t->op == 1) d = -su(-d, e, t->k);       // eraf
    else d = -su(-d, -e, t->k);                        // alleen wat binnen allebei ligt
  }
  if (g->shell > 0) d = fabsf(d) - g->shell;
  return d - g->inflate;
}
static float map(V p, int *who, int shadow) {
  float d = 1e9f; int w = -1;
  for (int i = 0; i < nG; i++) {
    const Group *g = G + i; if (!shadow && g->hide) continue; if (shadow && g->hide == 2) continue; // hide 1 = alleen schaduw, 2 = geen schaduw
    float b = len(sub(p, g->c)) - g->r; if (b > d) continue; if (b > 3) { if (b < d) d = b, w = i; continue; }
    float e = group(g, p); if (e < d) d = e, w = i;
  }
  if (who) *who = w; return d;
}
int main(int argc, char **argv) {
  // maquette scene.txt uit.bin breed hoog pxPerCm x0 yTop lx ly lz
  FILE *f = fopen(argv[1], "r"); int W = atoi(argv[3]), H = atoi(argv[4]); float s = atof(argv[5]), x0 = atof(argv[6]), y0 = atof(argv[7]); V L = v(atof(argv[8]), atof(argv[9]), atof(argv[10])); L = mul(L, 1 / len(L));
  if (fscanf(f, "%d %d", &nG, &nI) != 2) return 1;
  G = calloc(nG, sizeof(Group)); I = calloc(nI, sizeof(Item));
  for (int i = 0; i < nG; i++) if (fscanf(f, "%d %d %f %f %f %f %f %f %d", &G[i].first, &G[i].n, &G[i].inflate, &G[i].shell, &G[i].c.x, &G[i].c.y, &G[i].c.z, &G[i].r, &G[i].hide) != 9) return 2;
  for (int i = 0; i < nI; i++) { if (fscanf(f, "%d %d %f %f", &I[i].type, &I[i].op, &I[i].k, &I[i].s) != 4) return 3; for (int j = 0; j < 12; j++) if (fscanf(f, "%f", I[i].m + j) != 1) return 4; for (int j = 0; j < 12; j++) if (fscanf(f, "%f", I[i].a + j) != 1) return 5; }
  fclose(f);
  float *out = calloc((size_t)W * H * 7, sizeof(float)); // wie, diepte, nx, ny, nz, licht, schaduwafstand
  #pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float *o = out + ((size_t)y * W + x) * 7; o[0] = -1; V p = v(x0 + (x + .5f) / s, y0 - (y + .5f) / s, 60); float t = 0; int who = -1, hit = 0;
    for (int i = 0; i < 160 && t < 130; i++) { V q = v(p.x, p.y, p.z - t); float d = map(q, &who, 0); if (d < .012f) { hit = 1; break; } t += d * .92f; }
    if (!hit) continue; V q = v(p.x, p.y, p.z - t); map(q, &who, 0);
    float e = .06f; V n = v(0, 0, 0); static const float K[4][3] = {{1, -1, -1}, {-1, -1, 1}, {-1, 1, -1}, {1, 1, 1}};
    for (int i = 0; i < 4; i++) { V h = v(K[i][0], K[i][1], K[i][2]); float d = group(G + who, add(q, mul(h, e))); n = add(n, mul(h, d)); } n = mul(n, 1 / mx(len(n), 1e-6f));
    float ndl = dot(n, L), sh = 1e9f; V b = add(q, mul(n, .14f)); float u = .1f; int dark = 0;
    if (ndl > -.05f) for (int i = 0; i < 90 && u < 60; i++) { float d = map(add(b, mul(L, u)), 0, 1); if (d < .02f) { dark = 1; sh = u; break; } u += mx(d, .05f); }
    o[0] = who; o[1] = q.z; o[2] = n.x; o[3] = n.y; o[4] = n.z; o[5] = ndl; o[6] = dark ? sh : -1;
  }
  f = fopen(argv[2], "wb"); fwrite(out, sizeof(float), (size_t)W * H * 7, f); fclose(f); return 0;
}
