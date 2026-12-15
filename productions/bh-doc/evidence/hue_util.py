"""BH-BUILD-01 round 2: small colour helpers shared by the P1 measurement scripts (numpy only)."""
import numpy as np
def rgb_to_hsv(a):
    a = np.asarray(a, float) / 255.0; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(-1); mn = a.min(-1); d = mx - mn
    h = np.zeros_like(mx); nz = d > 1e-9
    rc = np.where(nz, (mx - r) / np.where(nz, d, 1), 0); gc = np.where(nz, (mx - g) / np.where(nz, d, 1), 0); bc = np.where(nz, (mx - b) / np.where(nz, d, 1), 0)
    h = np.where(mx == r, bc - gc, np.where(mx == g, 2.0 + rc - bc, 4.0 + gc - rc)); h = (h / 6.0) % 1.0; h = np.where(nz, h, 0)
    s = np.where(mx > 1e-9, d / np.where(mx > 1e-9, mx, 1), 0)
    return h * 360.0, s, mx
