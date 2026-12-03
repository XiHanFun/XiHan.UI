<script setup lang="ts">
import DiagramArrow from "./kit/DiagramArrow.vue";
import DiagramFrame from "./kit/DiagramFrame.vue";

defineProps<{ caption: string }>();

// 左边是墙上时间（日历与钟面上读到的字段，不带时区），右边是时刻（时间轴上的一点）。
// 两边互换必须给时区；墙上时间换成时刻还要决定夏令时里不唯一的那段取哪一刻
</script>

<template>
  <DiagramFrame :caption="caption" min-width="560px">
    <div class="xd-row xd-row--stretch">
      <div class="xd-box xd-box--soft xd-flex-1">
        <div class="xd-label">
          墙上时间（不带时区）
        </div>
        <div class="xd-col xd-gap-sm" style="margin-top: 6px">
          <div class="xd-box">
            <div class="xd-title xd-code">
              PlainDate
            </div>
            <div class="xd-sub">
              2026-09-26 · 生日、账期、日历格
            </div>
          </div>
          <div class="xd-box">
            <div class="xd-title xd-code">
              PlainTime
            </div>
            <div class="xd-sub">
              14:05 · 营业时间、每日提醒
            </div>
          </div>
          <div class="xd-box">
            <div class="xd-title xd-code">
              PlainDateTime
            </div>
            <div class="xd-sub">
              2026-09-26T14:05 · 会议在当地几点开
            </div>
          </div>
        </div>
      </div>
      <div class="xd-col xd-col--center xd-gap-lg" style="justify-content: center">
        <DiagramArrow label="toDate(时区, 消歧)" :length="56" />
        <DiagramArrow dir="left" label="fromDate(时刻, 时区)" :length="56" />
      </div>
      <div class="xd-box xd-flex-1">
        <div class="xd-label">
          时刻
        </div>
        <div class="xd-col xd-gap-sm" style="margin-top: 6px">
          <div class="xd-box xd-box--dashed">
            <div class="xd-title xd-code">
              Date · epoch 毫秒
            </div>
            <div class="xd-sub">
              日志时间戳、接口里的 Z 时间
            </div>
          </div>
          <div class="xd-box xd-box--brand">
            <div class="xd-title xd-code">
              ZonedDateTime
            </div>
            <div class="xd-sub">
              时刻 + IANA 时区：两边都带着，换时区不丢时刻
            </div>
          </div>
        </div>
      </div>
    </div>
  </DiagramFrame>
</template>
