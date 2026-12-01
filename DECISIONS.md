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

### 02:25 — Stand-in data for testing (NOT committed)
- Because the hardware jobs couldn't run, I tested the entire "load saved results" path with **synthetic stand-in data** in the session scratchpad: same file formats, and real FakePittsburgh-transpiled circuits in the qpy files.
  **No stand-in data or stand-in outputs were committed.** The hardware sections of notebooks 02/03 are committed **un-executed** (empty outputs) until real data exists.
- `scripts/hardware_jobs.py submit --dry-run` transpiles both experiments against `FakePittsburgh`:
  SQD = 1 circuit, 57 physical qubits, depth 553, **1,858 two-qubit gates** (same count as the upstream ibm_kingston run).
  SKQD = 8 circuits on ~40 qubits, from 28 up to **5,124** two-qubit gates (depth 36 → 2,843).

### 02:30 — Data format
- Per experiment: `<exp>_ibm_pittsburgh_{metadata.json, bitstrings.npz, counts.json.gz, isa_circuits.qpy.gz}` + `job_ids.json`.
  `.npz` = every shot, packed bits (lossless, ~0.65 MB for SQD's 100k × 52 bits); counts as gzipped JSON for humans. Plain JSON counts for SQD would be ~6 MB.
- QPY is gzipped: the raw SKQD file is 8.2 MB, gzipped 0.5 MB.
- Job tags for our precomputed runs: `["qiskit101", "mrs-fall-2026", ...]`, not the tutorials' `TUT_SQD`/`TUT_SKQD` (those track docs-tutorial usage). The notebooks keep the upstream tags for attendees who run on hardware themselves.
- `seed_transpiler=2026` for the precomputed runs, so the layout is reproducible. The upstream tutorial doesn't seed.
- `retrieve` auto-writes the results table (date, job ID, shots, qubits, 2Q gates) into `README.md` and `data/README.md` between `HW-RESULTS` markers.

### 02:40 — SQD post-processing is too slow at tutorial defaults → laptop-friendly default
Timings on this M2 Max (12 cores, 64 GB), 5 configuration-recovery iterations, 100k shots:

| max_dim | total time | peak RAM |
|---|---|---|
| 1000 (tutorial) | **746 s (~12.5 min)** (partly contended with another job) | 1.2 GB |
| 400 | 147 s | 0.53 GB |
| 300 | ~109 s (measured inside the notebook) | ~0.5 GB |
| 250 | 101 s | 0.41 GB |

- Typical attendee laptops and free Colab are probably 2–5× slower, so the tutorial default could take 25–60 min there. **Notebook 02 defaults to `LAPTOP_FRIENDLY = True` → `max_dim = 300`.** Setting it to `False` restores the tutorial's `max_dim = 1000`. Both the notebook and the README state this.
- There's a floor of ~18–20 s per iteration that doesn't shrink with max_dim (batch setup over 100k bitstrings + integrals for 26 orbitals), so going below ~250 buys little.
- Expect a somewhat higher energy error than the tutorial at max_dim=300. Upstream's published ibm_kingston run reached 14.7 mHa at max_dim=1000; **check the real number in the morning** and make sure the "how to read these results" text in notebook 02 still fits.
- SKQD post-processing is small (max_dim=200, ~13–19k determinants): the whole notebook 03 runs in ~2 min. Tutorial defaults kept.

### 02:45 — Notebook adaptations (02 and 03)
- Copied from upstream origin/main; MDX-only syntax removed (front matter, `{/* cspell */}`, `<Admonition>`); docs-relative links (`/docs/...`) made absolute (`https://quantum.cloud.ibm.com/docs/en/...`). Images link to IBM's public copies (`https://quantum.cloud.ibm.com/docs/images/...`), which keeps the repo light and renders on GitHub.
- The upstream single giant hardware cell is **split into Steps 1–4**, with the (a)/(b) toggle (`RUN_ON_HARDWARE`, default False) and `BACKEND_NAME` (default None → least busy, as upstream).
- In mode (b), Step 2 still builds and transpiles the ansatz, against `FakePittsburgh`, so attendees see the transpilation. The stats of the circuit that *actually ran* are printed from the saved metadata.
- Added: 🟢 beginner boxes, a high-level circuit drawing, top-5 bitstrings, a gate map of the qubits used on ibm_pittsburgh, electron-count histograms (SQD), valid-fraction-per-Krylov-circuit bar chart (SKQD), a timing print, and adaptive y-limits on the energy-error plots (upstream hard-codes 1e-3..1e-1, which could clip the reduced-max_dim results). Every change is marked "workshop change" or "Added for this workshop".
- Colab: the first cell installs pinned packages only when running in Colab, and for 02/03 it `git clone`s the repo for `data/`. **This only works once the repo is public** (it's currently PRIVATE).

### 02:50 — Notebook 01
- Uses `StatevectorSampler` / `StatevectorEstimator` (no Aer needed) for the basics, then `SamplerV2(mode=FakePittsburgh())` (Aer-backed local testing mode) for the Qiskit-patterns + noise section. Runs in ~8 s; no account needed.
- Exercise 3 originally suggested a 20-qubit GHZ on the noisy simulator. That took **310 s**, so it's now 10 → 14 qubits (10 qubits took 2.4 s), with a note on why noisy simulation gets slow.
- Solutions are in `<details>` blocks (collapsible in Jupyter, JupyterLab, VS Code, and GitHub).

### 02:55 — Environment execution note
- Your user-level Jupyter `python3` kernelspec (`~/Library/Jupyter/kernels/python3`) points at a different Python. I did **not** modify it. Notebooks keep the portable `python3` kernel name; `scripts/execute_notebooks.py` points a temporary kernelspec at the current interpreter, so it always uses the repo venv.

### 03:10 — Slides (slides/qiskit_101.pptx)
- 17 slides, about 30 min, with speaker notes on every slide. Built with pptxgenjs from `scripts/build_slides.js`; figures come from `scripts/export_slide_images.py`, which runs the same code and seeds as notebook 01. Numbers quoted on slides (98.0%, 17 bitstrings, depth 6→16, H counts) are read from `slides/images/stats.json`, so they can't drift from the figures.
- Fonts: Cambria headings and Calibri body; code in Consolas. Calibri, Cambria, and Consolas lack ⟨ ⟩ and ∝, so those characters are set in **Cambria Math** automatically (`mathify` in the builder) instead of relying on font fallback.
- **Rendering for visual QA was a workaround.** LibreOffice isn't installed. Driving your PowerPoint via AppleScript was blocked by the permission classifier (one step would have closed every open presentation), and running a downloaded LibreOffice disk image was also blocked. So I wrote an approximate renderer (python-pptx + PIL, using the real Office font files from PowerPoint.app and real word wrapping) and checked every slide image. It caught and I fixed: 3 titles wrapping to two lines, 2 wrapping takeaway bars, a filename wider than its column, closing-slide overflow, and a broken chart (next item).
  **Please flip through the deck once in PowerPoint**; my renderer approximates line spacing and bullet indents.
- ⚠️ **PowerPoint may have a dialog open.** My first export attempt launched PowerPoint; a later "quit" was refused ("User canceled"), so a dialog (probably a file-access prompt for a `probe.pptx` in the scratchpad) may still be showing. It's safe to dismiss/cancel it. No presentations of yours were touched.
- Bug found via the slides: seeding `StatevectorSampler(seed=42)` with an int re-seeds every `run()`, so re-running the H cell always gave identical counts (bad for a "measurement is random" lesson), and the 20-repeat shot-noise chart collapsed to one dot per shot count. Notebook 01 and the image script now use `seed=np.random.default_rng(42)`: reproducible top to bottom, but random on re-runs.
- The repo URL QR code on slide 3 points to github.com/henryzou50/qiskit101 (works only once the repo is public).
