"""Measured pronunciation check: compare the phonemes Kokoro (misaki G2P, en-GB) actually used for each
place/person name with reference IPA from Wikipedia/Wiktionary, via phoneme error rate (PER) after a documented
normalisation. Also reports the default G2P output (no override) so the effect of the overrides is visible, and a
signal sanity check on the synthesized audio span of each name.
Run: .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/pron_check.py   (after synth_vo.py)
"""
import json, re, os, warnings, itertools
from pathlib import Path
warnings.filterwarnings("ignore")
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np, soundfile as sf
from misaki import en, espeak

ROOT = Path(__file__).resolve().parents[3]
WAV = ROOT / "runs/ww2-1939-v2/audio/wav"
OUTD = ROOT / "runs/ww2-1939-v2/audio/pron"; OUTD.mkdir(parents=True, exist_ok=True)
cfg = json.load(open(ROOT / "films/ww2-1939-v2/audio/lines.json"))

# --- reference IPA (retrieved 2026-12-15 from the MediaWiki APIs; revision/page ids recorded) -------------------
REFS = {
 "Wieluń": [("pl", "ˈvjɛluɲ", "en.wiktionary Wieluń rev 95522279, {{pl-pr}} expansion: /ˈvjɛ.luɲ/"),
            ("pl", "ˈvjɛluɲ", "en.wikipedia Wieluń (pageid 386692) {{IPAc-pl|'|w|j|e|l|u|ń}} converted w=v, e=ɛ, ń=ɲ")],
 "Gleiwitz": [("de", "ˈɡlaɪvɪts", "en.wiktionary Gleiwitz rev 92431606: /ˈɡlaɪ̯vɪts/"),
              ("de", "ˈɡlaɪwɪts", "en.wikipedia Gliwice (pageid 74600): {{IPA|de|ˈɡlaɪwɪts}} (w as typed there)")],
 "Westerplatte": [("pl", "vɛstɛrˈplatɛ", "en.wikipedia Westerplatte (pageid 351884): {{IPA|pl|vɛstɛrˈplatɛ}}"),
                  ("de", "ˈvɛstɐplatə", "en.wiktionary Westerplatte rev 95639586: /ˈvɛstɐplatə/")],
 "Schleswig-Holstein": [("de", "ˌʃleːsvɪç ˈhɔlʃtaɪn", "en.wiktionary Schleswig-Holstein rev 92920972: [ˌʃleːsvɪç ˈhɔlʃtaɪn]"),
                        ("en", "ˈʃlɛswɪɡ ˈhoʊlstaɪn", "en.wikipedia Schleswig-Holstein (pageid 27126) {{IPAc-en}}")],
 "Molotov": [("en-GB", "ˈmɒlətɒv", "en.wiktionary Molotov rev 95448944: /ˈmɒ.lə.tɒv/ RP"),
             ("en-GB", "ˈmɒlətɒf", "en.wiktionary Molotov rev 95448944: /-tɒf/ RP"),
             ("ru", "ˈmolətəf", "en.wikipedia Vyacheslav Molotov (pageid 71490): {{IPA|ru|... ˈmolətəf}}")],
 "Ribbentrop": [("de", "ˈʁɪbəntʁɔp", "en.wikipedia Joachim von Ribbentrop (pageid 16547): {{IPA|de|... ˈʁɪbəntʁɔp}}")],
 "Sudetenland": [("en", "suːˈdeɪtənlænd", "en.wikipedia Sudetenland (pageid 42858) {{IPAc-en}}"),
                 ("en", "suˈdeɪtənˌlænd", "en.wiktionary Sudetenland rev 90662050: /suˈdeɪ̯tənˌlænd/"),
                 ("de", "zuˈdeːtənˌlant", "en.wiktionary Sudetenland rev 90662050: /zuˈdeːtənˌlant/")],
 "Danzig": [("en", "ˈdæntsɪɡ", "en.wiktionary Danzig rev 96168197: /ˈdæntsɪɡ/"),
            ("en", "ˈdæn(t)sɪɡ", "en.wikipedia Gdańsk (pageid 12099) {{IPAc-en|ˈ|d|æ|n|(|t|)|s|ɪ|ɡ}}"),
            ("de", "ˈdantsɪç", "en.wiktionary Danzig rev 96168197: /ˈdantsɪç/")],
}
# which token texts in the synthesized lines belong to each name
TOKEN_KEYS = {"Wieluń": ["Wieluń"], "Gleiwitz": ["Gleiwitz"], "Westerplatte": ["Westerplatte"],
              "Schleswig-Holstein": ["Schleswig-Holstein"], "Molotov": ["Molotov"], "Ribbentrop": ["Ribbentrop"],
              "Sudetenland": ["Sudetenland"], "Danzig": ["Danzig"]}

# --- normalisation ---------------------------------------------------------------------------------------------
MISAKI = {"ʤ": "dʒ", "ʧ": "tʃ", "ʦ": "ts", "A": "eɪ", "I": "aɪ", "O": "oʊ", "Q": "əʊ", "W": "aʊ", "Y": "ɔɪ", "T": "ɾ", "ᵊ": "ə", "ᵻ": "ɪ"}
DROP = set("ˈˌːˑʲʰ̯̩̃͡.- ()/[]ʼ")
CLASS = {"ɡ": "g", "ɹ": "r", "ɾ": "r", "ʁ": "r", "ɻ": "r", "ɐ": "ə", "ɚ": "ə", "ʌ": "ə", "ɜ": "ə",
         "æ": "a", "ɑ": "a", "ɔ": "o", "ɒ": "o", "ɛ": "e", "ʋ": "v", "ɪ": "i", "ʊ": "u"}
def variants(ipa):  # optional segments like (t)
    if "(" in ipa:
        return [re.sub(r"\(([^)]*)\)", r"\1", ipa), re.sub(r"\([^)]*\)", "", ipa)]
    return [ipa]
def norm(ipa, misaki=False):
    if misaki:
        ipa = "".join(MISAKI.get(c, c) for c in ipa)
    out = []
    for c in ipa:
        if c in DROP: continue
        out.append(CLASS.get(c, c))
    return out
def lev(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
def per(hyp_misaki, ref_ipa):
    h = norm(hyp_misaki, misaki=True)
    best = min((lev(h, norm(v)), len(norm(v))) for v in variants(ref_ipa))
    return best[0] / best[1], best[0], best[1], "".join(h)

# --- phonemes actually used (from the synthesis dumps) and default G2P (markup stripped) ---------------------------
def used_phonemes():
    used = {}; spans = {}
    for l in cfg["lines"]:
        d = json.load(open(WAV / f"{l['id']}.json")); wav, sr = sf.read(WAV / f"{l['id']}.raw.wav")
        for c in d["chunks"]:
            for t in c["tokens"]:
                for name, keys in TOKEN_KEYS.items():
                    if t["text"] in keys:
                        used[name] = t["phonemes"]
                        a, b = int(t["start_ts"] * sr), int(t["end_ts"] * sr); seg = wav[a:b]
                        rms = 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)
                        spans[name] = {"line": l["id"], "start_s": round(t["start_ts"], 3), "end_s": round(t["end_ts"], 3),
                                       "rms_dbfs": round(float(rms), 1), "line_rms_dbfs": round(float(20 * np.log10(np.sqrt(np.mean(wav ** 2)))), 1)}
    return used, spans
g2p = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
def default_g2p():
    plain = {}
    for l in cfg["lines"]:
        txt = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", l["kokoro_text"])
        _, toks = g2p(txt)
        for t in toks:
            for name, keys in TOKEN_KEYS.items():
                if t.text in keys: plain[name] = t.phonemes
        # hyphenated names are split by the tokenizer: take them from a bare-name call too
    for name in TOKEN_KEYS:
        if name not in plain: plain[name] = g2p(name)[0]
    return plain

used, spans = used_phonemes()
default = default_g2p()
rows = []
for name, refs in REFS.items():
    u, dflt = used[name], default[name]
    # dflt for hyphenated name: run the bare name alone (in-sentence token lookup may merge/split it)
    for tag, ph in (("final", u), ("default", dflt)):
        res = []
        for lang, ipa, src in refs:
            p, e, n, h = per(ph, ipa); res.append({"lang": lang, "ref_ipa": ipa, "per": round(p, 3), "edits": e, "ref_len": n, "source": src})
        best = min(res, key=lambda r: r["per"])
        rows.append({"name": name, "variant": tag, "kokoro_phonemes": ph, "normalised": h, "best_per": best["per"], "best_ref": best["ref_ipa"], "refs": res})
# default for Schleswig-Holstein is a special case (bare-name G2P)
json.dump({"rows": rows, "audio_spans": spans, "normalisation": {"misaki_expand": MISAKI, "dropped": "".join(sorted(DROP)), "classes": CLASS}},
          open(OUTD / "pronunciation.json", "w"), ensure_ascii=False, indent=1)
print(f"{'name':20s} {'variant':8s} {'kokoro phonemes':28s} {'best PER':8s} best ref")
for r in rows:
    print(f"{r['name']:20s} {r['variant']:8s} {r['kokoro_phonemes']:28s} {r['best_per']:<8} {r['best_ref']}")
print(json.dumps(spans, ensure_ascii=False, indent=0))
