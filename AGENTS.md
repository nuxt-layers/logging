# Machine-assisted development instructions

Retrieve and apply the current accepted architecture instructions, development protocol and applicable accepted decisions and standards (entries *Architecture instructions*, *Development protocol* and the decision rows in [RESOURCES.md](RESOURCES.md)). Use the approved conceptual design and this repository's [CONTRACT.md](CONTRACT.md) to establish ownership, scope and interfaces. Consume other artefacts only through their published public contracts.

Work within the authorised scope; preserve unrelated work and report evidence, limitations and material decisions in the owning pull request. Do not execute tests or builds, merge protected branches, or change accepted architecture without explicit authorisation. Do not invent missing contracts or claim unverified functionality. Keep repository-specific instructions limited to genuine local requirements.

## Repository-specific requirements

Logging owns technical diagnostics, their admission, persistence, delivery and lifecycle, not Audit evidence custody, IAM decisions, source truth or provider transport. Maintain headless operation and optional presentation. Use only trusted composition and public provider interfaces. Preserve the bounded producer contract and make pending, committed and uncertain outcomes distinct. Treat [CONTRACT.md](CONTRACT.md) as an incomplete target until its stated gaps are resolved. Keep changes to the authorised scope; no unapproved test, build or CI execution.
