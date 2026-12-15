#!/usr/bin/env python3
"""Derivations for claims C3, C6, C9 of production bh-doc. Pure stdlib. Prints JSON.
Constants (all downloaded to references/pages/):
  G      = 6.67430e-11 m^3 kg^-1 s^-2   NIST CODATA 2022   (pages/nist-codata-G.html)
  c      = 299792458 m/s (exact)         NIST CODATA 2022   (pages/nist-codata-c.html)
  M_sun  = 1.9884e30 kg  (1,988,400 x 10^24 kg)             (pages/nasa-sun-factsheet.html)
  GM_sun = 132,712 x 10^6 km^3/s^2 = 1.32712e20 m^3/s^2    (pages/nasa-sun-factsheet.html)
  a_Merc = 57.909 x 10^6 km (semimajor axis)                (pages/nasa-mercury-factsheet.html)
"""
import json, math
G = 6.67430e-11; c = 299792458.0; Msun = 1.9884e30
GMsun_nasa = 132712e6 * 1e9          # km^3/s^2 * 1e9 -> m^3/s^2
a_mercury_km = 57.909e6
out = {"constants": {"G": G, "c": c, "M_sun_kg": Msun, "GM_sun_m3_s2_NASA": GMsun_nasa,
                     "G_times_Msun": G * Msun,
                     "GM_sun_rel_diff": (G * Msun - GMsun_nasa) / GMsun_nasa,
                     "mercury_semimajor_axis_km": a_mercury_km}}
res = {}
for label, Mn in (("4.0e6 Msun (ESO/NASA 'four million')", 4.0e6), ("4.3e6 Msun (NASA SVS 14585 / NASA Goddard)", 4.3e6)):
    GM = Mn * GMsun_nasa                      # m^3/s^2
    rs = 2 * GM / c**2                        # m
    r = {"mass_msun": Mn, "GM_m3_s2": GM, "GM_over_c3_s": GM / c**3, "GM_over_c2_m": GM / c**2}
    r["r_s_km"] = rs / 1e3
    r["r_s_over_mercury_a"] = rs / 1e3 / a_mercury_km
    r["r_s_light_minutes"] = rs / c / 60
    r["shadow_radius_km_(3*sqrt3*GM/c2)"] = 3 * math.sqrt(3) * GM / c**2 / 1e3
    # C6: Schwarzschild ISCO r=6GM/c^2; speed of circular orbit measured by a static observer
    M = 1.0; rr = 6 * M
    omega = math.sqrt(M / rr**3)                           # dphi/dt (coordinate)
    v_static = rr * omega / math.sqrt(1 - 2 * M / rr)      # local speed / c
    r["C6_isco_radius_km"] = 6 * GM / c**2 / 1e3
    r["C6_v_static_over_c_at_ISCO"] = v_static
    r["C6_closed_form_sqrt(M/(r-2M))"] = math.sqrt(M / (rr - 2 * M))
    # C9: proper time horizon -> singularity
    r["C9_tau_E1_(4/3)GM/c3_s"] = 4.0 / 3.0 * GM / c**3      # fall from rest at infinity
    r["C9_tau_max_pi*GM/c3_s"] = math.pi * GM / c**3          # from rest at horizon (maximal proper time)
    # numeric cross-check by midpoint integration, G=c=1, M=1 units
    def tau_E1(r0):          # dtau = dr / sqrt(2M/r) for E=1 (rest at infinity); r0 -> 0
        n = 2_000_000; h = r0 / n
        return sum(h / math.sqrt(2.0 / ((i + 0.5) * h)) for i in range(n))
    def tau_rest(r0):        # dtau = dr / sqrt(2M/r - 2M/r0) (rest at r0)
        n = 2_000_000; h = r0 / n
        return sum(h / math.sqrt(2.0 / ((i + 0.5) * h) - 2.0 / r0) for i in range(n))
    r["C9_numeric_tau_E1_in_GM/c3"] = tau_E1(2.0)
    r["C9_numeric_tau_rest_at_horizon_in_GM/c3"] = tau_rest(2.0)
    # cross-check against NASA SVS 14585 statement: spaghettification point 128,000 km from singularity,
    # 12.8 s after horizon crossing (their camera's own initial velocity is unknown -> only bracket it)
    r1 = 128000e3 * c**0 / (GM / c**2)                       # in units of GM/c^2
    r["C9_nasa_check_tau_horizon_to_128000km_E1_s"] = (tau_E1(2.0) - tau_E1(r1)) * GM / c**3
    r["C9_nasa_check_tau_horizon_to_128000km_rest_s"] = (tau_rest(2.0) - tau_rest(r1)) * GM / c**3 if r1 < 2.0 else None
    res[label] = r
out["results"] = res
print(json.dumps(out, indent=2))
