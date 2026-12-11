import { Marquee, Stack, Theme } from "amo-ui";

export default function Marquees() {
  return (
    <Stack gap={0} style={{ width: "100%" }}>
      <Marquee variant="display" duration={40}>{["Activate", "Synchronize", "Terminate"]}</Marquee>
      <Theme inverse>
        <Marquee variant="label" separator="/" duration={25} reverse repeat={3}>
          {["Neural bandwidth 450 TB/s", "Latency 0.001 ms", "Core stable", "Uplink 4 of 4"]}
        </Marquee>
      </Theme>
    </Stack>
  );
}
