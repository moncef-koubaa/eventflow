# Project checklist

[Project overview](../README.md) · [INSAT assignment](https://insatunisia.github.io/TP-Urbanisation/projet/)

## 1. Scope and architecture vision

- [x] Define Sales and Finance responsibilities and the five planned services.
- [x] Select ticket purchase and cancellation with refund as the two workflows.
- [x] Draft [Chapter 1](report/01-introduction.md) and [Chapter 2](report/02-architecture-vision.md).
- [x] Create the first [ArchiMate motivation view](../architecture/archimate/eventflow.xml) linking stakeholders, drivers, goals and requirements.
- [x] Confirm that Archi imports all six views and displays all five stakeholder rows.

## 2. Architecture and migration

- [x] Model the [current and target business processes](report/03-business-architecture.md) and compare the manual steps.
- [x] Map [applications, data ownership and shared identifiers](report/04-information-systems.md) across both departments.
- [x] Select the technology stack and model the gateway, two ESBs and workflow server.
- [ ] Document the gaps, implementation work packages, migration sequence and change process.
- [x] Save the [editable model](../architecture/archimate/eventflow.archimate), export [Open Exchange XML](../architecture/archimate/eventflow.xml) and check that it imports correctly.

Archi 5.12.1 rendered identical images before and after export and reimport for all six views. Chapter 4 includes the two application views. See [Motivation](../architecture/diagrams/motivation.png), [Current processes](../architecture/diagrams/as-is/archi.png) and [Target processes](../architecture/diagrams/to-be/archi.png).

## 3. Proof of concept

- [x] Implement three Sales services and two Finance services with sample data.
- [x] Configure the [Sales and Finance buses](../integration/README.md) and verify a monetary value conversion.
- [ ] Finish the gateway routes for the [two deployed BPMN workflows](../workflows/README.md). Both workflows passed eight scenarios through Mule. Kong remains pending.
- [ ] Add Docker Compose, example configuration and startup instructions.
- [ ] Run the scenarios in [Chapter 2](report/02-architecture-vision.md#verification-plan) and record observed results.

## 4. Submission

- [ ] Add the remaining report chapters, diagrams, technical decisions and execution evidence.
- [ ] Prepare and print the final English report.
- [ ] Rehearse a 10-minute English presentation and demonstration for management and department representatives.
- [ ] Verify that a fresh clone contains the model export and can run the demonstration.
