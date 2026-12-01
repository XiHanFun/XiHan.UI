var e=`// 空态与加载态 | 两个占位节点常驻只依靠 hidden 显隐：表体为空且在取数时显示加载环，取完没有行才显示空态；已有行时重新取数不换占位，表体原样留着、不淡化
import type { ReactNode } from "react";
import {
  XhButton,
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableEmpty,
  XhTableHeader,
  XhTableLoading,
  XhTableRoot,
  XhTableRow,
} from "@xihan-ui/react";
import { useMemo, useRef, useState } from "react";

interface Task {
  id: string;
  name: string;
  owner: string;
}

const columns = [
  { id: "name", label: "任务", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const source: Task[] = [
  { id: "t1", name: "构建流水线", owner: "赵一" },
  { id: "t2", name: "组件回归", owner: "钱二" },
  { id: "t3", name: "文档校订", owner: "孙三" },
];

export default function Demo(): ReactNode {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef(0);

  function load(): void {
    window.clearTimeout(timer.current);
    setTasks([]);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setTasks(source);
      setLoading(false);
    }, 1200);
  }

  function refresh(): void {
    if (tasks.length === 0) {
      load();
      return;
    }
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setTasks(current => [...current].reverse());
      setLoading(false);
    }, 1200);
  }

  function reset(): void {
    window.clearTimeout(timer.current);
    setTasks([]);
    setLoading(false);
  }

  // 表体为空与否按 rows 推导，不必另写 empty
  const rows = useMemo(() => tasks.map(t => ({ id: t.id })), [tasks]);

  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton size="sm" variant="outline" onClick={load}>取数</XhButton>
        <XhButton size="sm" variant="outline" onClick={refresh}>刷新</XhButton>
        <XhButton size="sm" variant="outline" onClick={reset}>清空</XhButton>
      </div>

      <XhTableRoot columns={columns} rows={rows} loading={loading}>
        <XhTableHeader>
          <XhTableRow>
            {columns.map(col => (
              <XhTableColumnHeader key={col.id} value={col.id}>
                <XhTableColumnLabel>{col.label}</XhTableColumnLabel>
              </XhTableColumnHeader>
            ))}
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {tasks.map(t => (
            <XhTableRow key={t.id} value={t.id}>
              <XhTableCell value="name">{t.name}</XhTableCell>
              <XhTableCell value="owner">{t.owner}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
        <XhTableLoading>正在取数…</XhTableLoading>
        <XhTableEmpty>还没有任务，点「取数」拉一份。</XhTableEmpty>
      </XhTableRoot>
    </div>
  );
}
`;export{e as default};