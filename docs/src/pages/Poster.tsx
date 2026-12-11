import { useEffect, useRef, useState } from "react";
import {
  Alert, ArcGauge, AutoGrid, Barcode, Block, Button, Checker, CircleIcon, CornerMeta, Dots, Hl, KeyValue, Marquee, Meta,
  Panel, Progress, QuarterMark, SpecCard, Stat, Status, Stripes, Table, Tag, Terminal, Text, Theme, Topo, Tooltip,
  VerticalText, useToast,
} from "amo-ui";

/**
 * 07 / Poster: the kitchen sink. One full-bleed composition that uses every group:
 * type, patterns, layout, containers, navigation-free feedback, data and ornament.
 * Doubles as a visual regression page: flip theme and accent in the header.
 */
export function Poster() {
  return (
    <div className="p-poster">
      <Hero />
      <div className="p-band amo-accent-block">
        <Marquee variant="display" duration={45}>{["Activate", "Synchronize", "Observe", "Transmit"]}</Marquee>
      </div>
      <Boot />
      <Theme inverse className="p-log">
        <LogBand />
      </Theme>
      <Closing />
    </div>
  );
}

/* ---------- 1. Hero: rail, giant type in a proof frame, pattern column ---------- */
function Hero() {
  return (
    <section className="p-hero" aria-labelledby="p-hero-title">
      <div className="p-rail" aria-hidden="true">
        <Block size={28} />
        <VerticalText className="p-rail-text">AMO.SYS / VOL.01 / 2026</VerticalText>
        <span className="amo-micro">07</span>
      </div>

      <CornerMeta
        className="p-hero-main"
        pad={48}
        topLeft="INDEX AMO-UI / POSTER 07"
        topRight="SHEET 01 OF 01"
        bottomLeft="EXPERIMENTAL / NOT FOR SALE"
        bottomRight="N 51.5072 / W 0.1276"
      >
        <Text variant="index">Specimen / Kitchen sink</Text>
        <h1 id="p-hero-title" className="amo-display p-hero-title">
          Signal<br />over<br /><Hl>noise</Hl>
        </h1>
        <div className="p-hero-foot">
          <Text variant="lead" style={{ maxWidth: "30ch" }}>Loud headlines, quiet metadata and one accent. Every block on this page is a library component.</Text>
          <Barcode value="AMO-UI-POSTER-07" caption={["AMO-UI", "P-07"]} width={200} />
        </div>
      </CornerMeta>

      <div className="p-hero-deco" aria-hidden="true">
        <Checker size={24} className="p-deco-checker" />
        <Stripes className="p-deco-stripes" />
        <div className="p-deco-topo">
          <Topo seed="signal-over-noise" levels={18} />
          <QuarterMark size={56} className="p-deco-mark" />
        </div>
        <Meta className="p-deco-meta" sep="slash" items={["Grid 12", "Radius 0", "Shadow 3/3/0"]} />
      </div>
    </section>
  );
}

/* ---------- 2. Boot: live sequence driving feedback components ---------- */
const STEPS = ["Mapping memory topology", "Linking uplinks", "Calibrating sensors", "Warming caches", "Handshake"];

function Boot() {
  const { toast } = useToast();
  const [pct, setPct] = useState(0);
  const [run, setRun] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setPct(100); return; }
    setPct(0);
    const t = setInterval(() => setPct((p) => (p >= 100 ? 100 : p + 2)), 90);
    return () => clearInterval(t);
  }, [run]);

  // Announce only on the transition into 100%, and not for the automatic first boot.
  useEffect(() => {
    if (pct === 100 && prev.current < 100 && run > 0) {
      toast({ id: "boot", tone: "ok", title: "Node AMO-01 online", description: "All 5 checks passed." });
    }
    prev.current = pct;
  }, [pct, run, toast]);

  const done = pct >= 100;
  const step = Math.min(STEPS.length - 1, Math.floor((pct / 100) * STEPS.length));

  return (
    <section className="p-boot" aria-labelledby="p-boot-title">
      <header className="p-sec-head">
        <span className="amo-sec-num">02 / Boot sequence</span>
        <h2 id="p-boot-title" className="amo-h1">Node <Hl>AMO-01</Hl></h2>
      </header>

      <div className="p-boot-grid">
        <Panel
          className="p-boot-panel"
          title="BOOT / SEQUENCE"
          meta={<Status tone={done ? "ok" : "accent"} live={!done}>{done ? "Stable" : "Running"}</Status>}
          footer={<Meta items={[`Step ${String(step + 1).padStart(2, "0")} / 05`, `${pct}%`]} />}
        >
          <div className="p-stack">
            <Alert tone={done ? "ok" : "busy"} title={done ? "All systems stable" : STEPS[step]}>
              {done ? "Five of five checks passed. Restart to watch it again." : "Please wait. This only happens on first boot."}
            </Alert>
            <Progress label="Sequence" value={pct} variant="segments" steps={25} />
            <Progress label="Cache" value={Math.min(100, pct * 1.4)} />
            <Tooltip content="Runs the sequence again">
              <Button variant="ink" size="sm" arrow onClick={() => setRun((r) => r + 1)} disabled={!done}>
                Restart
              </Button>
            </Tooltip>
          </div>
        </Panel>

        <SpecCard
          className="p-boot-spec"
          code="AMO-01"
          name={<>The “Observer”</>}
          edge
          specs={[
            ["Field of view:", "360° passive"],
            ["Bandwidth:", "220 TB/s"],
            ["Latency:", "0.004 ms"],
          ]}
          barcode="AMO-01 OBS-2026"
          footer={<Tag tone="ink">{done ? "Online" : "Booting"}</Tag>}
        />

        <div className="p-boot-stats">
          <ArcGauge label="Core load" value={done ? 38 : Math.round(pct * 0.9)} ticks={30} size={190} format={(v) => `${v}%`} />
          <AutoGrid ruled min={130} className="p-boot-tiles">
            <Stat size="sm" label="Uplinks" value={done ? "4/4" : `${Math.min(4, Math.floor(pct / 25))}/4`} />
            <Stat size="sm" label="Temp" value="41" unit="°C" />
            <Stat size="sm" label="Errors" value="0" delta="24h" />
            <Stat size="sm" label="Uptime" value={done ? "00:01" : "—"} />
          </AutoGrid>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. Log band: inverse, topo background, terminal + table ---------- */
const EVENTS = [
  { t: "09:12:04", src: "core", msg: "digest sent (63)", lvl: "ok" },
  { t: "09:12:05", src: "sync", msg: "4 of 4 uplinks", lvl: "ok" },
  { t: "09:14:51", src: "xrt-2307", msg: "uplink severed", lvl: "fault" },
  { t: "09:15:21", src: "xrt-2307", msg: "retry +30s", lvl: "info" },
] as const;

function LogBand() {
  return (
    <section className="p-log-inner" aria-labelledby="p-log-title">
      <Topo seed="log-band" peaks={4} levels={12} major={0} className="p-log-topo" color="var(--amo-line)" />
      <header className="p-sec-head">
        <span className="amo-sec-num">03 / Event log</span>
        <h2 id="p-log-title" className="amo-h1">Read<Hl>out</Hl></h2>
      </header>
      <div className="p-log-grid">
        <Terminal
          title="amo — tail -f events"
          cursor
          lines={[
            "# last 4 events",
            "$ amo events --since 09:00",
            ...EVENTS.map((e) => ({ type: e.lvl === "fault" ? ("fault" as const) : e.lvl === "ok" ? ("ok" as const) : ("out" as const), text: `${e.t}  ${e.src.padEnd(9)} ${e.msg}` })),
            "$ ",
          ]}
        />
        <Table
          caption="Events / today"
          dense
          columns={[
            { key: "t", header: "Time", mono: true, sortable: true },
            { key: "src", header: "Source", mono: true, sortable: true },
            { key: "msg", header: "Event" },
            { key: "lvl", header: "Level", render: (e) => <Status tone={e.lvl === "fault" ? "fault" : e.lvl === "ok" ? "ok" : "accent"}>{e.lvl}</Status> },
          ]}
          rows={EVENTS}
          rowKey={(e) => e.t}
        />
      </div>
    </section>
  );
}

/* ---------- 4. Closing: giant type, circled glyphs, stripes ---------- */
function Closing() {
  return (
    <section className="p-close" aria-label="End of file">
      <div className="p-close-top">
        <KeyValue prompt items={{ "File:": "poster-07.tsx", "Groups:": "7 of 7", "Deps:": "0" }} />
        <div className="p-close-icons" aria-hidden="true">
          <CircleIcon size="lg">→</CircleIcon>
          <CircleIcon size="lg" tone="ink">07</CircleIcon>
          <CircleIcon size="lg" tone="accent">✦</CircleIcon>
          <CircleIcon size="lg" dashed>?</CircleIcon>
        </div>
      </div>
      <p className="amo-display p-close-title" aria-hidden="true">End<span className="p-slash">/</span>of<br />file<Hl>.</Hl></p>
      <div className="p-close-foot">
        <Dots size={14} className="p-close-dots" />
        <Stripes color="var(--amo-accent)" className="p-close-stripes" />
      </div>
    </section>
  );
}
