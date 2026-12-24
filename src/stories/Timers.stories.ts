/* eslint-disable @typescript-eslint/naming-convention */
import { Meta, StoryContext, StoryObj } from "@storybook/vue3-vite";
import { expect } from "@storybook/test";
import { ref, type Ref } from "vue";

import "./stories.css";
import { createTrackingTimer, createValuesTrackingTimer } from "../tracking_timer";
import { sleep } from "../utils";
import { expectWithinTolerance } from "./utils";

const meta: Meta = {
  title: "Vue Toolkit/Utilities/Timers",
};

export default meta;
type Story = StoryObj;
type Args = Story["args"];

type TimerLoaded = {
  active: Ref<boolean>;
  timer: ReturnType<typeof createTrackingTimer>;
};

function timerLoader(): TimerLoaded {
  const active = ref(false);
  const timer = createTrackingTimer({ active });
  return { active, timer };
}

function getTimerLoaded(ctx: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loaded: Record<string,any>
}) {
  return ctx.loaded as TimerLoaded;
}

export const Timer: Story = {

  parameters: {
    docs: {
      story: { autoplay: false },
    },
  },

  loaders: [timerLoader],
  render: (args, ctx) => {
    const { active, timer } = getTimerLoaded(ctx);
    const timeValue = ref(0);

    return {
      components: {},
      template: `
        <div>
          <v-card>
            <template #text>
              <v-switch
                v-model="active"
                label="Timer active"
                inset
                color="primary"
              />
              <p>The timer's current total: <strong>{{ timeValue }} ms</strong></p>
              <v-btn
                class="ma-5"
                @click="timer.reset()"
                color="warning"
              >
                Reset
              </v-btn>
            </template>
          </v-card>
        </div>
      `,
      setup() {
        setInterval(() => {
          timeValue.value = timer.getTotalTime();
        }, 50);
        return { args, active, timer, timeValue };
      },
    };
  },
  args: {},
  play: async (context: StoryContext<Args>) => {
    const tolerance = 50;
    const { active, timer } = getTimerLoaded(context);
    const canvasElement = context.canvasElement;
    const label = canvasElement.querySelector("p strong");

    function getLabelValue() {
      return Number(label?.textContent.split(" ")[0]);
    }

    expect(timer.getTotalTime()).toEqual(0);
    expect(getLabelValue()).toEqual(0);

    active.value = true;
    await sleep(1234);
    expectWithinTolerance(timer.getTotalTime(), 1234, tolerance);
    expectWithinTolerance(getLabelValue(), 1234, tolerance);

    active.value = false;
    await sleep(107);
    expectWithinTolerance(timer.getTotalTime(), 1234, tolerance);
    expectWithinTolerance(getLabelValue(), 1234, tolerance);

    active.value = true;
    await sleep(239);
    expectWithinTolerance(timer.getTotalTime(), 1473, tolerance);
    expectWithinTolerance(getLabelValue(), 1473, tolerance);

    active.value = false;
  },
};

const OPTIONS = ["A", "B", "C", "D"] as const;
type Option = typeof OPTIONS[number];
type ValuesTracking = ReturnType<typeof createValuesTrackingTimer<Option | null>>;
interface TimeItem {
  option: Option | null;
  time: number;
}

type ValuesTimerLoaded = {
  value: Ref<Option | null>;
  tableTimes: Ref<TimeItem[]>;
  tracking: ValuesTracking,
};

function valuesTimerLoader(): ValuesTimerLoaded {
  const value = ref<Option | null>(null);
  const tracking = createValuesTrackingTimer({
    reference: value,
    trackNullish: false,
  });
  return {
    value,
    tableTimes: ref<TimeItem[]>([]),
    tracking,
  };
};

function getValuesTimerLoaded(ctx: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loaded: Record<string,any>
}) {
  return ctx.loaded as ValuesTimerLoaded;
}

function tableDataFromTimes(
  value: Ref<Option | null>,
  tracking: ValuesTracking,
): TimeItem[] {
  const { timer, getTime } = tracking;
  const timeData: TimeItem[] = [];
  let gotCurrent = false;
  for (const option of OPTIONS) {
    const time = getTime(option);
    if (time == undefined) {
      continue;
    }
    const current = (option == value.value);
    if (current) {
      gotCurrent = true;
    }
    timeData.push({ option, time });
  }

  if (!gotCurrent && value.value) {
    timeData.push({ option: value.value, time: timer.getTotalTime() });
  }

  timeData.sort((itemA, itemB) => {
    if (itemA.option == null && itemB.option == null) return 0;
    if (itemA.option == null) return 1;
    if (itemB.option == null) return -1;
    return itemA.option.localeCompare(itemB.option);
  });

  return timeData;
}

export const ValuesTimer: Story = {

  loaders: [valuesTimerLoader],
  render: (args, ctx) => {
    const { value, tableTimes, tracking } = getValuesTimerLoaded(ctx);
    const { timer, reset } = tracking;

    function resetData() {
      reset();
      tableTimes.value = [];
    }

    return {
      components: {},
      template: `
        <div>
          <v-card>
            <template #text>
              <v-btn-toggle
                v-model="value"
                color="primary"
                rounded="0"
                mandatory
                border
                divided
              >
                <v-btn
                  v-for="(option, index) in [...options, null]"
                  :key="index"
                  :value="option"
                  :color="option ? 'primary' : 'error'"
                >
                  {{ option ?? "None" }}
                </v-btn>
              </v-btn-toggle>
              <div>
                <v-btn
                  class="ma-5"
                  color="warning"
                  @click="resetData"
                >
                  Reset
                </v-btn>
              </div>
              <v-table>
                <thead>
                  <tr>
                    <th>Value</th>
                    <th>Total time</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(item, index) in tableTimes"
                    :key="index"
                  >
                    <td>{{ item.option }}</td>
                    <td>{{ item.time }} ms</td>
                  </tr>
                </tbody>
              </v-table>
            </template>
          </v-card>
        </div>
      `,
      setup() {
        setInterval(() => {
          tableTimes.value = tableDataFromTimes(value, tracking);
        }); 
        return { args, options: OPTIONS, resetData, tableTimes, timer, value };
      },
    };
  },
  args: {},
  play: async (context: StoryContext<Args>) => {
    const tolerance = 50;
    const { value } = getValuesTimerLoaded(context);
    const canvasElement = context.canvasElement;
    const table = canvasElement.querySelector(".v-table tbody");

    function getTableRow(rowIndex: number): HTMLTableRowElement | null {
      return table?.querySelectorAll("tr")[rowIndex] ??  null;
    }

    function getTableValue(rowIndex: number): number {
      const row = getTableRow(rowIndex);
      console.log(row);
      if (!row) { return NaN; }
      const cell = row?.querySelectorAll("td")[1];
      return Number(cell?.textContent.split(" ")[0]);
    }

    value.value = "B";
    await sleep(1000);
    expectWithinTolerance(getTableValue(0), 1000, tolerance);

    value.value = "A";
    await sleep(500);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1000, tolerance);

    value.value = "B";
    await sleep(325);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1325, tolerance);

    value.value = "D";
    await sleep(227);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1325, tolerance);
    expectWithinTolerance(getTableValue(2), 227, tolerance);

    value.value = "C";
    await sleep(706);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1325, tolerance);
    expectWithinTolerance(getTableValue(2), 706, tolerance);
    expectWithinTolerance(getTableValue(3), 227, tolerance);

    value.value = null;
    await sleep(1579);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1325, tolerance);
    expectWithinTolerance(getTableValue(2), 706, tolerance);
    expectWithinTolerance(getTableValue(3), 227, tolerance);

    value.value = "C";
    await sleep(1102);
    expectWithinTolerance(getTableValue(0), 500, tolerance);
    expectWithinTolerance(getTableValue(1), 1325, tolerance);
    expectWithinTolerance(getTableValue(2), 1808, tolerance);
    expectWithinTolerance(getTableValue(3), 227, tolerance);
  },
};
