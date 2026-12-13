import { ArcGauge, Table } from "amo-ui";

const members = [
  { name: "Mira", level: 42, progress: 81 },
  { name: "Oleh", level: 17, progress: 35 },
  { name: "Sana", level: 8, progress: 60 },
];

export default function LevelRings() {
  return (
    <Table
      columns={[
        { key: "name", header: "Member", rowHeader: true },
        {
          key: "level",
          header: "Level",
          render: (m) => <ArcGauge label={`Level ${m.level}, progress to the next`} value={m.progress} sweep={360} size={28} format={() => m.level} />,
        },
        { key: "progress", header: "To next", numeric: true, render: (m) => `${m.progress}%` },
      ]}
      rows={members}
      rowKey={(m) => m.name}
    />
  );
}
