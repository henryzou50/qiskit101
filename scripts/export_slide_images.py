"""Export the figures used in slides/qiskit_101.pptx.

Uses the same circuits and seeds as notebooks/01_qiskit_101.ipynb, with larger
fonts for projection. Run from the repo root:

    python scripts/export_slide_images.py
"""

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorEstimator, StatevectorSampler
from qiskit.quantum_info import SparsePauliOp, Statevector
from qiskit.transpiler import generate_preset_pass_manager
from qiskit.visualization import plot_bloch_multivector
from qiskit_ibm_runtime import SamplerV2 as Sampler
from qiskit_ibm_runtime.fake_provider import FakePittsburgh

OUT = Path(__file__).resolve().parent.parent / "slides" / "images"
OUT.mkdir(parents=True, exist_ok=True)

# Deck palette
VIOLET, TEAL, AMBER, INK, GREY = "#4B3FB5", "#00A39A", "#E0A100", "#1E1B2E", "#9A97A8"
plt.rcParams.update({
    "font.size": 15, "axes.titlesize": 17, "axes.labelsize": 15,
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.edgecolor": GREY, "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK,
})
STYLE = {  # circuit drawing style matching the deck
    "displaycolor": {"h": (VIOLET, "#FFFFFF"), "x": (TEAL, "#FFFFFF"), "cx": (TEAL, "#FFFFFF"),
                     "measure": (GREY, "#FFFFFF")},
    "fontsize": 16,
}


def save(fig, name):
    fig.savefig(OUT / name, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("wrote", name)


def bars(counts, name, title, keys=None, color=VIOLET, figsize=(6, 4)):
    keys = keys or sorted(counts)
    fig, ax = plt.subplots(figsize=figsize)
    vals = [counts.get(k, 0) for k in keys]
    b = ax.bar(keys, vals, color=color, width=0.6)
    ax.bar_label(b, padding=3, fontsize=14, color=INK)
    ax.set_ylabel("Counts")
    ax.set_title(title, color=INK)
    ax.set_ylim(0, max(vals) * 1.18)
    save(fig, name)


sampler = StatevectorSampler(seed=np.random.default_rng(42))  # same as notebook 01

# --- 1. Bloch spheres -------------------------------------------------------
fig = plot_bloch_multivector(Statevector.from_label("0"), font_size=18, title="")
save(fig, "bloch_zero.png")
qc_h = QuantumCircuit(1)
qc_h.h(0)
fig = plot_bloch_multivector(Statevector(qc_h), font_size=18, title="")
save(fig, "bloch_plus.png")

# --- 2. First circuit: X then measure ----------------------------------------
qc = QuantumCircuit(1)
qc.x(0)
qc.measure_all()
save(qc.draw("mpl", style=STYLE, scale=1.3), "circuit_x.png")
counts_x = sampler.run([qc], shots=1000).result()[0].data.meas.get_counts()
bars(counts_x, "hist_x.png", "X then measure", keys=["0", "1"], color=TEAL, figsize=(4.5, 4))

# --- 3. Superposition --------------------------------------------------------
qc_h.measure_all()
save(qc_h.draw("mpl", style=STYLE, scale=1.3), "circuit_h.png")
counts_h = sampler.run([qc_h], shots=1000).result()[0].data.meas.get_counts()
bars(counts_h, "hist_h.png", "H then measure (1000 shots)", keys=["0", "1"], figsize=(5.5, 4))

# --- 4. Shot noise -----------------------------------------------------------
shots_list = [10, 100, 1_000, 10_000, 100_000]
rng_sampler = StatevectorSampler(seed=np.random.default_rng(7))
est = {s: [] for s in shots_list}
for s in shots_list:
    for _ in range(20):
        c = rng_sampler.run([qc_h], shots=s).result()[0].data.meas.get_counts()
        est[s].append(c.get("0", 0) / s)
fig, ax = plt.subplots(figsize=(7, 4))
for i, s in enumerate(shots_list):
    ax.scatter([i] * len(est[s]), est[s], color=VIOLET, alpha=0.55, s=40)
ax.axhline(0.5, color=AMBER, linestyle="--", linewidth=2, label="true probability = 0.5")
ax.set_xticks(range(len(shots_list)), [f"{s:,}" for s in shots_list])
ax.set_xlabel("Shots per experiment")
ax.set_ylabel("Estimated P(0)")
ax.set_title("20 repeats at each shot count", color=INK)
ax.legend(frameon=False, loc="lower right")
save(fig, "shot_noise.png")

# --- 5. Bell state -----------------------------------------------------------
bell = QuantumCircuit(2)
bell.h(0)
bell.cx(0, 1)
bell.measure_all()
save(bell.draw("mpl", style=STYLE, scale=1.3), "circuit_bell.png")
counts_bell = sampler.run([bell], shots=1000).result()[0].data.meas.get_counts()
bars(counts_bell, "hist_bell.png", "Bell state (1000 shots)", keys=["00", "01", "10", "11"], figsize=(6, 4))

# --- 6. Estimator ------------------------------------------------------------
bell_nm = QuantumCircuit(2)
bell_nm.h(0)
bell_nm.cx(0, 1)
labels = ["ZZ", "XX", "ZI", "IZ"]
evs = StatevectorEstimator().run([(bell_nm, [SparsePauliOp(l) for l in labels])]).result()[0].data.evs
fig, ax = plt.subplots(figsize=(6, 4))
b = ax.bar([f"⟨{l}⟩" for l in labels], evs, color=[TEAL, TEAL, GREY, GREY], width=0.6)
ax.bar_label(b, labels=[f"{v:+.0f}" for v in evs], padding=3, fontsize=14)
ax.axhline(0, color=INK, linewidth=0.8)
ax.set_ylim(-0.2, 1.25)
ax.set_ylabel("Expectation value")
ax.set_title("Estimator on the Bell state", color=INK)
save(fig, "estimator_bell.png")

# --- 7. Qiskit patterns on a noisy ibm_pittsburgh simulator -----------------
n = 5
ghz = QuantumCircuit(n)
ghz.h(0)
for i in range(n - 1):
    ghz.cx(i, i + 1)
ghz.measure_all()
save(ghz.draw("mpl", style=STYLE, scale=1.1), "circuit_ghz.png")

backend = FakePittsburgh()
isa_ghz = generate_preset_pass_manager(optimization_level=3, backend=backend, seed_transpiler=1).run(ghz)
save(isa_ghz.draw("mpl", idle_wires=False, fold=-1, scale=0.9), "circuit_ghz_isa.png")

noisy = Sampler(mode=backend)
noisy.options.simulator.seed_simulator = 7
noisy_counts = noisy.run([isa_ghz], shots=4000).result()[0].data.meas.get_counts()
top = sorted(noisy_counts.items(), key=lambda kv: -kv[1])
good = {"0" * n, "1" * n}
keys = [k for k, _ in top[:8]]
fig, ax = plt.subplots(figsize=(8, 4))
vals = [noisy_counts[k] for k in keys]
b = ax.bar(keys, vals, color=[VIOLET if k in good else AMBER for k in keys], width=0.6)
ax.bar_label(b, padding=3, fontsize=12)
ax.set_ylim(0, max(vals) * 1.18)
ax.set_ylabel("Counts")
ax.tick_params(axis="x", rotation=45)
frac = sum(v for k, v in noisy_counts.items() if k in good) / 4000
ax.set_title(f"5-qubit GHZ, noisy ibm_pittsburgh simulator: {frac:.1%} ideal outcomes", color=INK)
save(fig, "hist_ghz_noisy.png")
print(f"noisy GHZ good fraction = {frac:.3f}, distinct bitstrings = {len(noisy_counts)}")

# Numbers quoted on the slides (read by scripts/build_slides.js)
import json

(OUT / "stats.json").write_text(json.dumps({
    "ghz_good_fraction": frac, "ghz_distinct": len(noisy_counts), "ghz_shots": 4000,
    "ghz_depth_before": ghz.depth(), "ghz_depth_after": isa_ghz.depth(),
    "h_counts": counts_h, "bell_counts": counts_bell,
}, indent=2))
