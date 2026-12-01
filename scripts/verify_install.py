"""Check that your qiskit101 environment is ready.

Run from the repo root (with your virtual environment active):

    python scripts/verify_install.py

It prints package versions, runs a tiny 2-qubit circuit on a local simulator,
and tells you which notebooks you can run.
"""

import importlib
import importlib.metadata
import platform
import sys

OK, BAD = "OK ", "!! "


def version_of(module_name):
    try:
        module = importlib.import_module(module_name)
        try:
            return importlib.metadata.version(module_name.replace("_", "-"))
        except importlib.metadata.PackageNotFoundError:
            return getattr(module, "__version__", "installed")
    except Exception as exc:  # ImportError, or a broken binary
        return None if isinstance(exc, ImportError) else f"BROKEN ({exc.__class__.__name__}: {exc})"


print(f"Python {platform.python_version()} on {platform.system()} {platform.machine()}")
if sys.version_info < (3, 11):
    print(f"{BAD}Python 3.11 or newer is required (3.12 recommended).")

core = ["qiskit", "qiskit_aer", "qiskit_ibm_runtime", "matplotlib"]
sqd = ["qiskit_addon_sqd", "ffsim", "pyscf", "scipy"]
missing_core, missing_sqd = [], []

print("\nCore packages (needed for notebook 01):")
for name in core:
    v = version_of(name)
    print(f"  {OK if v and not str(v).startswith('BROKEN') else BAD}{name:20s} {v or 'NOT INSTALLED'}")
    if not v or str(v).startswith("BROKEN"):
        missing_core.append(name)

print("\nSQD/SKQD packages (needed for notebooks 02 and 03):")
for name in sqd:
    v = version_of(name)
    print(f"  {OK if v and not str(v).startswith('BROKEN') else BAD}{name:20s} {v or 'NOT INSTALLED'}")
    if not v or str(v).startswith("BROKEN"):
        missing_sqd.append(name)

if not missing_core:
    from qiskit import QuantumCircuit
    from qiskit.primitives import StatevectorSampler

    bell = QuantumCircuit(2)
    bell.h(0)
    bell.cx(0, 1)
    bell.measure_all()
    print("\nRunning a tiny Bell-state circuit on a local simulator:")
    print(bell.draw("text"))
    counts = StatevectorSampler(seed=1).run([bell], shots=1000).result()[0].data.meas.get_counts()
    print(f"Counts: {counts}   (expect roughly half '00' and half '11')")

print("\nSummary:")
if missing_core:
    print(f"{BAD}Notebook 01 will NOT run. Missing/broken: {', '.join(missing_core)}")
    print("    -> pip install -r requirements.txt   (or use Google Colab; see SETUP.md)")
else:
    print(f"{OK}Notebook 01 (Qiskit 101) is ready.")
if missing_sqd:
    print(f"{BAD}Notebooks 02/03 will NOT run. Missing/broken: {', '.join(missing_sqd)}")
    print("    -> see SETUP.md (Intel Macs and Windows-on-ARM: use Google Colab)")
else:
    print(f"{OK}Notebooks 02 (SQD) and 03 (SKQD) are ready.")
