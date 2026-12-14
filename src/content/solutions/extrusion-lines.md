---
# A solution page: present tense, no customer claims (src/content.config.ts).
title: ForgeView for extrusion lines
summary: >-
  A historian and live OEE for extrusion: every process tag searchable over
  any time range, and availability, performance and quality calculated as the
  data arrives.
description: >-
  Historian, tag search and live OEE for plastic extrusion lines, on
  ForgeView. Live demo available.
industry: Plastics extrusion
pillars: [Engineering, Analytics, Platform]
stack: [OPC UA, ForgeView]
demo: true
order: 2
draft: false
---

## The problem

An extrusion line produces a steady stream of process data (line and screw
speed, melt and die temperatures and pressures, output and reject counts) that
mostly goes unrecorded, or sits in a place only one person can query. Two
questions go unanswered: *what happened on the line last Tuesday?* and *how
effective is it, really?*

## What ForgeView does

- **Collects the line's tags over OPC UA.**
- **Keeps a historian:** any tag, any time range, with trending, export and a
  tag browser that follows the line's structure.
- **Calculates OEE as data arrives.** It detects machine state (running, idle,
  down, maintenance) and computes availability, performance and quality, then
  OEE as their product.
- **Shows it in dashboards** for the historian, OEE and tag search, live and
  historical.

## How OEE is calculated

- **Availability:** time running ÷ planned production time
- **Performance:** actual output ÷ ideal output for the time running
- **Quality:** good parts ÷ total parts

Each is a percentage, and OEE is the three multiplied together. The method is
documented, so the numbers can be checked against the plant's own.

## The live demo

The demo runs a simulated extrusion line publishing over OPC UA. Browse its
history, search its tags, and watch OEE update as the line changes state.
