# DECISIONS.md

_Running log of judgment calls made while building this repo overnight (Dec 1, 2026). Summary goes at the top when finished._

## Log

### 02:15 — Hardware jobs could NOT be submitted (expired API key)
- Both saved accounts (`default-ibm-cloud`, `default-ibm-quantum-platform`) fail with
  `InvalidAccountError: Unable to retrieve instances` → underlying IAM error: **"Provided API key has expired."**
- Per instructions: logged here, built everything else, and left ready-to-run scripts (see summary for the exact morning commands).

### 02:15 — Upstream tutorial source
- The local `~/Documents/GitHub/documentation` checkout is on branch `contribute-tutorials` (Oct 22). I did **not** touch it.
  Fetched `origin/main` (commit `4f1bd5c1025a`) and copied the two tutorials from there with `git show`:
  - SQD last changed upstream Nov 10, 2026 (`d95ff2f2ce8`); the trim-SQD (`TrimPolicy`) version.
  - SKQD last changed upstream Nov 6, 2026 (`ec4066343f6`).

### 02:20 — Dependency pins / platform checks
- Matched the docs repo's own notebook-test pins (`scripts/nb-tester/requirements.txt` on origin/main): qiskit 2.6.x, qiskit-ibm-runtime 0.52.x, qiskit-aer 0.18.x, qiskit-addon-sqd 0.14.x, ffsim 0.0.86, scipy 1.17.x.
- **pyscf pinned to 2.15.0, not 2.15.1**: 2.15.1 has no macOS arm64 (Apple Silicon) wheel on PyPI and fails to build from source here. 2.15.0 has wheels for macOS arm64 + x86_64, Linux x86_64 + aarch64, and Windows amd64.
- **Windows finding (contradicts the original assumption):** both pyscf 2.15.0 and ffsim 0.0.86 now publish native `win_amd64` wheels on PyPI. (The docs repo still excludes them on win32 in its own requirements file, but that looks stale.) I could not test on a real Windows machine, so SETUP.md offers native Windows as "should work, untested", with WSL and Google Colab as fallbacks.
- **Intel Macs:** ffsim 0.0.86 has **no** macOS x86_64 wheel → pip would try a Rust source build. SETUP.md sends Intel-Mac users to Colab (or a Rust toolchain if they insist).
- Used Python 3.12 for the venv (3.14 is the system default here but is too new for some scientific wheels to be a safe recommendation).
