var e=`<!-- 形态与状态 | variant 设置编辑框外观；禁用、只读与空值占位各是一种状态 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-3)">
    <xh-editable variant="outline" default-value="曦寒" placeholder="未填写">
      <div data-xh-part="root">
        <label data-xh-part="label">描边</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>

    <xh-editable variant="subtle" default-value="曦寒" placeholder="未填写">
      <div data-xh-part="root">
        <label data-xh-part="label">浅色</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>

    <xh-editable variant="ghost" default-value="曦寒" placeholder="未填写">
      <div data-xh-part="root">
        <label data-xh-part="label">幽灵</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>
  </div>

  <div style="display: flex; flex-direction: column; gap: var(--xh-space-3)">
    <xh-editable default-value="改不动" placeholder="未填写" disabled>
      <div data-xh-part="root">
        <label data-xh-part="label">禁用</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>

    <xh-editable default-value="只能看" placeholder="未填写" read-only>
      <div data-xh-part="root">
        <label data-xh-part="label">只读</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>

    <xh-editable placeholder="未填写">
      <div data-xh-part="root">
        <label data-xh-part="label">空值占位</label>
        <div data-xh-part="control">
          <span data-xh-part="preview"></span>
          <input data-xh-part="input" />
          <button data-xh-part="edit-trigger" aria-label="编辑"></button>
          <button data-xh-part="submit-trigger" aria-label="确认"></button>
          <button data-xh-part="cancel-trigger" aria-label="取消"></button>
        </div>
      </div>
    </xh-editable>
  </div>
</div>
`;export{e as default};