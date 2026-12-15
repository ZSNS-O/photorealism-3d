"""Static package checks; not runtime or visual tests."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def validate():
    routes = json.loads((ROOT / "context/routes.json").read_text())
    canonical = {p.parent.name: p for p in (ROOT / ".agents/skills").glob("*/SKILL.md")}
    assert set(routes) == set(canonical), "route/skill mismatch"
    for name, path in canonical.items():
        assert path.read_text().startswith(f'---\nname: {name}\ndescription: "'), name
        for runtime in (".claude", ".gemini"):
            assert (ROOT / runtime / "skills" / name / "SKILL.md").read_bytes() == path.read_bytes(), f"{runtime}/{name} drift"
        for module in routes[name]:
            assert (ROOT / "standards/modules" / f"{module}.md").is_file(), module
    for runtime in (".claude", ".gemini"):
        assert {p.parent.name for p in (ROOT / runtime / "skills").glob("*/SKILL.md")} == set(canonical)
    handbook = (ROOT / "standards/handbook.md").read_text()
    matches = list(re.finditer(r"^## (\d+)\. ", handbook, re.M))
    sections = {handbook[m.start():matches[i+1].start() if i+1<len(matches) else len(handbook)].strip()
                for i, m in enumerate(matches)}
    modules = {p.read_text().strip() for p in (ROOT / "standards/modules").glob("*.md")}
    assert sections == modules, "module/handbook drift"
    for folder in ("context", "orchestration", "templates", "production", "starter", "memory"):
        for path in (ROOT / folder).rglob("*.json"):
            json.loads(path.read_text())
    workflow = json.loads((ROOT / "production/workflow.json").read_text())["stages"]
    seen = set()
    for stage in workflow:
        assert stage["id"] not in seen and stage["skill"] in routes
        assert set(stage["depends_on"]) <= seen, "invalid dependency order"
        seen.add(stage["id"])
    if __package__:
        from .production_gate import WORKFLOW, dependencies, skills_for
    else:
        from production_gate import WORKFLOW, dependencies, skills_for
    template = json.loads((ROOT / "templates/production.json").read_text())
    assert [s["id"] for s in template["stages"]] == [s["id"] for s in workflow], "stage template drift"
    assert set(template["skill_log"]) == skills_for("release") <= set(routes), "production skill drift"
    assert {"brief", "references", "animatic", "assets", "lookdev", "motion", "preview"} <= dependencies("render")
    assert {"render", "qc"} <= dependencies("release")
    for phase in ("preview", "qc"):
        assert "no_major_defects" in WORKFLOW["reviews"][phase]
    print(f"PASS: {len(canonical)} skills, {len(modules)} standards, native copies, JSON and production DAG")


if __name__ == "__main__":
    validate()
