from __future__ import annotations

import os
import pathlib
import sys


SITE_ROOT = pathlib.Path(os.environ.get("INFOTHEORY_SITE_ROOT", pathlib.Path(__file__).resolve().parents[2])).resolve()
REPO_ROOT = pathlib.Path(os.environ.get("INFOTHEORY_REPO_ROOT", SITE_ROOT.parent)).resolve()
repo_python = str(REPO_ROOT / "python")
if repo_python not in sys.path:
    sys.path.insert(0, repo_python)

project = "InfoTheory Python API"
copyright = "2026 Noah Cashin <noahc959@icloud.com>"
author = "Noah Cashin"

extensions = [
    "sphinx.ext.autodoc",
    "sphinx.ext.napoleon",
]

master_doc = "index"
templates_path: list[str] = []
exclude_patterns = ["_build"]
html_theme = "alabaster"
html_title = "InfoTheory Python API"
html_short_title = "InfoTheory Python API"
html_static_path = ["_static"]
html_css_files = ["custom.css"]

autoclass_content = "both"
autodoc_member_order = "bysource"
autodoc_typehints = "description"
python_use_unqualified_type_names = True

html_theme_options = {
    "description": "Docs automatically generated via Sphinx.",
    "fixed_sidebar": True,
    "page_width": "1180px",
    "sidebar_width": "260px",
    "show_relbars": True,
}
