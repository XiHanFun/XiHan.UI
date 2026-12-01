var e=`<!-- 形态与状态 | variant 设置输入框外观，invalid 标记无效输入 -->
<div style="display: grid; gap: var(--xh-space-6); justify-items: start">
  <div style="display: grid; gap: var(--xh-space-4); justify-items: start">
    <xh-combobox variant="outline" open-on-click placeholder="选择水果">
      <div data-xh-part="root" style="width: 240px">
        <label data-xh-part="label">outline</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="trigger"></button>
          <button data-xh-part="clear-trigger"></button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="item" value="apple">
              <span data-xh-part="item-text">苹果</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="banana">
              <span data-xh-part="item-text">香蕉</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="cherry">
              <span data-xh-part="item-text">樱桃</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </xh-combobox>

    <xh-combobox variant="subtle" open-on-click placeholder="选择水果">
      <div data-xh-part="root" style="width: 240px">
        <label data-xh-part="label">subtle</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="trigger"></button>
          <button data-xh-part="clear-trigger"></button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="item" value="apple">
              <span data-xh-part="item-text">苹果</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="banana">
              <span data-xh-part="item-text">香蕉</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="cherry">
              <span data-xh-part="item-text">樱桃</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </xh-combobox>

    <xh-combobox variant="ghost" open-on-click placeholder="选择水果">
      <div data-xh-part="root" style="width: 240px">
        <label data-xh-part="label">ghost</label>
        <div data-xh-part="control">
          <input data-xh-part="input" />
          <button data-xh-part="trigger"></button>
          <button data-xh-part="clear-trigger"></button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="item" value="apple">
              <span data-xh-part="item-text">苹果</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="banana">
              <span data-xh-part="item-text">香蕉</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="cherry">
              <span data-xh-part="item-text">樱桃</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </xh-combobox>
  </div>

  <xh-combobox invalid open-on-click placeholder="选择水果">
    <div data-xh-part="root" style="width: 240px">
      <label data-xh-part="label">invalid</label>
      <div data-xh-part="control">
        <input data-xh-part="input" />
        <button data-xh-part="trigger"></button>
      </div>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <div data-xh-part="item" value="apple">
            <span data-xh-part="item-text">苹果</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="banana">
            <span data-xh-part="item-text">香蕉</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="cherry">
            <span data-xh-part="item-text">樱桃</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </div>
  </xh-combobox>
</div>
`;export{e as default};