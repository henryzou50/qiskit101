"""Circuit and Hamiltonian construction for the SQD and SKQD hardware runs.

This is a faithful copy of the "Large-scale hardware example" code from the
two IBM Quantum tutorials, factored into functions so that the hardware
submission script (``hardware_jobs.py``) builds exactly the same circuits the
notebooks describe:

- SQD:  https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-quantum-diagonalization
- SKQD: https://quantum.cloud.ibm.com/docs/en/tutorials/sample-based-krylov-quantum-diagonalization

Attendees never need to import this file; the notebooks contain the code inline.
"""

from __future__ import annotations

from collections.abc import Sequence

import ffsim
import numpy as np
import pyscf
import pyscf.cc
import pyscf.mcscf
import scipy
from qiskit import QuantumCircuit, QuantumRegister
from qiskit.circuit import CircuitInstruction, Qubit
from qiskit.circuit.library import CPhaseGate, XGate, XXPlusYYGate
from qiskit.transpiler import generate_preset_pass_manager

# ---------------------------------------------------------------------------
# Tutorial defaults (do not change: these match the published tutorials)
# ---------------------------------------------------------------------------
SQD_SHOTS = 100_000
SKQD_SHOTS = 500
SKQD_NORB = 20
SKQD_KRYLOV_DIM = 8
SKQD_TIME_STEP = 0.2


# ---------------------------------------------------------------------------
# SQD: N2 / cc-pVDZ, LUCJ ansatz with n_reps = 1
# ---------------------------------------------------------------------------
def sqd_problem():
    """Return the N2 cc-pVDZ active-space problem used by the SQD tutorial."""
    mol = pyscf.gto.Mole()
    mol.build(
        atom=[["N", (0, 0, -0.5)], ["N", (0, 0, 0.5)]],
        basis="cc-pvdz",
        symmetry="Dooh",
        verbose=0,
    )
    n_frozen = 2
    active_space = range(n_frozen, mol.nao_nr())
    scf = pyscf.scf.RHF(mol).run()
    norb = len(active_space)
    n_electrons = int(sum(scf.mo_occ[active_space]))
    n_alpha = (n_electrons + mol.spin) // 2
    n_beta = (n_electrons - mol.spin) // 2
    nelec = (n_alpha, n_beta)
    cas = pyscf.mcscf.CASCI(scf, norb, nelec)
    mo = cas.sort_mo(active_space, base=0)
    hcore, nuclear_repulsion_energy = cas.get_h1cas(mo)
    eri = pyscf.ao2mo.restore(1, cas.get_h2cas(mo), norb)
    ccsd = pyscf.cc.CCSD(
        scf, frozen=[i for i in range(mol.nao_nr()) if i not in active_space]
    ).run()
    return dict(
        norb=norb,
        nelec=nelec,
        hcore=hcore,
        eri=eri,
        nuclear_repulsion_energy=nuclear_repulsion_energy,
        t1=ccsd.t1,
        t2=ccsd.t2,
    )


def sqd_isa_circuit(backend, seed_transpiler: int | None = None):
    """Build and transpile the SQD LUCJ circuit for ``backend``.

    Returns ``(isa_circuit, logical_circuit, problem)``.
    """
    p = sqd_problem()
    norb, nelec = p["norb"], p["nelec"]
    n_reps = 1
    pairs_aa = [(q, q + 1) for q in range(norb - 1)]
    pairs_ab = None

    connectivity_map = {"Heron": "heavy-hex", "Nighthawk": "square"}
    family = backend.configuration().processor_type["family"]
    pass_manager, pairs_ab = ffsim.qiskit.generate_lucj_pass_manager(
        backend=backend,
        norb=norb,
        connectivity=connectivity_map[family],
        interaction_pairs=(pairs_aa, pairs_ab),
        optimization_level=3,
        seed_transpiler=seed_transpiler,
    )
    ucj_op = ffsim.UCJOpSpinBalanced.from_t_amplitudes(
        t2=p["t2"],
        t1=p["t1"],
        n_reps=n_reps,
        interaction_pairs=(pairs_aa, pairs_ab),
        optimize=True,
    )
    qubits = QuantumRegister(2 * norb, name="q")
    circuit = QuantumCircuit(qubits)
    circuit.append(ffsim.qiskit.PrepareHartreeFockJW(norb, nelec), qubits)
    circuit.append(ffsim.qiskit.UCJOpSpinBalancedJW(ucj_op), qubits)
    circuit.measure_all()
    isa_circuit = pass_manager.run(circuit)
    return isa_circuit, circuit, p


# ---------------------------------------------------------------------------
# SKQD: single-impurity Anderson model, norb = 20, 8 Krylov states
# ---------------------------------------------------------------------------
def siam_hamiltonian(norb, hopping, onsite, hybridization, chemical_potential):
    """Hamiltonian for the single-impurity Anderson model."""
    impurity_orb = 0
    h1e = np.zeros((norb, norb))
    np.fill_diagonal(h1e[:, 1:], -hopping)
    np.fill_diagonal(h1e[1:, :], -hopping)
    h1e[impurity_orb, impurity_orb + 1] = -hybridization
    h1e[impurity_orb + 1, impurity_orb] = -hybridization
    h1e[impurity_orb, impurity_orb] = chemical_potential
    h2e = np.zeros((norb, norb, norb, norb))
    h2e[impurity_orb, impurity_orb, impurity_orb, impurity_orb] = onsite
    return h1e, h2e


def momentum_basis(norb):
    """Orbital rotation from the position to the momentum basis."""
    n_bath = norb - 1
    hopping_matrix = np.zeros((n_bath, n_bath))
    np.fill_diagonal(hopping_matrix[:, 1:], -1)
    np.fill_diagonal(hopping_matrix[1:, :], -1)
    _, vecs = np.linalg.eigh(hopping_matrix)
    orbital_rotation = np.zeros((norb, norb))
    orbital_rotation[0, 0] = 1
    orbital_rotation[1:, 1:] = vecs
    new_index = n_bath // 2
    perm = np.r_[1 : (new_index + 1), 0, (new_index + 1) : norb]
    return orbital_rotation[:, perm]


def rotated(h1e, h2e, orbital_rotation):
    """Rotate the orbital basis of a Hamiltonian."""
    h1e_rotated = np.einsum(
        "ab,Aa,Bb->AB", h1e, orbital_rotation, orbital_rotation.conj(),
        optimize="greedy",
    )
    h2e_rotated = np.einsum(
        "abcd,Aa,Bb,Cc,Dd->ABCD", h2e,
        orbital_rotation, orbital_rotation.conj(),
        orbital_rotation, orbital_rotation.conj(),
        optimize="greedy",
    )
    return h1e_rotated, h2e_rotated


def prepare_initial_state(qubits: Sequence[Qubit], norb: int, nocc: int):
    """Prepare initial state."""
    assert norb >= 8
    x_gate = XGate()
    rot = XXPlusYYGate(0.5 * np.pi, -0.5 * np.pi)
    for i in range(nocc):
        yield CircuitInstruction(x_gate, [qubits[i]])
        yield CircuitInstruction(x_gate, [qubits[norb + i]])
    for i in range(3):
        for j in range(nocc - i - 1, nocc + i, 2):
            yield CircuitInstruction(rot, [qubits[j], qubits[j + 1]])
            yield CircuitInstruction(rot, [qubits[norb + j], qubits[norb + j + 1]])
    yield CircuitInstruction(rot, [qubits[j + 1], qubits[j + 2]])
    yield CircuitInstruction(rot, [qubits[norb + j + 1], qubits[norb + j + 2]])


def trotter_step(qubits, time_step, one_body_evolution, h2e, impurity_index, norb):
    """A Trotter step."""
    onsite = h2e[impurity_index, impurity_index, impurity_index, impurity_index]
    yield CircuitInstruction(
        CPhaseGate(-0.5 * time_step * onsite),
        [qubits[impurity_index], qubits[norb + impurity_index]],
    )
    yield CircuitInstruction(
        ffsim.qiskit.OrbitalRotationJW(norb, one_body_evolution), qubits
    )
    yield CircuitInstruction(
        CPhaseGate(-0.5 * time_step * onsite),
        [qubits[impurity_index], qubits[norb + impurity_index]],
    )


def skqd_circuits(norb=SKQD_NORB, krylov_dim=SKQD_KRYLOV_DIM, time_step=SKQD_TIME_STEP):
    """Return the list of Krylov circuits for the SKQD hardware example."""
    n_bath = norb - 1
    onsite = 10.0
    h1e, h2e = siam_hamiltonian(
        norb=norb, hopping=1.0, onsite=onsite, hybridization=1.0,
        chemical_potential=-0.5 * onsite,
    )
    orbital_rotation = momentum_basis(norb)
    h1e_momentum, h2e_momentum = rotated(h1e, h2e, orbital_rotation.T.conj())
    impurity_index = n_bath // 2

    qubits = QuantumRegister(2 * norb, name="q")
    circuit = QuantumCircuit(qubits)
    for instruction in prepare_initial_state(qubits, norb=norb, nocc=norb // 2):
        circuit.append(instruction)
    circuit.measure_all()
    circuits = [circuit.copy()]
    one_body_evolution = scipy.linalg.expm(-1j * time_step * h1e_momentum)
    for _ in range(krylov_dim - 1):
        circuit.remove_final_measurements()
        for instruction in trotter_step(
            qubits, time_step, one_body_evolution, h2e_momentum, impurity_index, norb
        ):
            circuit.append(instruction)
        circuit.measure_all()
        circuits.append(circuit.copy())
    return circuits


def skqd_isa_circuits(backend, seed_transpiler: int | None = None):
    circuits = skqd_circuits()
    pass_manager = generate_preset_pass_manager(
        optimization_level=3, backend=backend, seed_transpiler=seed_transpiler
    )
    return pass_manager.run(circuits), circuits


# ---------------------------------------------------------------------------
# Circuit statistics for the metadata JSON
# ---------------------------------------------------------------------------
def circuit_stats(isa_circuit) -> dict:
    """Depth, 2Q gate count, and the physical qubits actually used."""
    ops = isa_circuit.count_ops()
    two_q = sum(
        1 for inst in isa_circuit.data
        if inst.operation.num_qubits == 2 and inst.operation.name != "barrier"
    )
    two_q_depth = isa_circuit.depth(
        lambda inst: inst.operation.num_qubits == 2 and inst.operation.name != "barrier"
    )
    used = sorted(
        {isa_circuit.find_bit(q).index for inst in isa_circuit.data for q in inst.qubits
         if inst.operation.name != "barrier"}
    )
    return {
        "depth": isa_circuit.depth(),
        "two_qubit_gate_count": two_q,
        "two_qubit_depth": two_q_depth,
        "gate_counts": {k: int(v) for k, v in ops.items()},
        "num_physical_qubits_used": len(used),
        "physical_qubits_used": used,
    }
