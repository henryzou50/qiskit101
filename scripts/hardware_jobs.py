"""Submit, monitor, and retrieve the precomputed hardware runs for the SQD and
SKQD notebooks.

Usage (from the repo root, with the virtual environment active):

    python scripts/hardware_jobs.py submit      # build, transpile, submit; saves data/job_ids.json
    python scripts/hardware_jobs.py status      # check on the jobs listed in data/job_ids.json
    python scripts/hardware_jobs.py retrieve    # once DONE: save bitstrings + metadata into data/
    python scripts/hardware_jobs.py retrieve --wait   # poll every 2 min until DONE, then save

Options:
    --backend NAME        default: ibm_pittsburgh
    --account NAME        name of a saved QiskitRuntimeService account (default: your default account)
    --only sqd|skqd       submit/retrieve just one experiment
    --dry-run             (submit only) transpile against FakePittsburgh and print circuit
                          statistics; no account needed and nothing is submitted.

Shot counts and circuits are the tutorial defaults (SQD: 100,000 shots of one
circuit; SKQD: 500 shots each of 8 circuits). Exactly one job per experiment
is submitted.
"""

from __future__ import annotations

import argparse
import datetime as dt
import gzip
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tutorial_circuits as tc  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
DATA = REPO / "data"
JOB_IDS = DATA / "job_ids.json"
SEED_TRANSPILER = 2026  # fixed so the precomputed layout is reproducible

EXPERIMENTS = {
    "sqd": dict(shots=tc.SQD_SHOTS, tags=["qiskit101", "mrs-fall-2026", "sqd"]),
    "skqd": dict(shots=tc.SKQD_SHOTS, tags=["qiskit101", "mrs-fall-2026", "skqd"]),
}


def now_utc() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def load_job_ids() -> dict:
    return json.loads(JOB_IDS.read_text()) if JOB_IDS.exists() else {}


def save_job_ids(job_ids: dict) -> None:
    DATA.mkdir(exist_ok=True)
    JOB_IDS.write_text(json.dumps(job_ids, indent=2) + "\n")


def get_service(account: str | None):
    from qiskit_ibm_runtime import QiskitRuntimeService

    return QiskitRuntimeService(name=account) if account else QiskitRuntimeService()


def build(exp: str, backend):
    """Return (list_of_isa_circuits, stats_list) for an experiment."""
    if exp == "sqd":
        isa, _, _ = tc.sqd_isa_circuit(backend, seed_transpiler=SEED_TRANSPILER)
        isa_list = [isa]
    else:
        isa_list, _ = tc.skqd_isa_circuits(backend, seed_transpiler=SEED_TRANSPILER)
    return isa_list, [tc.circuit_stats(c) for c in isa_list]


def prefix(exp: str, backend_name: str) -> Path:
    return DATA / f"{exp}_{backend_name}"


# ---------------------------------------------------------------------------
def cmd_submit(args):
    from qiskit import qpy

    exps = [args.only] if args.only else list(EXPERIMENTS)

    if args.dry_run:
        from qiskit_ibm_runtime.fake_provider import FakePittsburgh

        backend = FakePittsburgh()
        print(f"[dry run] transpiling against {backend.name} (nothing is submitted)")
        for exp in exps:
            _, stats = build(exp, backend)
            for i, s in enumerate(stats):
                print(f"  {exp}[{i}]: depth={s['depth']} 2q={s['two_qubit_gate_count']} "
                      f"2q_depth={s['two_qubit_depth']} qubits={s['num_physical_qubits_used']}")
        return

    from qiskit_ibm_runtime import SamplerV2 as Sampler

    service = get_service(args.account)
    backend = service.backend(args.backend)
    status = backend.status()
    print(f"Backend {backend.name}: operational={status.operational}, "
          f"pending_jobs={status.pending_jobs}")

    job_ids = load_job_ids()
    for exp in exps:
        if exp in job_ids and job_ids[exp].get("backend") == backend.name and not args.force:
            print(f"{exp}: already submitted as {job_ids[exp]['job_id']} "
                  f"(use --force to submit again). Skipping.")
            continue
        print(f"{exp}: building and transpiling circuits ...")
        isa_list, stats = build(exp, backend)
        DATA.mkdir(exist_ok=True)
        # Save the exact transpiled circuits (gzipped QPY) so the notebooks can show them.
        with gzip.open(f"{prefix(exp, backend.name)}_isa_circuits.qpy.gz", "wb") as f:
            qpy.dump(isa_list, f)

        sampler = Sampler(mode=backend)
        sampler.options.environment.job_tags = EXPERIMENTS[exp]["tags"]
        job = sampler.run(isa_list, shots=EXPERIMENTS[exp]["shots"])

        # Save the job ID immediately, before doing anything else.
        job_ids[exp] = {
            "job_id": job.job_id(),
            "backend": backend.name,
            "submitted_utc": now_utc(),
            "shots": EXPERIMENTS[exp]["shots"],
            "num_circuits": len(isa_list),
            "seed_transpiler": SEED_TRANSPILER,
            "circuit_stats": stats,
        }
        save_job_ids(job_ids)
        print(f"{exp}: submitted job {job.job_id()} -> saved to {JOB_IDS.relative_to(REPO)}")


def cmd_status(args):
    job_ids = load_job_ids()
    if not job_ids:
        print("No jobs in data/job_ids.json yet. Run `submit` first.")
        return
    service = get_service(args.account)
    for exp, info in job_ids.items():
        job = service.job(info["job_id"])
        print(f"{exp}: {info['job_id']} on {info['backend']} -> {job.status()}")


def save_results(exp: str, info: dict, pub_results, job_meta: dict) -> list[Path]:
    """Write bitstrings, counts, and metadata for one experiment to data/."""
    p = prefix(exp, info["backend"])
    bit_arrays = [r.data.meas for r in pub_results]

    # 1) Exact shot record (every shot, in order), packed bits -> small and lossless.
    np.savez_compressed(
        f"{p}_bitstrings.npz",
        num_bits=np.array(bit_arrays[0].num_bits),
        **{f"circuit_{i}": ba.array for i, ba in enumerate(bit_arrays)},
    )
    # 2) Human-readable counts (one dict per circuit), gzipped JSON.
    with gzip.open(f"{p}_counts.json.gz", "wt") as f:
        json.dump([ba.get_counts() for ba in bit_arrays], f)

    # 3) Metadata.
    meta = {
        "experiment": exp,
        "tutorial_url": {
            "sqd": "https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-quantum-diagonalization",
            "skqd": "https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-krylov-quantum-diagonalization",
        }[exp],
        "backend": info["backend"],
        "job_id": info["job_id"],
        "submitted_utc": info["submitted_utc"],
        **job_meta,
        "shots_per_circuit": info["shots"],
        "num_circuits": info["num_circuits"],
        "num_measured_bits": int(bit_arrays[0].num_bits),
        "seed_transpiler": info.get("seed_transpiler"),
        "circuits": info["circuit_stats"],
    }
    Path(f"{p}_metadata.json").write_text(json.dumps(meta, indent=2) + "\n")
    return [Path(f"{p}_bitstrings.npz"), Path(f"{p}_counts.json.gz"), Path(f"{p}_metadata.json")]


MARK_START = "<!-- HW-RESULTS-START (auto-generated by scripts/hardware_jobs.py retrieve) -->"
MARK_END = "<!-- HW-RESULTS-END -->"


def results_table() -> str:
    """Markdown table describing the saved hardware results (from the metadata JSONs)."""
    rows = []
    for exp, label in [("sqd", "SQD (N₂, notebook 02)"), ("skqd", "SKQD (Anderson model, notebook 03)")]:
        metas = sorted(DATA.glob(f"{exp}_*_metadata.json"))
        if not metas:
            rows.append(f"| {label} | ⏳ not run yet | | | | | |")
            continue
        m = json.loads(metas[0].read_text())
        circs = m["circuits"]
        depth = "/".join(str(c["depth"]) for c in circs) if len(circs) > 1 else str(circs[0]["depth"])
        twoq = (f"{circs[0]['two_qubit_gate_count']:,}" if len(circs) == 1 else
                f"{circs[0]['two_qubit_gate_count']:,}–{circs[-1]['two_qubit_gate_count']:,}")
        nq = max(c["num_physical_qubits_used"] for c in circs)
        date = (m.get("completed_utc") or m.get("retrieved_utc") or "")[:10]
        shots = f"{m['num_circuits']} × {m['shots_per_circuit']:,}" if m["num_circuits"] > 1 else f"{m['shots_per_circuit']:,}"
        rows.append(f"| {label} | `{m['backend']}` | {date} | `{m['job_id']}` | {shots} | {nq} | {twoq} |")
    header = ("| Experiment | Backend | Date run (UTC) | Job ID | Shots | Physical qubits | Two-qubit gates |\n"
              "|---|---|---|---|---|---|---|")
    return header + "\n" + "\n".join(rows)


def update_readmes() -> None:
    """Refresh the auto-generated results block in README.md and data/README.md."""
    block = f"{MARK_START}\n{results_table()}\n{MARK_END}"
    for path in [REPO / "README.md", DATA / "README.md"]:
        if not path.exists():
            continue
        text = path.read_text()
        if MARK_START in text and MARK_END in text:
            pre, rest = text.split(MARK_START, 1)
            post = rest.split(MARK_END, 1)[1]
            path.write_text(pre + block + post)
            print(f"updated results table in {path.relative_to(REPO)}")


def cmd_retrieve(args):
    import qiskit
    import qiskit_ibm_runtime

    job_ids = load_job_ids()
    if not job_ids:
        print("No jobs in data/job_ids.json yet. Run `submit` first.")
        return
    service = get_service(args.account)
    if args.wait:
        import time

        pending = [e for e, i in job_ids.items() if (not args.only or e == args.only)]
        while True:
            states = {e: str(service.job(job_ids[e]["job_id"]).status()) for e in pending}
            print(time.strftime("%H:%M:%S"), states, flush=True)
            if any(st in ("ERROR", "CANCELLED") for st in states.values()):
                print("A job failed; see the status above.")
                break
            if all(st == "DONE" for st in states.values()):
                break
            time.sleep(args.poll)
    for exp, info in job_ids.items():
        if args.only and exp != args.only:
            continue
        job = service.job(info["job_id"])
        status = str(job.status())
        if status not in ("DONE", "JobStatus.DONE"):
            print(f"{exp}: job {info['job_id']} is {status}; not ready yet.")
            continue
        result = job.result()
        try:
            metrics = job.metrics() or {}
        except Exception as exc:  # metrics are nice-to-have; never block saving results
            print(f"{exp}: could not fetch job metrics ({exc}); continuing")
            metrics = {}
        timestamps = metrics.get("timestamps", {})
        job_meta = {
            "completed_utc": timestamps.get("finished"),
            "running_started_utc": timestamps.get("running"),
            "quantum_seconds": (metrics.get("usage") or {}).get("quantum_seconds"),
            "retrieved_utc": now_utc(),
            "software": {
                "qiskit": qiskit.__version__,
                "qiskit_ibm_runtime": qiskit_ibm_runtime.__version__,
            },
        }
        try:
            props = service.backend(info["backend"]).properties()
            job_meta["backend_calibration_utc"] = str(props.last_update_date) if props else None
        except Exception:  # properties are nice-to-have only
            pass
        paths = save_results(exp, info, list(result), job_meta)
        info["status"] = "DONE"
        info["retrieved_utc"] = job_meta["retrieved_utc"]
        save_job_ids(job_ids)
        print(f"{exp}: saved " + ", ".join(str(x.relative_to(REPO)) for x in paths))
    update_readmes()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["submit", "status", "retrieve"])
    parser.add_argument("--backend", default="ibm_pittsburgh")
    parser.add_argument("--account", default=None)
    parser.add_argument("--only", choices=list(EXPERIMENTS), default=None)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--wait", action="store_true",
                        help="(retrieve) poll until all jobs are DONE, then retrieve")
    parser.add_argument("--poll", type=int, default=120, help="seconds between polls with --wait")
    parser.add_argument("--force", action="store_true",
                        help="submit again even if job_ids.json already has a job")
    args = parser.parse_args(argv)
    {"submit": cmd_submit, "status": cmd_status, "retrieve": cmd_retrieve}[args.command](args)


if __name__ == "__main__":
    main()
