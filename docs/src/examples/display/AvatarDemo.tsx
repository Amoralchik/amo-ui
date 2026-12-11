import { Avatar, AvatarGroup } from "amo-ui";

const face = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#3a4dff"/><circle cx="20" cy="16" r="7" fill="#f2f0ea"/><rect x="8" y="26" width="24" height="14" fill="#f2f0ea"/></svg>`,
);

export default function AvatarDemo() {
  return (
    <>
      <Avatar name="Marisa Kirisame" src={face} size="xl" status="ok" />
      <Avatar name="Reimu Hakurei" size="lg" />
      <Avatar name="sakuya.izayoi" status="accent" />
      <Avatar name="Cirno" size="sm" shape="round" status="fault" />
      <Avatar name="broken" src="/missing.png" size="xs" />
      <AvatarGroup max={4} label="7 members in voice">
        {["Ayaya", "Koishi", "Nitori", "Suwako", "Youmu", "Yuyuko", "Ran"].map((n) => <Avatar key={n} name={n} size="sm" />)}
      </AvatarGroup>
    </>
  );
}
