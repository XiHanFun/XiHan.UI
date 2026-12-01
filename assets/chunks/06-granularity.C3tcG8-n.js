var e=`// 周期选择 | granularity 决定输入行铺设哪几段、浮层铺设哪一档格子
import type { CalendarGranularity, CalendarPeriod } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { calendarPeriodOf, calendarPeriodRows, calendarPeriodValue } from "@xihan-ui/headless";
import {
  XhButton,
  XhDatePickerCalendar,
  XhDatePickerCell,
  XhDatePickerCellTrigger,
  XhDatePickerClearTrigger,
  XhDatePickerContent,
  XhDatePickerControl,
  XhDatePickerFooter,
  XhDatePickerGrid,
  XhDatePickerGridBody,
  XhDatePickerGridHead,
  XhDatePickerHeader,
  XhDatePickerHeading,
  XhDatePickerHeadingMonthTrigger,
  XhDatePickerHeadingYearTrigger,
  XhDatePickerLabel,
  XhDatePickerNextTrigger,
  XhDatePickerNextYearTrigger,
  XhDatePickerPositioner,
  XhDatePickerPrevTrigger,
  XhDatePickerPrevYearTrigger,
  XhDatePickerRoot,
  XhDatePickerSegment,
  XhDatePickerSegmentGroup,
  XhDatePickerTrigger,
  XhDatePickerWeekDay,
  XhDatePickerWeekRow,
  XhToggleGroupItem,
  XhToggleGroupRoot,
} from "@xihan-ui/react";
import { Fragment, useMemo, useState } from "react";

const granularities: { value: CalendarGranularity; label: string }[] = [
  { value: "day", label: "天" },
  { value: "week", label: "周" },
  { value: "month", label: "月" },
  { value: "quarter", label: "季" },
  { value: "year", label: "年" },
];

// 按年挑时一页铺开两百年；自备的格子同样按年视图的列数切成行
const yearRows: CalendarPeriod[][] = calendarPeriodRows(
  Array.from({ length: 200 }, (_, index) =>
    calendarPeriodOf(\`\${1900 + index}-01-01\`, "year", { locale: "zh-CN" })!),
  "year",
);

export default function Demo(): ReactNode {
  const [granularity, setGranularity] = useState<CalendarGranularity>("day");
  const [value, setValue] = useState<string[]>([]);
  const summary = useMemo(() => {
    const period = calendarPeriodValue(granularity, "single", value, { locale: "zh-CN" });
    return period ? \`\${period.start} – \${period.end}\` : "尚未选择";
  }, [granularity, value]);

  return (
    <XhDatePickerRoot
      value={value}
      granularity={granularity}
      closeOnSelect={false}
      locale="zh-CN"
      onValueChange={({ value: next }) => setValue(next)}
    >
      {({ panels, weekDays, segments, clear, setOpen }) => (
        <>
          <XhDatePickerLabel>统计周期</XhDatePickerLabel>
          <XhDatePickerControl>
            <XhDatePickerSegmentGroup>
              {segments.map((segment, index) => (
                <Fragment key={segment.type}>
                  {index > 0 && <span>/</span>}
                  <XhDatePickerSegment index={index} />
                  {segment.type === "week" && <span>周</span>}
                </Fragment>
              ))}
            </XhDatePickerSegmentGroup>
            <XhDatePickerClearTrigger />
            <XhDatePickerTrigger />
          </XhDatePickerControl>

          <XhDatePickerPositioner>
            <XhDatePickerContent>
              <div style={{ display: "flex", paddingBlockEnd: "var(--xh-space-2)" }}>
                <XhToggleGroupRoot
                  value={granularity}
                  allowEmpty={false}
                  size="sm"
                  onValueChange={({ value: next }) => typeof next === "string" && setGranularity(next as CalendarGranularity)}
                >
                  {granularities.map(item => <XhToggleGroupItem key={item.value} value={item.value}>{item.label}</XhToggleGroupItem>)}
                </XhToggleGroupRoot>
              </div>

              {panels.map(panel => (
                <XhDatePickerCalendar key={panel.index} index={panel.index}>
                  <XhDatePickerHeader>
                    {granularity === "year"
                      ? <XhDatePickerHeading>选择年份</XhDatePickerHeading>
                      : (
                          <>
                            <XhDatePickerPrevYearTrigger aria-label="快速向前" />
                            <XhDatePickerPrevTrigger aria-label="上一页" />
                            <XhDatePickerHeading>
                              <XhDatePickerHeadingYearTrigger />
                              <XhDatePickerHeadingMonthTrigger />
                            </XhDatePickerHeading>
                            <XhDatePickerNextTrigger aria-label="下一页" />
                            <XhDatePickerNextYearTrigger aria-label="快速向后" />
                          </>
                        )}
                  </XhDatePickerHeader>

                  <XhDatePickerGrid>
                    {panel.weeks.length > 0
                      ? (
                          <>
                            <XhDatePickerGridHead>
                              <XhDatePickerWeekRow>
                                {weekDays.map(day => <XhDatePickerWeekDay key={day.value} value={day.value} />)}
                              </XhDatePickerWeekRow>
                            </XhDatePickerGridHead>
                            <XhDatePickerGridBody>
                              {panel.weeks.map(week => (
                                <XhDatePickerWeekRow key={week[0]!.start}>
                                  {week.map(day => (
                                    <XhDatePickerCell key={day.key} value={day.start}>
                                      <XhDatePickerCellTrigger>{day.label}</XhDatePickerCellTrigger>
                                    </XhDatePickerCell>
                                  ))}
                                </XhDatePickerWeekRow>
                              ))}
                            </XhDatePickerGridBody>
                          </>
                        )
                      : (granularity === "year" ? yearRows : panel.rows).map(row => (
                          <XhDatePickerWeekRow key={row[0]!.key}>
                            {row.map(period => (
                              <XhDatePickerCell key={period.key} value={period.start}>
                                <XhDatePickerCellTrigger>{period.label}</XhDatePickerCellTrigger>
                              </XhDatePickerCell>
                            ))}
                          </XhDatePickerWeekRow>
                        ))}
                  </XhDatePickerGrid>
                </XhDatePickerCalendar>
              ))}

              <XhDatePickerFooter>
                <span>{summary}</span>
                <div style={{ display: "flex", gap: "var(--xh-space-2)" }}>
                  <XhButton variant="ghost" size="sm" disabled={value.length === 0} onClick={clear}>清空</XhButton>
                  <XhButton size="sm" disabled={value.length === 0} onClick={() => setOpen(false)}>确定</XhButton>
                </div>
              </XhDatePickerFooter>
            </XhDatePickerContent>
          </XhDatePickerPositioner>
        </>
      )}
    </XhDatePickerRoot>
  );
}
`;export{e as default};