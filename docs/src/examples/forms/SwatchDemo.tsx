import { Swatch } from "amo-ui";

const ROLES = [
  { name: "Admin", color: "#ff5a1f" },
  { name: "Moderator", color: "#1a3cff" },
  { name: "Booster", color: ["#ff2f8e", "#7d97ff"] },
] as const;

export default function SwatchDemo() {
  return (
    <>
      {ROLES.map((role) => (
        <span key={role.name} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Swatch color={role.color} /> {role.name}
        </span>
      ))}
      <Swatch color="#c8ec2c" size="lg" checked label="Lime, selected" />
      <Swatch color="#1a3cff" size="lg" checked label="Blue, selected" />
    </>
  );
}
