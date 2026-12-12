import { useState } from "react";
import { Pagination, Stack, Text } from "amo-ui";

export default function PaginationDemo() {
  const [page, setPage] = useState(6);
  return (
    <Stack gap={4}>
      <Pagination page={page} count={24} onPageChange={setPage} />
      <Text variant="label">Page {page} of 24</Text>
      <Pagination page={2} count={4} pad={false} aria-label="Log pages" getHref={(p) => `#/navigation/pagination?p=${p}`} />
    </Stack>
  );
}
