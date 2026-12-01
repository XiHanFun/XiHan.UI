var e=`<!-- 形态、语气、尺寸与状态 | variant 只更换触发框的描边与底色，浮层与树的外观不随之变化；tone 与 variant 正交，这里统一使用 subtle 形态；size 更换行高、内边距与字号，不写即默认档；disabled 连键盘入口都没有，readOnly 照常展开浏览但值不可修改也不可清空，invalid 只报告校验态，交互一切照常 -->
<div style="display: grid; gap: var(--xh-space-6)">
  <div
    id="tree-select-variant"
    style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start"
  >
    <xh-tree-select variant="outline" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="ghost" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>
  </div>

  <div id="tree-select-tone" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start">
    <xh-tree-select variant="subtle" tone="brand" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" tone="neutral" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" tone="success" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" tone="warning" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" tone="danger" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select variant="subtle" tone="info" default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>
  </div>

  <div id="tree-select-size" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start">
    <xh-tree-select size="sm" placeholder="选一个文件">
      <div data-xh-part="root">
        <span data-xh-part="label">sm</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select placeholder="选一个文件">
      <div data-xh-part="root">
        <span data-xh-part="label">缺省</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select size="lg" placeholder="选一个文件">
      <div data-xh-part="root">
        <span data-xh-part="label">lg</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>
  </div>

  <div id="tree-select-state" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start">
    <xh-tree-select disabled default-value="guide" placeholder="选一个文件">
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
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select read-only default-value="guide" placeholder="选一个文件">
      <div data-xh-part="root">
        <span data-xh-part="label">只读</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>

    <xh-tree-select invalid default-value="guide" placeholder="选一个文件">
      <div data-xh-part="root">
        <span data-xh-part="label">校验失败</span>
        <div data-xh-part="control">
          <button data-xh-part="trigger">
            <span data-xh-part="value-text"></span>
            <span data-xh-part="indicator"></span>
          </button>
        </div>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <div data-xh-part="tree">
              <div data-xh-part="branch" value="docs">
                <div data-xh-part="branch-control">
                  <span data-xh-part="branch-trigger"></span>
                  <span data-xh-part="branch-text">docs</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="branch-content">
                  <div data-xh-part="item" value="guide">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">guide.md</span>
                  </div>
                  <div data-xh-part="item" value="api">
                    <span data-xh-part="item-indicator"></span>
                    <span data-xh-part="item-text">api.md</span>
                  </div>
                </div>
              </div>
              <div data-xh-part="item" value="readme">
                <span data-xh-part="item-indicator"></span>
                <span data-xh-part="item-text">README.md</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </xh-tree-select>
  </div>
</div>

<script type="module">
  // 每份控件共用同一份树数据与同一套展开写回；尺寸那一行中间那份不写 size，走皮肤的缺省尺寸
  const files = [
    {
      value: "docs",
      label: "docs",
      children: [
        { value: "guide", label: "guide.md" },
        { value: "api", label: "api.md" },
      ],
    },
    { value: "readme", label: "README.md" },
  ];
  for (const id of ["tree-select-variant", "tree-select-tone", "tree-select-size", "tree-select-state"]) {
    for (const el of document.getElementById(id).children) {
      el.collection = files;
      el.expandedValue = ["docs"];
      el.addEventListener("expanded-value-change", (event) => (el.expandedValue = event.detail.value));
    }
  }
<\/script>
`;export{e as default};