import { useState } from "react";
import {
  Avatar, Breadcrumb, Button, Calendar, Field, Input, Item, Link, Message, Pagination, Panel, Progress, Stat, Switch, Tabs,
} from "amo-ui";

export default function ArabicDemo() {
  const [page, setPage] = useState(2);
  return (
    <div dir="rtl" lang="ar" style={{ display: "grid", gap: 24 }}>
      <Breadcrumb items={[{ label: "الرئيسية", href: "#/foundations/direction" }, { label: "الخادم", href: "#/foundations/direction" }, { label: "الأعضاء" }]} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 24, alignItems: "start" }}>
        <Panel title="نظرة عامة">
          <div style={{ display: "grid", gap: 20 }}>
            <Stat label="الرسائل" value="17,420" delta="+8%" trend="up" />
            <Progress label="المساحة" value={62} />
            <Switch label="الإشعارات" defaultChecked />
            <Item media={<Avatar name="نور" decorative />} title="نور" description="آخر ظهور اليوم" actions={<Button size="sm">متابعة</Button>} />
          </div>
        </Panel>
        <Tabs
          label="الأقسام"
          items={[
            {
              value: "chat", label: "المحادثة",
              content: (
                <div style={{ display: "grid", gap: 16 }}>
                  <Message from="user">متى موعد الفعالية؟</Message>
                  <Message from="assistant" tone="muted">يوم الجمعة الساعة 19:00</Message>
                  <Message from="assistant" tone="muted">Mixed text finds its own side.</Message>
                </div>
              ),
            },
            { value: "dates", label: "التقويم", content: <Calendar locale="ar-u-nu-latn" weekStartsOn={6} defaultMonth={new Date(2026, 11, 1)} /> },
          ]}
        />
        <div style={{ display: "grid", gap: 20 }}>
          <Field label="الاسم" hint="يظهر للجميع"><Input placeholder="اكتب اسمك" /></Field>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
            <Button variant="accent" arrow>التالي</Button>
            <Link kind="arrow" href="#/foundations/direction">اقرأ المزيد</Link>
          </div>
        </div>
      </div>
      <Pagination page={page} count={5} onPageChange={setPage} aria-label="الصفحات" labels={{ prev: "السابق", next: "التالي", prevPage: "الصفحة السابقة", nextPage: "الصفحة التالية", page: (n) => `صفحة ${n}` }} />
    </div>
  );
}
