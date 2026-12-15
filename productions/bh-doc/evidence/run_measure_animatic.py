"""BH-BUILD-01: run the locked edit/measure_animatic.py with its logic unmodified against a chosen frame directory, writing its report
to a given path instead of overwriting edit/animatic-report.json (edit/ is outside this task's allowed paths).
usage: run_measure_animatic.py FRAMES_DIR REPORT_JSON   (FRAMES_DIR: 1440 PNG 480x270 + manifest-*.json)
Only path literals are substituted in the source text; every check is the original code."""
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
frames, report = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
src = (HERE / "edit/measure_animatic.py").read_text()
a = 'HERE / "animatic-frames'; b = '(HERE / "edit/animatic-report.json")'
assert src.count(a) >= 1 and src.count(b) == 1, (src.count(a), src.count(b))
src = src.replace(a + '"', f'Path({str(frames)!r})').replace(a + '/', f'Path({str(frames)!r}) / "').replace(b, f'Path({str(report)!r})')
src = src.replace('sys.path.insert(0, str(Path(__file__).resolve().parent))', f'sys.path.insert(0, {str(HERE / "edit")!r})')
src = src.replace('HERE = Path(__file__).resolve().parent.parent', f'HERE = Path({str(HERE)!r})')
exec(compile(src, str(HERE / "edit/measure_animatic.py"), "exec"), {"__name__": "__main__", "__file__": str(HERE / "edit/measure_animatic.py")})
