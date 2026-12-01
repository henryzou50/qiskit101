"""Re-execute the workshop notebooks in place so their saved outputs are current.

Run from the repo root with the virtual environment active:

    python scripts/execute_notebooks.py            # all three notebooks
    python scripts/execute_notebooks.py 02 03      # just some of them

Notebooks 02 and 03 run in their default mode (load the precomputed
ibm_pittsburgh results from data/), so this needs no IBM Quantum account.
The kernel is always the Python running this script, whatever your
global Jupyter "python3" kernel points to.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
import time
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
NOTEBOOKS = {
    "01": REPO / "notebooks" / "01_qiskit_101.ipynb",
    "02": REPO / "notebooks" / "02_sqd_tutorial.ipynb",
    "03": REPO / "notebooks" / "03_skqd_tutorial.ipynb",
}
NEEDS_DATA = {"02": "sqd", "03": "skqd"}


def main(argv: list[str]) -> int:
    selected = argv or list(NOTEBOOKS)

    # Refuse to run 02/03 without the saved hardware data (their default mode needs it).
    for key in selected:
        if key in NEEDS_DATA:
            exp = NEEDS_DATA[key]
            if not list((REPO / "data").glob(f"{exp}_*_metadata.json")):
                print(f"!! data/{exp}_*_metadata.json not found. Run "
                      f"`python scripts/hardware_jobs.py retrieve` first (or skip notebook {key}).")
                return 1

    # Point a temporary "python3" kernelspec at this interpreter.
    tmp = Path(tempfile.mkdtemp())
    (tmp / "kernels" / "python3").mkdir(parents=True)
    (tmp / "kernels" / "python3" / "kernel.json").write_text(json.dumps({
        "argv": [sys.executable, "-m", "ipykernel_launcher", "-f", "{connection_file}"],
        "display_name": "Python 3", "language": "python",
    }))
    os.environ["JUPYTER_PATH"] = str(tmp) + os.pathsep + os.environ.get("JUPYTER_PATH", "")
    os.environ.setdefault("MPLBACKEND", "module://matplotlib_inline.backend_inline")

    import nbformat
    from nbclient import NotebookClient

    for key in selected:
        path = NOTEBOOKS[key]
        print(f"Executing {path.relative_to(REPO)} ...", flush=True)
        nb = nbformat.read(path, as_version=4)
        start = time.perf_counter()
        NotebookClient(
            nb, kernel_name="python3", timeout=3600, record_timing=False,
            resources={"metadata": {"path": str(path.parent)}},
        ).execute()
        nbformat.write(nb, path)
        print(f"   done in {time.perf_counter() - start:.0f} s")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
