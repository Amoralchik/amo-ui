import { useEffect, useState } from "react";
import { Button, Item, Skeleton, Avatar } from "amo-ui";

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <div style={{ display: "grid", gap: 16, maxWidth: 460 }}>
      <div aria-busy={loading} aria-live="polite">
        {loading ? (
          <div style={{ display: "flex", gap: 14, alignItems: "center", padding: "14px 4px" }}>
            <Skeleton shape="circle" />
            <Skeleton shape="text" lines={2} width="100%" />
          </div>
        ) : (
          <Item media={<Avatar name="Marisa" shape="round" />} title="Marisa" description="Level 14 · 1,284 messages" meta="#3" />
        )}
        <span className="amo-sr-only">{loading ? "Loading member" : ""}</span>
      </div>
      <Skeleton height={120} />
      <div><Button variant="ghost" size="sm" onClick={() => setLoading(true)} disabled={loading}>Reload</Button></div>
    </div>
  );
}
