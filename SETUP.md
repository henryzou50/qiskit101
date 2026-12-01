# Setting up your environment

Please try this **before the session** if you can. It takes about 10 minutes, mostly waiting for downloads.
If anything goes wrong, use **Option C (Google Colab)**: nothing to install, and it works on any computer with a browser.

## Which option should I use?

| Your computer | Notebook 01 (Qiskit 101) | Notebooks 02–03 (SQD, SKQD) |
|---|---|---|
| **Mac with Apple Silicon** (M1/M2/M3/M4) | ✅ Option A | ✅ Option A |
| **Mac with Intel chip** | ✅ Option A | ⚠️ Use **Option C (Colab)**. `ffsim` has no Intel-Mac build. |
| **Windows** (most laptops, x64/AMD64) | ✅ Option A | ✅ Option A (if anything fails, use B or C) |
| **Windows on ARM** (Snapdragon / Surface Pro X) | ⚠️ Option C | ⚠️ Option C |
| **Linux** | ✅ Option A | ✅ Option A |
| Locked-down work laptop / no admin rights | Option C | Option C |

_Not sure which Mac you have?  → Apple menu → **About This Mac**. "Chip: Apple M…" means Apple Silicon; "Processor: Intel…" means Intel._

> **A note on Windows:** the chemistry packages used in notebooks 02–03 (`pyscf` and `ffsim`) did not install on Windows in the past.
> As of the pinned versions here, both publish ready-made Windows packages, and pip resolves **every** dependency as a pre-built package on 64-bit Windows with Python 3.11–3.13.
> We have not had a chance to test this on many Windows laptops, though. If `pip install` fails for you, switch to **Option B (WSL)** or **Option C (Colab)** rather than debugging it during the session.

---

## Option A: Install on your laptop

You need **Python 3.11, 3.12, or 3.13**. We recommend **3.12**. (Python 3.14 is too new for some of these packages.)

### A1. Install Python

<details open>
<summary><b>macOS</b></summary>

1. Check whether you already have a suitable version: open **Terminal** and run
   ```bash
   python3.12 --version
   ```
   If that prints `Python 3.12.x`, skip to A2.
2. Otherwise, download the **macOS 64-bit universal2 installer** for Python 3.12 from <https://www.python.org/downloads/macos/> and run it.
   (If you use Homebrew, `brew install python@3.12` also works.)
3. Close and reopen Terminal, then check `python3.12 --version` again.
</details>

<details open>
<summary><b>Windows</b></summary>

1. Download the **Windows installer (64-bit)** for Python 3.12 from <https://www.python.org/downloads/windows/>.
   (Or, in PowerShell: `winget install Python.Python.3.12`.)
2. Run the installer. **Tick "Add python.exe to PATH"** on the first screen, then click *Install Now*.
3. Open a new **PowerShell** window and check:
   ```powershell
   py -3.12 --version
   ```
</details>

### A2. Get the workshop files

Either:
- **With git:** `git clone https://github.com/henryzou50/qiskit101.git`, then `cd qiskit101`
- **Without git:** on the [repo page](https://github.com/henryzou50/qiskit101), click **Code → Download ZIP**, unzip it, and open a terminal in the unzipped `qiskit101` folder.

### A3. Create a virtual environment and install the packages

A *virtual environment* is a private folder of Python packages just for this workshop, so nothing clashes with other projects.

<details open>
<summary><b>macOS / Linux</b> (Terminal, inside the <code>qiskit101</code> folder)</summary>

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```
</details>

<details open>
<summary><b>Windows</b> (PowerShell, inside the <code>qiskit101</code> folder)</summary>

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell says *"running scripts is disabled on this system"*, run this once and then try `Activate.ps1` again:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
(Or use **Command Prompt** instead, where the activate command is `.venv\Scripts\activate.bat`.)
</details>

When the environment is active, your prompt starts with `(.venv)`. **Every time you open a new terminal**, re-run the `activate` line before working on the notebooks.

### A4. Verify your install

```bash
python scripts/verify_install.py
```

You should see `OK` next to each package, a small circuit diagram, counts that are roughly half `00` and half `11`, and finally:
```
OK Notebook 01 (Qiskit 101) is ready.
OK Notebooks 02 (SQD) and 03 (SKQD) are ready.
```

### A5. Open the notebooks

**Jupyter (in your browser):**
```bash
jupyter lab
```
A browser tab opens. Double-click `notebooks/` and then `01_qiskit_101.ipynb`.

**VS Code (alternative):**
1. Install [VS Code](https://code.visualstudio.com/) and its **Python** and **Jupyter** extensions.
2. *File → Open Folder…* → choose the `qiskit101` folder.
3. Open `notebooks/01_qiskit_101.ipynb`, click **Select Kernel** (top right) → *Python Environments* → the one in **`.venv`**.

---

## Option B: Windows Subsystem for Linux (WSL)

Use this if Option A fails on Windows. WSL runs a real Linux system inside Windows, and every package here has Linux builds.

1. Open **PowerShell as Administrator** and run:
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```
   Restart when asked. On first launch, Ubuntu asks you to choose a Linux username and password.
2. In the **Ubuntu** terminal:
   ```bash
   sudo apt update && sudo apt install -y python3 python3-venv python3-pip git
   git clone https://github.com/henryzou50/qiskit101.git
   cd qiskit101
   python3 -m venv .venv
   source .venv/bin/activate
   pip install --upgrade pip
   pip install -r requirements.txt
   python scripts/verify_install.py
   ```
   Ubuntu 24.04 ships Python 3.12, which is what we want.
3. Launch Jupyter with `jupyter lab --no-browser`, then copy the `http://localhost:8888/lab?token=...` link it prints into your Windows browser.
   *Or* in VS Code, install the **WSL** extension, run `code .` from the Ubuntu terminal, and select the `.venv` kernel as in A5.

---

## Option C: Google Colab (no install)

All you need is a Google account. Click a badge to open a notebook in Colab:

| Notebook | |
|---|---|
| 01 · Qiskit 101 | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/01_qiskit_101.ipynb) |
| 02 · SQD tutorial | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/02_sqd_tutorial.ipynb) |
| 03 · SKQD tutorial | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/henryzou50/qiskit101/blob/main/notebooks/03_skqd_tutorial.ipynb) |

The **first code cell** of each notebook detects Colab and installs what it needs (about 1–2 minutes).
For notebooks 02–03 it also downloads this repo so the precomputed hardware results are available.
Colab may ask you to **restart the session** after installing; if so, click *Restart*, then continue from the next cell.

> Colab's free machines are fine for these notebooks, but they are slower than most laptops. The SQD post-processing step takes a few minutes there.

---

## Optional: save an IBM Quantum account

> **You do NOT need an account for this workshop.** Every notebook runs on a local simulator or uses precomputed results from the `ibm_pittsburgh` quantum computer.
> An account is only needed if you want to submit jobs to real hardware yourself.

1. Sign up at <https://quantum.cloud.ibm.com/>. The **Open Plan** is free and includes up to 10 minutes of quantum time per month.
2. On the dashboard, create an **API key** and copy it. Also copy your **instance CRN** from the *Instances* page.
3. Save them on your computer **once**, from Python:
   ```python
   from qiskit_ibm_runtime import QiskitRuntimeService

   QiskitRuntimeService.save_account(
       token="PASTE-YOUR-API-KEY",
       instance="PASTE-YOUR-INSTANCE-CRN",
       set_as_default=True,
   )
   ```
   This stores your credentials in `~/.qiskit/qiskit-ibm.json`. After that, `QiskitRuntimeService()` works with no arguments.
4. **Never paste your API key into a notebook you share or commit to git.** API keys can also expire; if you get *"Unable to retrieve instances"*, create a new key and save it again with `overwrite=True`.

Full instructions: [Set up your IBM Cloud account](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-platform/cloud-setup) and [Save your login credentials](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/save-credentials).

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `pip` tries to **build** `pyscf` or `ffsim` from source, then fails | Your Python version or platform has no pre-built package. Use Python 3.12 (`python --version` inside the venv). Intel Mac / Windows-on-ARM → use Colab. |
| `ModuleNotFoundError: No module named 'qiskit'` **inside Jupyter** | The notebook is using the wrong Python. Start `jupyter lab` *from the activated venv*, or in VS Code pick the `.venv` kernel. |
| `python3.12: command not found` (macOS) | Reopen Terminal after installing Python, or use the full path `/usr/local/bin/python3.12`. |
| `py` is not recognized (Windows) | Re-run the Python installer and tick *Add python.exe to PATH*, or use `python` instead of `py -3.12`. |
| Still stuck | Use Option C (Colab) and ask a helper during the break. |
