var e=`<!-- 形态、语气、尺寸与状态 | 形态有 outline、subtle 和 ghost；tone 六种语气；size 小、中、大三档；disabled 禁止展开和聚焦 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-select variant="outline" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">outline</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="subtle" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">subtle</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="ghost" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">ghost</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-select variant="outline" tone="brand" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">brand</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="outline" tone="neutral" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">neutral</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="outline" tone="success" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">success</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="outline" tone="warning" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">warning</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="outline" tone="danger" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">danger</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select variant="outline" tone="info" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">info</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--xh-space-4)">
    <xh-select size="sm" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">小</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">默认</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>

    <xh-select size="lg" default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">大</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-select disabled default-value="apple" placeholder="请选择">
      <div data-xh-part="root">
        <span data-xh-part="label">禁用</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="list">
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
      </div>
    </xh-select>
  </div>
</div>
`;export{e as default};