var e=`<!-- 语气与尺寸 | 在 content 上写 data-tone，确认按钮随之换色，语气是共享的一层，不是本组件的 prop；size 改变面板的内边距与最大宽度，三个档位落在 content 上 -->
<div style="display: grid; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">brand</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="brand">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">danger</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="danger">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">warning</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="warning">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">sm</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="md">
      <div data-xh-part="root">
        <button data-xh-part="trigger">md</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="lg">
      <div data-xh-part="root">
        <button data-xh-part="trigger">lg</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>
  </div>
</div>
`;export{e as default};