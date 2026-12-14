---
# A solution page: present tense, no customer claims (src/content.config.ts).
title: ForgeView for heavy CNC machining
summary: >-
  Condition monitoring, alarm roll-up and tool-wear forecasting for large
  lathes, boring mills and milling centers, with a view for every team that
  runs them.
description: >-
  Condition monitoring, anomaly detection and tool-wear forecasting for heavy
  CNC machining, on ForgeView. Live demo available.
industry: Heavy machining
pillars: [Engineering, Analytics, Platform]
stack: [OPC UA, Kepware / TOP Server, MQTT, ForgeView]
demo: true
order: 1
# Shown full width: the first under the title, the rest after the text.
screenshots:
  - src: ./images/cnc-machine-overview.webp
    alt: >-
      ForgeView machine overview from the live demo: four CNC machines (a
      milling center, a vertical lathe, a boring machine and a horizontal
      lathe), each card showing status, part, program, spindle load, power,
      speed, current tool, tool wear and a live diagram of the machine
    caption: >-
      Machine overview: status, program, spindle load, tool and tool wear for
      every machine at a glance. From the live demo.
  - src: ./images/cnc-historian-vibration.webp
    alt: >-
      ForgeView historian from the live demo: a week of overall vibration for
      one milling center, with alarm and event markers along the timeline, and
      a metric picker for spindle, vibration, force, acoustic and tool data
    caption: >-
      Historian: a week of vibration on one machine, with alarms and events
      marked on the timeline. Any spindle, vibration, force, acoustic or tool
      metric can be compared.
draft: false
---

## The problem

Large lathes, boring mills and milling centers run long, expensive cuts. A worn
tool or a developing spindle fault found after the cut costs the part. The
controllers already report status, position, spindle load and alarms, and
retrofitted sensors can add vibration, cutting force and acoustic emission.
Most plants have no single place to watch any of it.

## What ForgeView does


- **Models the plant as it is:** site, machining zones and machines, each with
  its data sources: the controller stream, a sensor array and in-process
  probing.
- **Rolls alarms up** from machine to zone to plant, so a supervisor sees where
  attention is needed first.
- **Gives each team its own view.** Operations, engineering and quality see
  what they act on, with access controlled per team.
- **Watches for anomalies** in vibration, force and spindle load, and
  **forecasts tool wear** to estimate remaining tool life.
- **Keeps setup as code.** Profiles, hierarchy, roles and rules are created by
  scripts, so an environment can be rebuilt and versioned, and adding a
  machine is a configuration change.

## How it's rolled out

1. **Pilot on simulated data.** ForgeView's built-in simulators stand in for
   the machines, so dashboards and analytics can be judged before anything
   touches production.
2. **Connect the controllers.** They publish over OPC UA to a central Kepware
   or TOP Server instance, which forwards over MQTT to ForgeView.
3. **Scale out.** Profiles, hierarchy, rules and dashboards stay the same;
   adding machines is configuration.

## The live demo

The demo runs four machines across three zones (a horizontal lathe, a vertical
lathe, a boring machine and a milling center) on simulated data. We walk
through each team's view, an alarm rolling up to the plant, and the tool-wear
forecast.

