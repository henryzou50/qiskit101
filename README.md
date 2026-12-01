# Qiskit 101 + Sample-based Quantum Diagonalization (SQD)

**Hands-on session · MRS Fall Meeting 2026 · Symposium: _Quantum Computing for Materials Science: Near- and Medium-Term Applications_**
**Tuesday, December 1, 2026 · 3:50–5:30 pm**

Welcome! This repo has everything for the hands-on session: setup instructions, three Jupyter notebooks, and the slides.
It's written for **students and materials scientists who have never used Qiskit or done any quantum computing**. If you know some Python, you're ready.

## Agenda

| Time | Part | Material |
|---|---|---|
| 3:50–4:20 pm | **Qiskit 101**: get set up; qubits, superposition, measurement, entanglement; running circuits; primitives; the Qiskit patterns workflow | [`notebooks/01_qiskit_101.ipynb`](notebooks/01_qiskit_101.ipynb) · [`slides/qiskit_101.pptx`](slides/qiskit_101.pptx) |
| 4:20–4:30 pm | Break (and setup help) | |
| 4:30–5:30 pm | **SQD tutorial walkthrough**: estimate the ground-state energy of N₂ using real samples from the `ibm_pittsburgh` quantum computer | [`notebooks/02_sqd_tutorial.ipynb`](notebooks/02_sqd_tutorial.ipynb) |
| Finished early? | 🚀 **SKQD (advanced follow-up)**: sample-based *Krylov* quantum diagonalization of the single-impurity Anderson model | [`notebooks/03_skqd_tutorial.ipynb`](notebooks/03_skqd_tutorial.ipynb) |

## Quick start

1. **Set up Python and install the packages** by following **[SETUP.md](SETUP.md)** (macOS, Windows, WSL, or Google Colab). It takes about 10 minutes.
2. Check your install:
   ```bash
   python scripts/verify_install.py
   ```
3. Start Jupyter (`jupyter lab`) or VS Code, and open `notebooks/01_qiskit_101.ipynb`.

**No install? No problem.** Open the notebooks in Google Colab:
[![01 in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/01_qiskit_101.ipynb) Qiskit 101 ·
[![02 in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/02_sqd_tutorial.ipynb) SQD ·
[![03 in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/03_skqd_tutorial.ipynb) SKQD

> **Windows and Intel-Mac users, please read.**
> The SQD/SKQD notebooks need two chemistry packages, `pyscf` and `ffsim`, which historically did not install on Windows.
> With the versions pinned in `requirements.txt`, both now provide ready-made Windows packages, so a normal install *should* work on 64-bit Windows. We have only been able to verify this by checking that pip finds pre-built packages for every dependency, not on real Windows laptops.
> If the install fails, use **WSL** or **Google Colab** (both are explained in [SETUP.md](SETUP.md)).
> **Intel Macs** and **Windows-on-ARM** laptops can run notebook 01 normally but should use **Colab** for notebooks 02–03, because `ffsim` isn't available for them.

**You do not need an IBM Quantum account.** Notebook 01 runs entirely on your laptop. Notebooks 02–03 load precomputed results from real quantum hardware (next section).

## Repo layout

```text
qiskit101/
├── README.md                  ← you are here
├── SETUP.md                   ← step-by-step install for macOS / Windows / WSL / Colab, plus optional IBM account setup
├── requirements.txt           ← pinned, tested package versions
├── notebooks/
│   ├── 01_qiskit_101.ipynb    ← beginner intro: qubits → entanglement → primitives → Qiskit patterns (~30 min, no account)
│   ├── 02_sqd_tutorial.ipynb  ← SQD tutorial for N₂ with precomputed ibm_pittsburgh results (main session)
│   └── 03_skqd_tutorial.ipynb ← SKQD tutorial for the Anderson impurity model (advanced follow-up)
├── slides/
│   ├── qiskit_101.pptx        ← slides for the Qiskit 101 part, with speaker notes
│   └── images/                ← figures exported from notebook 01, used in the slides
├── data/                      ← precomputed ibm_pittsburgh hardware results + metadata (see data/README.md)
├── scripts/
│   ├── verify_install.py      ← prints package versions and runs a tiny circuit
│   ├── hardware_jobs.py       ← (instructor) submits/retrieves the hardware runs that fill data/
│   ├── tutorial_circuits.py   ← (instructor) circuit construction shared with hardware_jobs.py
│   ├── execute_notebooks.py   ← (instructor) re-runs all notebooks so the saved outputs are up to date
│   ├── export_slide_images.py ← (instructor) regenerates the slide figures from notebook 01's code
│   └── build_slides.js        ← (instructor) regenerates the slide deck (needs Node + pptxgenjs)
└── DECISIONS.md               ← build log: choices, workarounds, and open items
```

## Precomputed results from `ibm_pittsburgh`

Running the large examples in notebooks 02 and 03 needs a real quantum computer, an IBM Quantum account, and possibly a long wait in the job queue.
So we ran them in advance on **`ibm_pittsburgh`**, a 156-qubit IBM Quantum **Heron** processor, using exactly the circuits and shot counts of the original tutorials. The results are saved in [`data/`](data/):

<!-- HW-RESULTS-START (auto-generated by scripts/hardware_jobs.py retrieve) -->
| Experiment | Backend | Date run (UTC) | Job ID | Shots | Physical qubits | Two-qubit gates |
|---|---|---|---|---|---|---|
| SQD (N₂, notebook 02) | `ibm_pittsburgh` | 2026-12-01 | `dc7f1pts2omc738ji630` | 100,000 | 57 | 1,858 |
| SKQD (Anderson model, notebook 03) | `ibm_pittsburgh` | 2026-12-01 | `dc7f1qqnj2vs73docn00` | 8 × 500 | 41 | 28–5,124 |
<!-- HW-RESULTS-END -->

- **What's saved:** every measured bitstring (all shots), a human-readable counts file, the exact transpiled circuits, and a metadata JSON with the backend, date, job ID, shots, qubit count, circuit depth, and two-qubit gate count. See [`data/README.md`](data/README.md) for the file formats.
- **How to use them:** nothing to do. Both notebooks load these results **by default** (`RUN_ON_HARDWARE = False`). Anyone can see real hardware results without an account and without waiting for a job.
- **Want to run it yourself?** Set `RUN_ON_HARDWARE = True` near the top of the notebook (needs a saved account; see [SETUP.md](SETUP.md#optional-save-an-ibm-quantum-account)). Your results will differ a little from ours: hardware noise changes from day to day, and so does the transpiler's choice of qubits.

## Original tutorials

Notebooks 02 and 03 are adapted copies of these official IBM Quantum tutorials. All credit for the content goes to their authors.

- **Sample-based quantum diagonalization of a chemistry Hamiltonian**
  <https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-quantum-diagonalization>
  (source: [`Qiskit/documentation/docs/tutorials/sample-based-quantum-diagonalization.ipynb`](https://github.com/Qiskit/documentation/blob/main/docs/tutorials/sample-based-quantum-diagonalization.ipynb))
- **Sample-based Krylov quantum diagonalization of a fermionic lattice model**
  <https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-krylov-quantum-diagonalization>
  (source: [`Qiskit/documentation/docs/tutorials/sample-based-krylov-quantum-diagonalization.ipynb`](https://github.com/Qiskit/documentation/blob/main/docs/tutorials/sample-based-krylov-quantum-diagonalization.ipynb))

What we changed: beginner explanations, the run-on-hardware vs. load-saved-results switch, a laptop-friendly post-processing setting in the SQD notebook, splitting the large hardware cell into steps, and a few extra plots. Each change is marked in the notebooks.

## Keep learning

- **[IBM Quantum Learning](https://quantum.cloud.ibm.com/learning/en)**: free courses. Good next steps:
  - [Basics of quantum information](https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information)
  - [Quantum diagonalization algorithms](https://quantum.cloud.ibm.com/learning/en/courses/quantum-diagonalization-algorithms) (the theory behind SQD and SKQD)
- **[Qiskit documentation](https://quantum.cloud.ibm.com/docs/en/guides)**, including [Introduction to Qiskit patterns](https://quantum.cloud.ibm.com/docs/en/guides/intro-to-patterns)
- **[IBM Quantum tutorials](https://quantum.cloud.ibm.com/docs/en/tutorials)**: more end-to-end examples
- **[SQD addon documentation](https://quantum.cloud.ibm.com/docs/en/addons/qiskit-addon-sqd)** and **[ffsim](https://qiskit-community.github.io/ffsim/)**
- Papers: [SQD on a quantum-centric supercomputer (Science Advances, 2025)](https://www.science.org/doi/10.1126/sciadv.adu9991) · [Sample-based Krylov quantum diagonalization (arXiv:2501.09702)](https://arxiv.org/abs/2501.09702)
