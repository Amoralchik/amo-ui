import { Button, Empty } from "amo-ui";

export default function EmptyDemo() {
  return (
    <>
      <Empty
        label="0 results / last 7 days"
        title="No voice activity"
        description="Nobody joined a voice channel in this range. Try a longer range, or check that Rem can see your voice channels."
        actions={<><Button variant="accent">Last 30 days</Button><Button variant="ghost">Check permissions</Button></>}
      />
      <Empty size="sm" icon="⌕" title="No matches" description="Nothing matches “ghost”." framed={false} />
      <Empty size="sm" tone="fault" title="Could not load members" description="The server took too long to answer." actions={<Button size="sm">Try again</Button>} />
    </>
  );
}
