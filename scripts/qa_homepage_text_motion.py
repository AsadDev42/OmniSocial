"""Compatibility entry point: decorative motion is retired; verify functional onboarding instead."""
from pathlib import Path
from runpy import run_path

if __name__ == "__main__":
    run_path(str(Path(__file__).with_name("qa_website_onboarding.py")), run_name="__main__")
