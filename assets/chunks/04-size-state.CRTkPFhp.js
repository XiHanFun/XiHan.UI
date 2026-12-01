var e=`<!-- 尺寸与状态 | size 决定方框与条目文字的几何档位，组标题不随档；禁用项不可操作，只读项仍可聚焦 -->
<div style="display: grid; gap: var(--xh-space-6)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-8); align-items: flex-start">
    <xh-checkbox-group size="sm" default-value="email">
      <div data-xh-part="root">
        <span data-xh-part="label">sm</span>
        <div data-xh-part="item" value="email">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">邮件</span>
        </div>
        <div data-xh-part="item" value="sms">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">短信</span>
        </div>
      </div>
    </xh-checkbox-group>

    <xh-checkbox-group default-value="email">
      <div data-xh-part="root">
        <span data-xh-part="label">md</span>
        <div data-xh-part="item" value="email">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">邮件</span>
        </div>
        <div data-xh-part="item" value="sms">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">短信</span>
        </div>
      </div>
    </xh-checkbox-group>

    <xh-checkbox-group size="lg" default-value="email">
      <div data-xh-part="root">
        <span data-xh-part="label">lg</span>
        <div data-xh-part="item" value="email">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">邮件</span>
        </div>
        <div data-xh-part="item" value="sms">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">短信</span>
        </div>
      </div>
    </xh-checkbox-group>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-8); align-items: flex-start">
    <xh-checkbox-group default-value="cheese" disabled>
      <div data-xh-part="root">
        <span data-xh-part="label">整组禁用</span>
        <div data-xh-part="item" value="cheese">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">芝士</span>
        </div>
        <div data-xh-part="item" value="bacon">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">培根</span>
        </div>
      </div>
    </xh-checkbox-group>

    <xh-checkbox-group default-value="cheese" read-only>
      <div data-xh-part="root">
        <span data-xh-part="label">整组只读</span>
        <div data-xh-part="item" value="cheese">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">芝士</span>
        </div>
        <div data-xh-part="item" value="bacon">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">培根</span>
        </div>
      </div>
    </xh-checkbox-group>

    <xh-checkbox-group default-value="cheese">
      <div data-xh-part="root">
        <span data-xh-part="label">单项禁用</span>
        <div data-xh-part="item" value="cheese">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">芝士</span>
        </div>
        <!-- 单项禁用写在条目节点上 -->
        <div data-xh-part="item" value="truffle" aria-disabled="true">
          <input data-xh-part="hidden-input" />
          <span data-xh-part="indicator"></span>
          <span data-xh-part="item-text">松露</span>
        </div>
      </div>
    </xh-checkbox-group>
  </div>
</div>
`;export{e as default};