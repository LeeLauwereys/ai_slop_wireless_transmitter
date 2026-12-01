#!/usr/bin/env python3
"""Maakt ber-data.js: gemeten BER-curves uit siggen (referentie-ontvanger) + theorie.

Gebruik (met siggen geinstalleerd of SIGGEN_LIBRARY/PYTHONPATH gezet):
    python tools/make_ber.py            # schrijft ber-data.js naast index.html

De waarde "used" is wat de simulator gebruikt: gemeten BER als er genoeg fouten waren (>= MIN_ERR_USED,
anders te veel statistische ruis), anders de theoriecurve; daarna monotoon dalend gemaakt.
"""
import json, sys, datetime, pathlib
import numpy as np
import siggen

MODS = ["BPSK", "QPSK", "OQPSK", "DBPSK", "DQPSK", "pi/4-DQPSK", "8-PSK",
        "OOK", "4-ASK", "4-PAM", "16-QAM", "64-QAM", "256-QAM"]
GRID = np.concatenate([np.arange(-2, 12.01, 0.5), np.arange(13, 26.01, 1.0)])
SPS, MIN_ERRORS, MAX_BITS = 8, 100, 1_000_000
MIN_ERR_USED = 50

out = {"meta": {"siggen": siggen.version(), "sps": SPS, "pulse": "RRC", "roll_off": 0.2,
                "min_errors": MIN_ERRORS, "max_bits": MAX_BITS, "min_errors_used": MIN_ERR_USED,
                "date": datetime.date.today().isoformat(),
                "receiver": "ideaal: perfecte timing, bekende gain, geen carrier recovery, harde beslissingen"},
       "curves": {}}
for m in MODS:
    c = siggen.ber_curve(GRID, modulation=m, sps=SPS, min_errors=MIN_ERRORS, max_bits=MAX_BITS)
    g, meas, th, errs, bits = c.eb_n0_db, c.ber, c.theory, c.bit_errors, c.bits
    used = []
    for i in range(len(g)):
        if errs[i] >= MIN_ERR_USED or not np.isfinite(th[i]):
            used.append(max(float(meas[i]), 1.0 / max(float(bits[i]), 1.0)))
        else:
            used.append(float(th[i]))
    used = np.minimum.accumulate(np.array(used))          # monotoon niet-stijgend
    out["curves"][m] = {
        "g": [float(x) for x in g],
        "meas": [float(x) for x in meas],
        "errs": [int(x) for x in errs],
        "bits": [int(x) for x in bits],
        "theory": [None if not np.isfinite(x) else float(x) for x in th],
        "used": [float(x) for x in used],
    }
    print(m, "klaar", file=sys.stderr)
path = pathlib.Path(__file__).resolve().parent.parent / "ber-data.js"
path.write_text("// Gegenereerd door tools/make_ber.py uit siggen " + siggen.version() + ". Niet met de hand aanpassen.\n"
                "const BER=" + json.dumps(out, separators=(",", ":")) + ";\n", encoding="utf-8")
print("geschreven:", path, path.stat().st_size, "bytes", file=sys.stderr)
