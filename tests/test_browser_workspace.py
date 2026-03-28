from __future__ import annotations

import contextlib
import functools
import http.server
import os
import pathlib
import socketserver
import subprocess
import sys
import threading
from typing import Iterator

import pytest


if os.environ.get("RUN_BROWSER_TESTS") != "1":
    pytest.skip(
        "browser checks are opt-in; run ./run_browser_tests.sh to execute them",
        allow_module_level=True,
    )

playwright = pytest.importorskip("playwright.sync_api")

from playwright.sync_api import Browser, Page, sync_playwright  # noqa: E402


pytestmark = pytest.mark.browser

PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[1]
GENERATED_DIR = PROJECT_ROOT / "site" / "generated"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A003
        return


class ThreadingHttpServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


@pytest.fixture(scope="session")
def built_site() -> pathlib.Path:
    env = os.environ.copy()
    env.setdefault("TMPDIR", "/var/tmp/siteman")
    subprocess.run(
        [sys.executable, "siteman.py", "build"],
        cwd=PROJECT_ROOT,
        check=True,
        env=env,
    )
    assert (GENERATED_DIR / "index.html").exists()
    return GENERATED_DIR


@pytest.fixture(scope="session")
def served_site(built_site: pathlib.Path) -> Iterator[str]:
    handler = functools.partial(QuietHandler, directory=str(built_site))
    server = ThreadingHttpServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        thread.join(timeout=5)
        server.server_close()


@pytest.fixture(scope="session")
def browser() -> Iterator[Browser]:
    pathlib.Path(os.environ.get("TMPDIR", "/var/tmp/siteman")).mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            yield browser
        finally:
            browser.close()


@pytest.fixture()
def workspace_page(browser: Browser, served_site: str) -> Iterator[tuple[Page, list[str]]]:
    context = browser.new_context()
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
    page.on(
        "console",
        lambda msg: errors.append(f"console:{msg.type}: {msg.text}")
        if msg.type == "error"
        else None,
    )
    page.goto(f"{served_site}/index.html", wait_until="networkidle")
    page.wait_for_function(
        "typeof window.__infotheoryWorkspace === 'function'",
        timeout=120_000,
    )
    try:
        yield page, errors
    finally:
        with contextlib.suppress(Exception):
            page.close()
        context.close()
    assert errors == []


def wait_for_nonempty_text(page: Page, selector: str, timeout: int = 30_000) -> str:
    page.wait_for_function(
        """(sel) => {
            const node = document.querySelector(sel);
            return !!node && node.textContent.trim().length > 0;
        }""",
        arg=selector,
        timeout=timeout,
    )
    return page.locator(selector).inner_text().strip()


def wait_for_result_change(page: Page, previous: str, timeout: int = 30_000) -> str:
    page.wait_for_function(
        """([sel, prev]) => {
            const node = document.querySelector(sel);
            return !!node && node.textContent.trim().length > 0 && node.textContent.trim() !== prev;
        }""",
        arg=["#result", previous],
        timeout=timeout,
    )
    return page.locator("#result").inner_text().strip()


def test_workspace_primitive_runner_end_to_end(workspace_page: tuple[Page, list[str]]) -> None:
    page, _errors = workspace_page

    assert page.locator(".tab").all_text_contents() == [
        "Batch JSONL",
        "Search",
        "AIXI Runner",
        "Primitive Runner",
    ]

    page.get_by_role("button", name="Primitive Runner").click()

    rate_backends = page.locator("#rateBackend option").evaluate_all(
        "(nodes) => nodes.map((node) => node.value)"
    )
    ncd_backends = page.locator("#ncdBackend option").evaluate_all(
        "(nodes) => nodes.map((node) => node.value)"
    )
    assert "rwkv7" in rate_backends
    assert "mamba" in rate_backends
    assert "rwkv7" in ncd_backends
    assert "mamba" in ncd_backends

    page.get_by_role("button", name="Entropy (H) of simple text").click()
    page.locator("#runner-run").click()
    primitive_result = wait_for_nonempty_text(page, "#result")
    assert page.locator("#stderr").inner_text().strip() == ""
    assert float(primitive_result) == pytest.approx(1.0, abs=1e-9)

    previous = primitive_result
    page.get_by_role("button", name="Entropy rate with RWKV7").click()
    page.locator("#runner-run").click()
    rwkv_result = wait_for_result_change(page, previous, timeout=120_000)
    assert page.locator("#stderr").inner_text().strip() == ""
    assert float(rwkv_result) >= 0.0

    previous = rwkv_result
    page.get_by_role("button", name="NCD with Mamba").click()
    page.locator("#runner-run").click()
    mamba_result = wait_for_result_change(page, previous, timeout=120_000)
    assert page.locator("#stderr").inner_text().strip() == ""
    value = float(mamba_result)
    assert 0.0 <= value <= 2.0


def test_workspace_aixi_runner_end_to_end(workspace_page: tuple[Page, list[str]]) -> None:
    page, _errors = workspace_page

    page.get_by_role("button", name="AIXI Runner").click()

    page.locator("#aixi-planner").select_option("aiqi")
    page.locator("#aixi-environment").select_option("tictactoe")
    page.locator("#aixi-algorithm").select_option("fac-ctw")
    page.locator("#aixi-step-chunk").fill("2")
    page.locator("#aixi-learn-cycles").fill("3")
    page.locator("#aixi-eval-cycles").fill("2")
    page.locator("#aixi-ct-depth").fill("8")
    page.locator("#aixi-discount-gamma").fill("0.99")
    page.get_by_role("button", name="Start / Reconfigure").click()

    page.wait_for_function(
        "() => document.querySelector('#aixi-error')?.classList.contains('hidden')",
        timeout=30_000,
    )
    progress_text = wait_for_nonempty_text(page, "#aixi-progress-numbers")
    assert "0 / 5 cycles" in progress_text

    page.get_by_role("button", name="Step Chunk").click()
    page.wait_for_function(
        """() => {
            const text = document.querySelector('#aixi-progress-numbers')?.textContent || '';
            return text.includes('2 / 5 cycles');
        }""",
        timeout=60_000,
    )
    assert page.locator(".aixi-trace-row").count() >= 1
    assert page.locator("[data-ttt-role='decision']").count() == 1
    assert page.locator("[data-ttt-role='outcome']").count() == 1
    board_text = page.locator("#aixi-board").inner_text().lower()
    assert "action target:" in board_text
    assert "decision board" in board_text

    page.locator("#aixi-run").click()
    page.wait_for_function(
        """() => {
            const phase = document.querySelector('#aixi-phase')?.textContent?.trim() || '';
            const text = document.querySelector('#aixi-progress-numbers')?.textContent || '';
            return phase === 'Done' && text.includes('5 / 5 cycles');
        }""",
        timeout=120_000,
    )
    assert page.locator(".aixi-chart-svg").count() == 1
    assert page.locator("#aixi-playback-slider").input_value() == "5"

    page.locator(".aixi-trace-row").first.click()
    assert "Cycle:" in page.locator("#aixi-step-details").inner_text()

    page.locator("#aixi-planner").select_option("mc-aixi")
    page.locator("#aixi-environment").select_option("coin-flip")
    page.locator("#aixi-algorithm").select_option("mamba")
    page.locator("#aixi-step-chunk").fill("1")
    page.locator("#aixi-learn-cycles").fill("1")
    page.locator("#aixi-eval-cycles").fill("1")
    page.locator("#aixi-ct-depth").fill("4")
    page.locator("#aixi-agent-horizon").fill("2")
    page.locator("#aixi-num-simulations").fill("4")
    page.locator("#aixi-exploration-ratio").fill("1.0")
    page.locator("#aixi-discount-gamma").fill("1.0")
    page.get_by_role("button", name="Start / Reconfigure").click()
    page.locator("#aixi-run").click()

    page.wait_for_function(
        """() => {
            const phase = document.querySelector('#aixi-phase')?.textContent?.trim() || '';
            const text = document.querySelector('#aixi-progress-numbers')?.textContent || '';
            return phase === 'Done' && text.includes('2 / 2 cycles');
        }""",
        timeout=120_000,
    )
    assert page.locator("#aixi-error").is_hidden()


def test_workspace_aixi_runner_reuses_shared_mixture_builder(
    workspace_page: tuple[Page, list[str]],
) -> None:
    page, _errors = workspace_page

    page.get_by_role("button", name="Primitive Runner").click()
    page.locator("#rateBackend").select_option("mixture")
    page.locator("#mixture-panel .mixture-kind-select").select_option("switching")
    assert "switch rate" in page.locator("#mixture-panel .mixture-config-grid").inner_text().lower()
    page.locator("#mixture-panel .mx-name").first.fill("shared_rosa")
    page.locator("#mixture-panel .mx-name").nth(1).fill("shared_ctw")

    page.get_by_role("button", name="AIXI Runner").click()
    page.locator("#aixi-planner").select_option("aiqi")

    aiqi_algorithms = page.locator("#aixi-algorithm option").evaluate_all(
        "(nodes) => nodes.map((node) => node.value)"
    )
    assert "mixture" in aiqi_algorithms

    page.locator("#aixi-algorithm").select_option("mixture")
    page.wait_for_function(
        "() => !document.querySelector('#aixi-mixture-panel')?.classList.contains('hidden')",
        timeout=30_000,
    )
    mixture_kinds = page.locator("#aixi-mixture-panel .mixture-kind-select option").evaluate_all(
        "(nodes) => nodes.map((node) => node.value)"
    )
    assert "convex" in mixture_kinds
    assert page.locator("#aixi-mixture-panel .mixture-kind-select").input_value() == "switching"
    assert "switch rate" in page.locator("#aixi-mixture-panel .mixture-config-grid").inner_text().lower()
    assert page.locator("#aixi-mixture-panel .mx-name").first.input_value() == "shared_rosa"
    assert page.locator("#aixi-mixture-panel .mx-name").nth(1).input_value() == "shared_ctw"

    page.locator("#aixi-environment").select_option("coin-flip")
    page.locator("#aixi-step-chunk").fill("1")
    page.locator("#aixi-learn-cycles").fill("1")
    page.locator("#aixi-eval-cycles").fill("1")
    page.locator("#aixi-ct-depth").fill("6")
    page.locator("#aixi-discount-gamma").fill("0.99")
    page.get_by_role("button", name="Start / Reconfigure").click()
    page.locator("#aixi-run").click()

    page.wait_for_function(
        """() => {
            const phase = document.querySelector('#aixi-phase')?.textContent?.trim() || '';
            const text = document.querySelector('#aixi-progress-numbers')?.textContent || '';
            return phase === 'Done' && text.includes('2 / 2 cycles');
        }""",
        timeout=120_000,
    )
    assert page.locator("#aixi-error").is_hidden()
    assert "Mixture kind:" in page.locator("#aixi-summary").inner_text()

    page.locator("#aixi-planner").select_option("mc-aixi")
    mc_aixi_algorithms = page.locator("#aixi-algorithm option").evaluate_all(
        "(nodes) => nodes.map((node) => node.value)"
    )
    assert "mixture" in mc_aixi_algorithms

    page.locator("#aixi-algorithm").select_option("mixture")
    page.wait_for_function(
        "() => !document.querySelector('#aixi-mixture-panel')?.classList.contains('hidden')",
        timeout=30_000,
    )
    page.locator("#aixi-mixture-panel .mixture-kind-select").select_option("convex")
    page.locator("#aixi-mixture-panel .mixture-alpha-input").fill("1.25")
    page.locator("#aixi-environment").select_option("coin-flip")
    page.locator("#aixi-step-chunk").fill("1")
    page.locator("#aixi-learn-cycles").fill("1")
    page.locator("#aixi-eval-cycles").fill("1")
    page.locator("#aixi-ct-depth").fill("6")
    page.locator("#aixi-agent-horizon").fill("2")
    page.locator("#aixi-num-simulations").fill("4")
    page.locator("#aixi-exploration-ratio").fill("1.0")
    page.locator("#aixi-discount-gamma").fill("1.0")
    page.get_by_role("button", name="Start / Reconfigure").click()
    page.locator("#aixi-run").click()

    page.wait_for_function(
        """() => {
            const phase = document.querySelector('#aixi-phase')?.textContent?.trim() || '';
            const text = document.querySelector('#aixi-progress-numbers')?.textContent || '';
            return phase === 'Done' && text.includes('2 / 2 cycles');
        }""",
        timeout=120_000,
    )
    assert page.locator("#aixi-error").is_hidden()
    assert "Convex" in page.locator("#aixi-summary").inner_text()
