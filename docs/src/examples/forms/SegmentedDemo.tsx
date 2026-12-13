import { useState } from "react";
import { Segmented } from "amo-ui";

type Period = "24h" | "7d" | "30d" | "all";

export default function SegmentedDemo() {
  const [period, setPeriod] = useState<Period>("7d");
  return (
    <>
      <Segmented<Period>
        aria-label="Period"
        value={period}
        onChange={setPeriod}
        options={[
          { value: "24h", label: "24H" },
          { value: "7d", label: "7D" },
          { value: "30d", label: "30D" },
          { value: "all", label: "All" },
        ]}
      />
      <Segmented
        aria-label="Mode"
        size="lg"
        defaultValue="local"
        options={[
          { value: "local", label: "Local" },
          { value: "remote", label: "Remote" },
          { value: "mesh", label: "Mesh", disabled: true },
        ]}
      />
      <Segmented
        aria-label="Channel"
        variant="pills"
        defaultValue="all"
        options={["All", "General", "Memes", "Art", "Music", "Voice", "Support"].map((label) => ({ value: label.toLowerCase(), label }))}
      />
    </>
  );
}
