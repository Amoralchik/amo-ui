import { useState } from "react";
import { AmoProvider, DataTable, Field, RangePicker, Segmented, useAmo, type DataTableColumn } from "amo-ui";
import { ru } from "amo-ui/locales/ru";
import { uk } from "amo-ui/locales/uk";

const languages = { "en-US": undefined, uk, ru };
type Language = keyof typeof languages;

const today = new Date(2026, 11, 12);
const channels = [
  { id: "general", messages: 48210, share: 0.415 },
  { id: "music", messages: 31904, share: 0.274 },
  { id: "memes", messages: 22467, share: 0.193 },
  { id: "art", messages: 13722, share: 0.118 },
];

/** Your own parts read the same settings with useAmo(). */
function Channels() {
  const { formatNumber } = useAmo();
  const columns: DataTableColumn<(typeof channels)[number]>[] = [
    { key: "id", header: "#", rowHeader: true },
    { key: "messages", header: "Σ", align: "end", sortable: true, render: (c) => formatNumber(c.messages) },
    { key: "share", header: "%", align: "end", sortable: true, render: (c) => formatNumber(c.share, { style: "percent", maximumFractionDigits: 1 }) },
  ];
  return <DataTable label="Discord" columns={columns} rows={channels} rowKey={(c) => c.id} defaultPageSize={3} pageSizes={[3, 10]} selectable exportName="channels" />;
}

export default function Languages() {
  const [language, setLanguage] = useState<Language>("uk");
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Segmented
        aria-label="Language"
        value={language}
        onChange={setLanguage}
        options={[{ value: "en-US", label: "English" }, { value: "uk", label: "Українська" }, { value: "ru", label: "Русский" }]}
      />
      <AmoProvider locale={language} labels={languages[language]}>
        <div lang={language} style={{ display: "grid", gap: 24 }}>
          <Field label="Discord"><RangePicker today={today} defaultValue={{ from: new Date(2026, 11, 6), to: today, preset: "7d" }} /></Field>
          <Channels />
        </div>
      </AmoProvider>
    </div>
  );
}
