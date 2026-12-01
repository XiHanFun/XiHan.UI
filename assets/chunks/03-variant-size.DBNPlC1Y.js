var e=`<!-- 形态与尺寸 | variant 决定整份列表的外框：ghost 不画壳（缺省），outline 绘制一圈描边，subtle 用淡底；hoverable 使条目在指针悬停时更换底色；size 改变条目的内边距、图文间距与两行文字的字号，不传 size 即默认档 -->
<!-- 宿主都设 display: contents，各个 root 直接当排布容器的子项 -->
<div style="display: grid; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-list variant="ghost" hoverable split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">设计稿.fig</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">接口文档.md</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">会议纪要.docx</div>
          </div>
        </li>
      </ul>
    </xh-list>

    <xh-list variant="outline" hoverable split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">设计稿.fig</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">接口文档.md</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">会议纪要.docx</div>
          </div>
        </li>
      </ul>
    </xh-list>

    <xh-list variant="subtle" hoverable split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">设计稿.fig</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">接口文档.md</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">会议纪要.docx</div>
          </div>
        </li>
      </ul>
    </xh-list>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-list size="sm" variant="outline" split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">小</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">第二条</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
      </ul>
    </xh-list>

    <!-- 中间一档不写 size -->
    <xh-list variant="outline" split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">默认</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">第二条</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
      </ul>
    </xh-list>

    <xh-list size="lg" variant="outline" split style="display: contents">
      <ul data-xh-part="root" style="inline-size: 200px">
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">大</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
        <li data-xh-part="item">
          <div data-xh-part="item-content">
            <div data-xh-part="item-title">第二条</div>
            <div data-xh-part="item-description">说明文字</div>
          </div>
        </li>
      </ul>
    </xh-list>
  </div>
</div>
`;export{e as default};