/* eslint-disable @typescript-eslint/naming-convention */

import { Meta, StoryObj } from "@storybook/vue3-vite";
import { engineStore, WWTComponent } from "@wwtelescope/engine-pinia";

import "./stories.css";
import { WWTKeyboardControlHandler } from "../keyboard";

const meta: Meta = {
  title: "Vue Toolkit/Utilities/Keyboard Controls",
  argTypes: {
    zoomIn: { control: "object" },
    zoomOut: { control: "object" },
    moveUp: { control: "object" },
    moveLeft: { control: "object" },
    moveDown: { control: "object" },
    moveRight: { control: "object" },
    rollClockwise: { control: "object" },
    rollCounterClockwise: { control: "object" },
  },
};

export default meta;
type Story = StoryObj;

export const Primary: Story = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render: (args: any) => {
    const store = engineStore();
    const handler = new WWTKeyboardControlHandler(store);

    return {
      components: { WWTComponent },
      template: `
        <div class="position-relative" style="width: 1000px; height: 500px; position: relative;">
          <WWTComponent
            wwtNamespace="storybook"
            style="position: absolute; top: 0; left: 0;"
          />
        </div>
      `,
      setup() {
        return { args, handler, store };
      },
    };
  },
  args: {
    zoomIn: [{ code: "KeyI" }],
    zoomOut: [{ code: "KeyO" }],
    moveUp: [{ code: "KeyW" }],
    moveLeft: [{ code: "KeyA" }],
    moveDown: [{ code: "KeyS" }],
    moveRight: [{ code: "KeyD" }],
    rollClockwise: [{ code: "KeyQ" }],
    rollCounterClockwise: [{ code: "KeyE" }],
  },
};
