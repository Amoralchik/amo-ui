import { useEffect, useState } from "react";
import { ArcGauge, Cluster } from "amo-ui";

export default function Gauges() {
  const [load, setLoad] = useState(64);
  useEffect(() => {
    const t = setInterval(() => setLoad((v) => Math.max(5, Math.min(98, v + (Math.random() * 20 - 10)))), 1200);
    return () => clearInterval(t);
  }, []);
  return (
    <Cluster gap={8} style={{ alignItems: "end" }}>
      <ArcGauge label="Core load" value={load} ticks={30} format={(v) => `${Math.round(v)}%`} />
      <ArcGauge label="Uptime" value={99.2} sweep={360} tone="ok" size={160} format={(v) => v.toFixed(1)} />
      <ArcGauge label="Storage" value={96} sweep={180} tone="fault" size={200} showScale format={(v) => `${v}%`} />
      <ArcGauge label="Level 14" value={7} max={10} sweep={360} tone="ink" size={120} thickness={20} format={(v) => `${v}/10`} />
    </Cluster>
  );
}
