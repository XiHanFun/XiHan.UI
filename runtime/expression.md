来源：https://ui.docs.xihanfun.com/runtime/expression

# 受限表达式

`@xihan-ui/expression` 是一门受限的表达式语言：源码解析成可 JSON 序列化的语法树，静态检查后对数据按十进制确定性地求值。它服务于「模板里写一小段计算」的场景：表单联动与公式、报表计算列、打印格式化、流程条件。

```ts
import { compile, evaluate, toPlain } from "@xihan-ui/expression";

const compiled = compile("ROUND(SUM(items.price) * (1 - discount), 2)", {
  identifiers: ["items", "discount"],
});
if (!compiled.ok)
  throw new Error(compiled.issues[0].code);

const result = evaluate(compiled.ast, { items: [{ price: 19.9 }, { price: 0.1 }], discount: 0.15 });
if (result.ok)
  toPlain(result.value); // 17
```

## 概念

### 解决什么问题

低代码表单、报表、打印模板与流程图都会让使用者写一小段公式：「合计 = 单价 × 数量」「金额大于 1000 时显示审批人」「日期格式化成 yyyy年M月d日」。这些公式有几个共同要求：

- **写公式的人不一定可信**：模板可能来自另一个租户、一个导入文件，或者一个不懂编程的业务人员。公式不能读到宿主的对象、不能改数据、不能卡死页面。
- **结果要能复核**：同一个公式在浏览器里算一遍、在服务端再算一遍，两边必须得到同一个数，金额不能有二进制浮点的尾差。
- **公式要能被分析**：保存时要查出写错的字段名、互相引用的环；字段改名时要把公式里的引用一并改掉。

### 为什么不用 `eval`

[`eval`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/eval) 与 `new Function` 执行的是完整的 JavaScript：公式能访问全局对象、沿原型链改写内置对象、写出死循环，宿主只能事后补救。它的结果还继承了 JavaScript 的隐式转换（`'1' + 1` 是 `'11'`）与二进制浮点（`0.1 + 0.2` 是 `0.30000000000000004`），换一种语言就复现不出来。

受限表达式反过来设计：

- **模板只是数据。** 不使用 `eval`、`new Function`；没有赋值、循环、方法调用或任何能执行宿主代码的语法，能调用的只有函数表里登记的函数。
- **结果确定。** 同样的语法树、同样的数据、同样的函数表与当前时间，永远得到同样的结果。语言本身不读时钟、不读随机数，`NOW()` 只返回宿主传入的时间。
- **类型规则写死。** 没有隐式转换：`'1' + 1` 是类型错误；条件必须是布尔或 `null`，没有「真值」「假值」。
- **数值是十进制。** `0.1 + 0.2 == 0.3` 为真，金额计算没有尾差。
- **有界。** 源码长度、语法树深度、求值步数、字符串长度都有上限，任何输入都在有界的时间与内存内结束。
- **可在其他语言复刻。** 数值、日期、字符串的每一条规则都不依赖 JavaScript 引擎的实现细节，仓库里附带跨实现一致性用例。
- **问题只给码与位置。** 解析、检查、求值的问题都是 `{ code, start, end, data? }`，不带文案，界面按问题码自己组织提示语。

### 取舍

| 方案 | 代价 | 适合 |
| --- | --- | --- |
| `eval` / `new Function` | 安全边界无法收住；不能静态检查；结果依赖隐式转换与二进制浮点 | 只执行开发者自己写死的代码，不接受任何外来输入 |
| 用 JSON 对象拼规则（`{ op: "add", args: [...] }`） | 写起来冗长，业务人员读不懂；仍要自己写求值器 | 规则全部由可视化界面生成、从不手写 |
| 受限表达式 | 只能用登记过的函数；没有循环、变量声明与方法调用；十进制运算比原生数字慢 | 使用者手写公式与条件，宿主要检查、要复核、要分析依赖 |

**何时用**：公式与条件来自模板、配置或使用者输入；需要前后端一致的金额与日期计算；需要在保存时检查公式。

**何时别用**：逻辑需要循环、递归或调用外部接口（写成宿主函数或交给后端）；只是在文字里嵌几个字段（用下文的[文本模板](#文本模板)）；只是从选项里选一个值（用选择器，不需要公式）。

## 安装

安装任意一个适配器即自动获得它：`@xihan-ui/headless` 与三个适配器都依赖它。只用表达式、不用组件时，也可以单独安装：

```bash
pnpm add @xihan-ui/expression
```

零运行时依赖，import 无副作用，不碰 DOM，浏览器与 Node.js 18 以上都能运行。

## 管线

> 图：源码先经词法与语法变成语法树，静态检查只看语法树，求值时才读数据，结果再按需转成普通 JS 值

| 步骤 | 函数 | 结果 |
| --- | --- | --- |
| 解析 | `parse(source, options?)` | `{ ok: true, ast }` 或 `{ ok: false, issue }`，只报第一条问题 |
| 静态检查 | `check(ast, options?)` | 问题数组：结构、深度、禁止的成员名、未知标识符、未知函数、实参个数；没有问题时为空数组 |
| 解析并检查 | `compile(source, options?)` | `{ ok: true, ast }` 或 `{ ok: false, issues }`，失败时带全部问题 |
| 求值 | `evaluate(ast, scope?, options?)` | `{ ok: true, value }` 或 `{ ok: false, issue }` |

这几个函数对表达式和数据的问题一律以结果返回，从不抛异常；只有调用方式本身写错（上限不是正整数、函数表不是 `createFunctionTable` 创建的、`now` 不是 `ExprDate`、作用域不是普通对象）才抛 `TypeError`。

```ts
import { check, evaluate, parse, toPlain } from "@xihan-ui/expression";

const parsed = parse("price * qty");
if (parsed.ok) {
  check(parsed.ast, { identifiers: ["price", "qty"] }); // []
  const result = evaluate(parsed.ast, { price: 1.5, qty: 2 });
  if (result.ok)
    toPlain(result.value); // 3
}
```

### 选项

| 选项 | 用于 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `maxLength` | `parse` `compile` | 10000 | 源码长度上限（UTF-16 码元） |
| `maxDepth` | `parse` `check` `compile` `evaluate` | 100 | 语法树深度上限；求值时也约束嵌套数据的层数 |
| `identifiers` | `check` `compile` | 不检查 | 已知的顶层名字：`Iterable<string>` 或 `(name) => boolean`；给出时，不在其中的名字报 `XH_EXPR_UNKNOWN_IDENTIFIER` |
| `functions` | `check` `compile` `evaluate` | 全部内置函数 | `createFunctionTable` 创建的函数表；检查与求值要用同一张 |
| `now` | `evaluate` | 不提供 | 当前时间，`ExprDate` 或 `null`；`NOW()` / `TODAY()` 读它 |
| `maxSteps` | `evaluate` | 100000 | 求值步数：每个节点一步，遍历列表时每个元素再一步 |
| `maxStringLength` | `evaluate` | 100000 | 字符串结果长度上限 |

`scope` 是普通对象（原型是 `Object.prototype` 或 `null`）或 `ExprRecord`，顶层键就是表达式里能用的名字；不传时是空作用域。作用域本身传了类实例这类对象时抛 `TypeError`，与选项写错同属调用方的错误；作用域里面的字段不可表示时则照常以问题返回。

### 语法树

语法树的每个节点都是冻结的普通对象，带源码区间 `start` / `end`（UTF-16 码元偏移，左闭右开，与 JavaScript 字符串下标一致），可以直接 `JSON.stringify` 存进模板或跨端传输。

| `type` | 字段 | 对应写法 |
| --- | --- | --- |
| `Literal` | `value`：`null`、布尔或字符串 | `null` `true` `'abc'` |
| `Number` | `value`：规范十进制文本 | `1.5` `1e3`（存为 `"1000"`） |
| `Array` | `elements` | `[a, b]` |
| `Identifier` | `name` | `price`、`` `订单 金额` `` |
| `Member` | `object`、`property` | `a.b` |
| `Index` | `object`、`index` | `a[0]`、`a['b']` |
| `Unary` | `operator`（`-` `!`）、`argument` | `-a`、`!a` |
| `Binary` | `operator`（算术与比较）、`left`、`right` | `a + b`、`a < b` |
| `Logical` | `operator`（`&&` `\|\|`）、`left`、`right` | `a && b` |
| `Conditional` | `test`、`consequent`、`alternate` | `a ? b : c` |
| `Call` | `callee`（保留源码里的大小写）、`arguments` | `SUM(a, b)` |

来自不可信来源的语法树先过 `check`；`evaluate` 自身也逐节点校验结构，伪造的节点报 `XH_EXPR_INVALID_AST`，`callee` 写成 `constructor` 这类名字也只会查函数表、报 `XH_EXPR_UNKNOWN_FUNCTION`，不会越权执行。

## 语法

### 文法

```text
expression   = conditional
conditional  = or [ "?" conditional ":" conditional ]          右结合
or           = and { "||" and }
and          = equality { "&&" equality }
equality     = relational [ ("==" | "!=") relational ]          不能连写
relational   = additive [ ("<" | "<=" | ">" | ">=") additive ]  不能连写
additive     = multiplicative { ("+" | "-") multiplicative }
multiplicative = unary { ("*" | "/" | "%") unary }
unary        = ("-" | "!") unary | postfix
postfix      = primary { "." name | "[" expression "]" }
primary      = number | string | "true" | "false" | "null"
             | identifier | call | "(" expression ")" | "[" [ expression { "," expression } ] "]"
call         = function-name "(" [ expression { "," expression } ] ")"
```

### 运算符与优先级

从低到高：

| 优先级 | 运算符 | 结合 | 说明 |
| --- | --- | --- | --- |
| 1 | `c ? a : b` | 右 | 条件 |
| 2 | `\|\|` | 左 | 短路或 |
| 3 | `&&` | 左 | 短路与 |
| 4 | `==` `!=` | 不能连写 | 相等 |
| 5 | `<` `<=` `>` `>=` | 不能连写 | 比较 |
| 6 | `+` `-` | 左 | 加减、字符串拼接 |
| 7 | `*` `/` `%` | 左 | 乘、除、截断取余 |
| 8 | 一元 `-` `!` | 右 | 取负、取反：`-2 * 3` 是 `(-2) * 3` |
| 9 | `.name` `[expr]` `NAME(…)` | 左 | 成员、下标、函数调用 |

没有幂运算符（用 `POWER`），没有 `=`、`&`、`|` 单字符运算符，写错时在该字符处报 `XH_EXPR_UNEXPECTED_CHARACTER`。`a < b < c`、`a == b == c` 报 `XH_EXPR_CHAINED_COMPARISON`，要写成 `a < b && b < c`。

### 词法

- **数字**：`12`、`1.5`、`1e3`、`2.5E-4`。必须以数字开头（`.5` 报 `XH_EXPR_UNEXPECTED_TOKEN`），没有负数字面量，`-1` 是一元负号作用于 `1`。数字后紧跟名字字符（`12px`）报 `XH_EXPR_INVALID_NUMBER`。
- **字符串**：单引号或双引号，转义只有 `\\` `\'` `\"` `\n` `\r` `\t` `\uXXXX`，其余反斜杠组合报 `XH_EXPR_INVALID_ESCAPE`。
- **标识符**：ASCII 字母、`_`、`$` 开头，后接字母、数字、`_`、`$`；中文等非 ASCII 字符可直接使用（`订单金额 + 1`），但全角标点、全角空格、通用标点区不算标识符字符，误输入时报 `XH_EXPR_UNEXPECTED_CHARACTER`。名字含空格等字符时用反引号括起：`` `订单 金额` ``，反引号内只转义 `` \` `` 与 `\\`，空反引号报 `XH_EXPR_INVALID_IDENTIFIER`。点号后的成员名同样可以用反引号。
- **关键字**：只有小写的 `true`、`false`、`null`，`TRUE` 是普通标识符。
- **函数名**：ASCII 字母或 `_` 开头，后接字母、数字、`_`，查找不区分 ASCII 大小写，`sum(...)` 与 `SUM(...)` 相同。只能直接调用函数名，`a.b()`、`(f)()` 报 `XH_EXPR_INVALID_CALLEE`。
- **列表字面量**：`[1, 2, 3]`，不允许末尾多一个逗号。
- **空白**：空格、制表、换行、回车、垂直制表、换页、不换行空格（U+00A0）、全角空格（U+3000）、BOM。

## 值与类型

| 类型 | 说明 | 来自宿主数据 |
| --- | --- | --- |
| `null` | 缺失 | `null`、`undefined`、不存在的字段 |
| `boolean` | 布尔 | 布尔 |
| `number` | 十进制数，见[数值](#数值) | 有限的 JS 数字（取最短往返十进制表示）、`bigint`、`ExprNumber` |
| `string` | 字符串 | 字符串 |
| `date` | 不带时区的日期时间，见[日期](#日期) | 只接受 `ExprDate`；文本日期在表达式里用 `TO_DATE` 转换 |
| `list` | 只读列表 | 数组 |
| `record` | 只读记录 | 原型是 `Object.prototype` 或 `null` 的普通对象 |

`NaN`、`Infinity`、`Date`、`Map`、函数、类实例等不可表示，读到时报 `XH_EXPR_UNSUPPORTED_VALUE`。宿主数据按需转换，只读自有、可枚举的数据属性：原型链上的成员、getter 都读不到，也不会被触发。

`__proto__`、`constructor`、`prototype` 三个名字一律禁止，作标识符、点号成员或下标（含运行时算出的下标）时报 `XH_EXPR_FORBIDDEN_MEMBER`。

## 运算规则

| 运算 | 规则 |
| --- | --- |
| `+` `-` `*` `/` `%` | 两侧都是数字；`+` 另允许两侧都是字符串（拼接）。`%` 是截断取余，符号随被除数（`-7 % 3` 得 `-1`）。除数为 0 报 `XH_EXPR_DIVISION_BY_ZERO` |
| 一元 `-` | 数字取反 |
| `==` `!=` | 任意类型；类型不同即不等（`1 == '1'` 为假）；数字按数值、日期按时刻、列表逐项、记录按字段集合深比较 |
| `<` `<=` `>` `>=` | 两侧是同类的数字、字符串或日期；字符串按 UTF-16 码元比较 |
| `!` | 布尔取反 |
| `&&` `\|\|` | 短路：`false && x` 为 `false`、`true \|\| x` 为 `true`，都不求 `x` |
| `c ? a : b` | `c` 为 `true` 取 `a`，为 `false` 或 `null` 取 `b`，只求所选分支 |
| `a.b` | `a` 是记录时取字段，缺失得 `null`；`a` 是列表时逐元素取字段（投影），嵌套列表逐层投影 |
| `a[i]` | 列表取整数下标，越界或负数得 `null`，非整数报 `XH_EXPR_INVALID_INDEX`；记录取字符串键 |

运算数的类型不符时报 `XH_EXPR_TYPE_MISMATCH`，位置指向出错的那个运算数，`data` 带 `operator` 与实际类型 `actual`：`'1' + 1` 报在 `1` 上，`data` 为 `{ operator: "+", actual: "number" }`。

投影让子表合计可以直接写：数据 `{ order: { items: [{ amount: 10 }, { amount: 20.5 }] } }` 上，`order.items.amount` 得 `[10, 20.5]`，`SUM(order.items.amount)` 得 `30.5`。

### 空值处理

`null` 表示「没有值」，规则按位置统一：

| 位置 | 遇到 `null` |
| --- | --- |
| 算术、一元 `-`、比较、`!` | 结果为 `null`（`null + 1`、`null < 1` 都是 `null`） |
| `==` `!=` | 照常比较：`null == null` 为真，`null == 0` 为假 |
| `&&` `\|\|` | 三值逻辑：`null && false` 为 `false`，`null \|\| true` 为 `true`，其余含 `null` 的组合为 `null` |
| `?:`、`IF` | 条件为 `null` 走否定分支 |
| `a.b`、`a[i]` | `a` 或 `i` 为 `null` 时得 `null` |
| 大多数函数 | 任一实参为 `null` 时结果为 `null` |
| 聚合函数 | 跳过 `null`：`SUM(1, null, 2)` 得 `3` |
| 例外 | `COALESCE`、`ISBLANK` 专门处理 `null`；`CONCAT`、`TEXT` 把 `null` 写成空串；`CONTAINS(列表, null)` 查列表里有没有 `null` |
| `conditionOf` | `null` 算不成立 |

## 数值

数值是十进制：值为「系数 × 10^指数」。

- 每个运算结果保留 34 位有效数字，超出部分按**四舍六入五成双**舍入：35 位的 `12345678901234567890123456789012345` 存成 `12345678901234567890123456789012340`。除法、平方根先求足够多位再舍入一次，结果是正确舍入的：`2 / 3` 得 `0.6666666666666666666666666666666667`。
- 绝对值必须小于 10^65，否则报 `XH_EXPR_NUMBER_OVERFLOW`；最小非零绝对值是 10^-64，更小的部分按同一规则舍入，可能得到 0（`1e-65` 得 `0`）。
- 规范文本不用科学计数法、不带多余的 0：`1.50` 写作 `1.5`，`1e3` 写作 `1000`，`-0` 写作 `0`。
- `ROUND` 用**四舍五入**（远离零，`ROUND(-2.5)` 得 `-3`），`FLOOR` 向负无穷，`CEIL` 向正无穷，`TRUNC` 向零；位数可为负数，表示舍到十位、百位（`ROUND(1234.5678, -2)` 得 `1200`）。
- 来自宿主的 JS 数字先取最短往返十进制表示：`0.1` 就是十进制的 0.1，所以作用域 `{ a: 0.1, b: 3 }` 上 `a * b` 得 `0.3`，而 JavaScript 里 `0.1 * 3` 是 `0.30000000000000004`。

`ExprNumber` 可在宿主代码里使用：

| 成员 | 说明 |
| --- | --- |
| `ExprNumber.parse(text)` | 按十进制文本解析，接受 `-12.5`、`1e3`、`.5`；不合法或超出范围时返回 `null` |
| `ExprNumber.fromJs(value)` | 由 JS 数字转换，取最短往返表示；非有限数或超出范围时返回 `null` |
| `coefficient` / `exponent` | 只读的系数（`bigint`）与指数：`1.50` 是 `15` 与 `-1` |
| `sign` / `isInteger` | 符号（-1、0、1）与是否整数 |
| `compare(other)` / `equals(other)` | 比较大小、判断相等 |
| `toString()` / `toJSON()` | 规范文本 |
| `toJs()` | 最接近的 JS 数字 |

## 日期

日期不带时区，精确到毫秒，范围 0001-01-01 至 9999-12-31，按[前推格里历](https://zh.wikipedia.org/wiki/%E5%85%AC%E5%8E%86)计算，不经过运行环境的时区。

- 规范文本：零点时是 `YYYY-MM-DD`，否则是 `YYYY-MM-DDTHH:mm:ss`，毫秒不为 0 时再带 `.SSS`。
- `TO_DATE` 接受 `YYYY-MM-DD`，可带 `T` 或空格分隔的 `HH:mm`、`HH:mm:ss`、`HH:mm:ss.fff`（小时两位，小数 1 至 9 位，截到毫秒）；时间后可带 `Z` 或 `±HH:mm` 偏移，偏移被丢弃，保留墙钟时间：`TO_DATE('2026-10-16T08:30:00+08:00')` 得 `2026-10-16T08:30:00`。不合法得到 `null`。
- 按月、按年加减时，日号超过目标月的天数就取月末：`DATE_ADD(DATE(2026, 1, 31), 1, 'month')` 得 `2026-02-28`。
- `DATE_DIFF` 数完整单位，带符号，向零截断；按月计时，从起点加上该月数仍不超过终点才算一个完整的月。

`ExprDate` 在宿主代码里构造与读取日期：

| 成员 | 说明 |
| --- | --- |
| `ExprDate.fromParts(年, 月, 日, 时?, 分?, 秒?, 毫秒?)` | 任一部分不是整数或越界（含 2 月 30 日）时返回 `null` |
| `ExprDate.parse(text)` | 规则同 `TO_DATE` |
| `ExprDate.fromEpochMilliseconds(ms)` | 距 1970-01-01T00:00:00 的毫秒数，不经过时区 |
| `epochMilliseconds` / `parts` / `weekday` | 毫秒数、各组成部分、ISO 星期（周一为 1） |
| `compare(other)` / `equals(other)` / `toString()` | 比较先后、判断相等、规范文本 |

当前时间由宿主经 `evaluate` 的 `now` 选项（或引擎的 `now`）传入：取哪个时区的墙钟时间由宿主决定。

## 字符串

- `LEN`、`LEFT`、`RIGHT`、`MID` 按 Unicode 码点计数与截取，一个表情符号算一个字符（`LEN('a😀b')` 得 `3`）；落单的代理项也算一个。
- `UPPER`、`LOWER` 只转换 ASCII 字母，其余字符原样保留。
- `TRIM` 去掉的空白与词法中的空白是同一集合，全角空格也会去掉。
- 字符串结果长度超过 `maxStringLength` 报 `XH_EXPR_STRING_TOO_LONG`；`REPLACE` 在分配之前就按结果长度判断。

## 内置函数

除特别说明，任一实参为 `null` 时结果为 `null`。实参类型不符报 `XH_EXPR_TYPE_MISMATCH`，取值不合法报 `XH_EXPR_INVALID_ARGUMENT`，位置都指向那个实参，`data` 带 `function` 与 `index`（第几个实参，从 0 起）。实参个数不对在检查阶段就报 `XH_EXPR_ARGUMENT_COUNT`。

### 逻辑与空值

| 函数 | 说明 | 例 |
| --- | --- | --- |
| `IF(条件, 是[, 否])` | 只求所选分支；条件为 `null` 取「否」，缺省的「否」是 `null` | `IF(false, 1)` 得 `null` |
| `COALESCE(值, …)` | 第一个非 `null` 的值，全为 `null` 时为 `null` | `COALESCE(null, null, 3)` 得 `3` |
| `ISBLANK(值)` | `null`、空串、空列表为 `true` | `ISBLANK(0)` 得 `false` |

### 数学

| 函数 | 说明 | 例 |
| --- | --- | --- |
| `ABS(x)` | 绝对值 | `ABS(-3)` 得 `3` |
| `ROUND(x[, 位数])` | 四舍五入，位数缺省 0，取 -64 至 64 的整数 | `ROUND(2.5)` 得 `3` |
| `FLOOR(x[, 位数])` / `CEIL(x[, 位数])` / `TRUNC(x[, 位数])` | 向下、向上、向零 | `TRUNC(-1.57, 1)` 得 `-1.5` |
| `SQRT(x)` | 平方根，负数报不合法实参 | `SQRT(2)` 得 `1.414213562373095048801688724209698` |
| `POWER(x, n)` | 整数次幂，`n` 取 -999 至 999 的整数 | `POWER(2, -2)` 得 `0.25` |

### 聚合

实参里的列表递归展开，`null` 跳过。

| 函数 | 说明 | 例 |
| --- | --- | --- |
| `SUM(…)` | 数字之和，没有数时为 0 | `SUM([])` 得 `0` |
| `AVG(…)` | 平均值，没有数时为 `null` | `AVG([1, 2, 3])` 得 `2` |
| `COUNT(…)` | 非 `null` 值的个数，任意类型 | `COUNT(1, null, 'a', [2, null])` 得 `3` |
| `MIN(…)` / `MAX(…)` | 同类的数字、字符串或日期中的极值，没有值时为 `null` | `MAX('a', 'b')` 得 `'b'` |

### 文本

| 函数 | 说明 | 例 |
| --- | --- | --- |
| `CONCAT(值, …)` | 按规范文本拼接，`null` 是空串；列表与记录报类型不符 | `CONCAT('a', 1, null, true)` 得 `'a1true'` |
| `TEXT(值)` | 规范文本，`null` 是空串 | `TEXT(1.50)` 得 `'1.5'` |
| `LEN(s)` | 码点个数 | `LEN('a😀b')` 得 `3` |
| `LEFT(s, n)` / `RIGHT(s, n)` | 前 / 后 `n` 个码点 | `LEFT('a😀b', 2)` 得 `'a😀'` |
| `MID(s, 起点, 长度)` | 起点从 1 开始 | `MID('abcdef', 2, 3)` 得 `'bcd'` |
| `UPPER(s)` / `LOWER(s)` / `TRIM(s)` | 只转 ASCII 大小写；去首尾空白 | `UPPER('aßé')` 得 `'Aßé'` |
| `CONTAINS(s, 子串)` / `CONTAINS(列表, 值)` | 子串包含，或列表成员（按 `==` 比较）；列表时允许查 `null` | `CONTAINS([1, 2, null], null)` 得 `true` |
| `STARTS_WITH(s, 前缀)` / `ENDS_WITH(s, 后缀)` | 前后缀判断 | `STARTS_WITH('abc', 'ab')` 得 `true` |
| `REPLACE(s, 查找, 替换)` | 全部替换，按字面文本匹配；查找串不能为空 | `REPLACE('a-b-c', '-', '/')` 得 `'a/b/c'` |
| `SPLIT(s, 分隔符)` | 拆成字符串列表；分隔符不能为空 | `SPLIT('a,b,,c', ',')` 得 `['a', 'b', '', 'c']` |
| `JOIN(列表[, 分隔符])` | 元素按规范文本拼接，`null` 是空串；分隔符缺省是空串 | `JOIN(['a', 'b'], ', ')` 得 `'a, b'` |
| `FORMAT_NUMBER(x, 小数位[, 千分位])` | 四舍五入到 0 至 34 位小数并补齐 0；千分位用 `,`，小数点用 `.`，与语言环境无关 | `FORMAT_NUMBER(1234567.891, 2, true)` 得 `'1,234,567.89'` |
| `TO_NUMBER(值)` | 去首尾空白后按十进制文本解析，不合法得到 `null`；不接受千分位、十六进制、`Infinity`；数字原样返回 | `TO_NUMBER(' 12.50 ')` 得 `12.5` |

### 日期

| 函数 | 说明 | 例（`now` 为 2026-10-16 09:30） |
| --- | --- | --- |
| `NOW()` / `TODAY()` | 宿主传入的当前时间 / 当天零点；没有传入时报 `XH_EXPR_NOW_UNAVAILABLE` | `TODAY()` 得 `2026-10-16` |
| `DATE(年, 月, 日[, 时, 分, 秒, 毫秒])` | 各部分必须是范围内的整数 | `DATE(2026, 2, 29)` 报不合法实参 |
| `TO_DATE(值)` | 文本转日期，不合法得到 `null`；日期原样返回 | `TO_DATE('16/10/2026')` 得 `null` |
| `YEAR` `MONTH` `DAY` `HOUR` `MINUTE` `SECOND`（日期） | 取组成部分 | `HOUR(NOW())` 得 `9` |
| `WEEKDAY(日期)` | ISO 星期：周一为 1，周日为 7 | `WEEKDAY(DATE(2026, 10, 18))` 得 `7` |
| `DATE_ADD(日期, n, 单位)` | 单位是 `'year'` `'month'` `'week'` `'day'` `'hour'` `'minute'` `'second'`，`n` 是整数 | `DATE_ADD(DATE(2026, 10, 16), -2, 'week')` 得 `2026-10-02` |
| `DATE_DIFF(起, 止, 单位)` | 完整单位数，带符号 | `DATE_DIFF(DATE(2026, 3, 1), DATE(2026, 1, 1), 'day')` 得 `-59` |
| `FORMAT_DATE(日期, 模式)` | 占位符 `yyyy yy MM M dd d HH H mm m ss s SSS`；单引号括起的内容原样输出，`''` 输出一个单引号 | `FORMAT_DATE(NOW(), 'yyyy年M月d日 HH:mm')` 得 `'2026年10月16日 09:30'` |

## 注入引擎

打印、流程、表单、报表四款设计器不直接调用上面三步，而是接收一个形状统一的引擎，由宿主注入：

```ts
interface ExpressionEngine {
  compile: (source: string, options?: { identifiers?: Iterable<string> | ((name: string) => boolean) }) => EngineCompileResult;
}

type EngineCompileResult
  = | { ok: true; references: readonly string[]; evaluate: (scope: Readonly<Record<string, unknown>>) => EngineEvaluation }
    | { ok: false; issues: readonly ExpressionIssue[] };

type EngineEvaluation = { ok: true; value: unknown } | { ok: false; issue: ExpressionIssue };
```

`createExpressionEngine(options?)` 直接给出这个形状，宿主不必再写转接代码：

```ts
import { createExpressionEngine, ExprDate } from "@xihan-ui/expression";

const engine = createExpressionEngine({
  builtins: "all", // 或 "none"，或 ["SUM", "ROUND"] 这样的名单
  functions: [], // 宿主函数，见「扩展与二次开发」
  now: () => ExprDate.fromParts(2026, 10, 16, 9, 30), // 固定日期，或每次求值时调用的函数
  limits: { maxSteps: 50000 },
});

const compiled = engine.compile("price * qty", { identifiers: ["price", "qty"] });
if (compiled.ok) {
  compiled.references; // ["price", "qty"]
  compiled.evaluate({ price: 1.5, qty: 2 }); // { ok: true, value: 3 }
}
```

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `builtins` | `"all"` | 启用的内置函数：`"all"`、`"none"` 或名单（不区分大小写）；名单里有不存在的函数时抛 `TypeError` |
| `functions` | 无 | 宿主函数的定义数组，名字不得与已启用的内置函数重复 |
| `now` | 不提供 | `ExprDate`，或每次求值时调用、返回 `ExprDate` / `null` 的函数（返回别的值时那次求值抛 `TypeError`）；不提供时 `NOW()` / `TODAY()` 报问题 |
| `limits` | 见[上限](#上限) | `maxLength`、`maxDepth`、`maxSteps`、`maxStringLength` |

- `references` 是引用的顶层变量名，按源码顺序去重，不含函数名，用于依赖分析：`b + a.x + b + SUM(c)` 得 `["b", "a", "c"]`。
- `evaluate` 的结果是 `toPlain` 之后的普通 JS 值：数字转成 JS 数字，日期转成规范文本。结果里有不可表示的值或环时同样以问题返回。
- 同一个引擎按源码缓存语法树（有条数上限，最近用过的留下），检查与求值都不改动它；不同引擎互不影响。

> 图：宿主只建一个引擎，编辑时、运行时与保存时共用；服务端用同一套选项再建一个引擎复核

模板里的表达式以源码字符串保存，求值处还有两步四款都要做，由两个函数直接给出：

```ts
import { conditionOf, evaluateSource } from "@xihan-ui/expression";

const cache = new Map(); // 一轮批量求值建一个，同一源码只编译一次
const outcome = evaluateSource(engine, "qty > 0", { qty: 3 }, cache); // { ok: true, value: true }
conditionOf(outcome); // true
```

- `evaluateSource(engine, source, scope, cache?)`：编译后求值；编译失败时以第一条问题作为求值失败返回，形状与 `evaluate` 的结果相同。不传 `cache` 时每次都编译（引擎仍会缓存语法树）。
- `conditionOf(evaluation)`：把求值结果解释成条件。`true` 成立，`false` 与 `null` 不成立（与 `?:`、`IF` 中 null 走否定分支一致），其余结果为 `'not-boolean'`，求值失败为 `'failed'`。联动、网关、条件格式、显隐等条件位置都按这一条判定，后两种结果由宿主报成问题。

## 依赖排序

计算字段、联动赋值这类「名字 = 表达式」会互相引用，要按依赖先后求值，并在保存模板时查出循环：

```ts
import { checkExpressions, evaluatePlan, planExpressions } from "@xihan-ui/expression";

const entries = [
  { name: "total", expression: "subtotal + tax" },
  { name: "tax", expression: "subtotal * 0.1" },
  { name: "subtotal", expression: "price * qty" },
];

const plan = planExpressions(engine, entries, { identifiers: ["price", "qty"] });
if (plan.ok)
  evaluatePlan(plan.steps, { price: 10, qty: 3 }); // { ok: true, values: { subtotal: 30, tax: 3, total: 33 } }

checkExpressions(engine, entries, { identifiers: ["price"] });
// [{ code: "XH_EXPR_UNKNOWN_IDENTIFIER", start: 8, end: 11, data: { name: "qty" }, name: "subtotal" }]
```

- `planExpressions(engine, entries, { identifiers? })`：编译每个条目并按相互引用排序，被引用的排在前面，互不相关的保持输入顺序。有问题时 `ok` 为 `false`，一次给出全部问题，不给步骤。
- 问题有三类：条目编译不通过（带条目名 `name` 与引擎给出的问题码、源码区间）；两个条目同名（`XH_EXPR_DUPLICATE_NAME`）；循环引用（`XH_EXPR_CYCLE`，`names` 按引用顺序列出环上的名字，同一个环只报一次，自己引用自己也算）。`a = b + 1`、`b = a + 1`、`c = c` 三条得到两条问题：`{ code: "XH_EXPR_CYCLE", names: ["a", "b"] }` 与 `{ code: "XH_EXPR_CYCLE", names: ["c"] }`。
- `identifiers` 是表达式之外可引用的名字，各条目自己的名字总是已知；不给时不检查未知名字。
- `checkExpressions` 只返回问题，没有问题时为空数组。
- `evaluatePlan(steps, scope)`：按步骤依次求值，每一步可以引用 `scope` 与此前各步的结果，同名时以步骤结果为准；遇到求值失败即停，返回 `{ ok: false, name, issue }`。不修改 `scope`。

## 格式化

`formatValue(value, spec, { locale?, timeZone? })` 把值转成展示用的文本，四款设计器的数字、日期与金额展示共用它，[表格导出](./xlsx#格式说明换成格式代码)也按同一份格式说明换算 Excel 格式代码。数字类一律按十进制精确舍入：`1.005` 保留两位得到 `1.01`，`2.675` 得到 `2.68`。`null` 与 `undefined` 得到空串。

| spec | 说明 | 例 |
| --- | --- | --- |
| `{ kind: "number", decimals?, minDecimals?, maxDecimals?, grouping?, rounding? }` | `decimals` 固定小数位并补 0；或 `maxDecimals` 舍入后去掉末尾的 0、至少保留 `minDecimals` 位；都不给时不舍入 | `1234567.891` 按 `{ decimals: 2, grouping: true }` 得 `1,234,567.89` |
| `{ kind: "percent", …同上 }` | 乘 100 后按数字输出并接 `%` | `0.1234` 按 `{ decimals: 1 }` 得 `12.3%` |
| `{ kind: "date", pattern }` | 占位符同 `FORMAT_DATE` | `yyyy年M月d日` |
| `{ kind: "rmb-upper", rounding? }` | 人民币大写，舍入到分，用「元」不用「圆」 | `1001.5` 得 `壹仟零壹元伍角`，`100000` 得 `壹拾万元整` |
| `{ kind: "numeral", style }` | 整数的字形：`roman-upper` / `roman-lower` 罗马数字，`cn-lower` / `cn-upper` 中文小写 / 大写数字 | `1994` 得 `MCMXCIV`，`110` 得 `一百一十` / `壹佰壹拾`，`15` 得 `十五` |

- **舍入方式** `rounding`：`half-up`（四舍五入，缺省）、`half-even`、`floor`、`ceil`、`down`。
- **数字输入**：`ExprNumber`、有限的 JS 数字（取最短往返十进制表示）、`bigint`、十进制文本。注意 JS 里算好的 `0.1 + 0.2` 已经是 `0.30000000000000004`，不舍入时原样输出；要精确结果先在表达式里算。
- **日期输入**：`ExprDate`、日期文本、毫秒时间戳、`Date`。不带偏移的文本按墙钟时间原样输出；带偏移的文本在给了 `timeZone` 时换算到该时区，没给时保留它自己的墙钟时间；时间戳与 `Date` 换算到 `timeZone`，缺省 UTC。`"2026-10-16T08:30:00Z"` 按 `yyyy-MM-dd HH:mm`、`{ timeZone: "Asia/Shanghai" }` 得 `2026-10-16 16:30`。
- **`timeZone`**：取 `UTC`、`±HH:mm` 或 IANA 名称（如 `Asia/Shanghai`）。IANA 名称经运行环境的时区数据换算，不同环境的时区数据版本可能不同。
- **`locale`**：只决定小数点与千分位符号，数字始终是 ASCII 数字、每三位一组；不给时用 `.` 与 `,`。`1234.5` 按 `{ decimals: 2, grouping: true }`、`{ locale: "de-DE" }` 得 `1.234,50`。
- **人民币大写**：
  - 零的写法：段内连续的 0 只写一个「零」，整段为 0 时只在后面还有非零段时补「零」，如 `100010001` 得 `壹亿零壹万零壹元整`。
  - 角分：有角无分时不写「整」；无角有分时写「零×分」（`10.05` 得 `壹拾元零伍分`）；整数部分为 0 时省去「元」，如 `0.5` 得 `伍角`、`0.05` 得 `伍分`。
  - 范围：负数前加「负」（`-12.3` 得 `负壹拾贰元叁角`），金额绝对值须小于一亿亿。
- **数字字形**：只接受整数，小数报值不合法。罗马数字取 1 至 3999；中文数字的零写法同人民币大写，小写以「一十」开头时省去「一」（`10` 得 `十`、`100000` 得 `十万`），大写保留（`壹拾`），`0` 得 `零`，负数前加「负」，绝对值须小于一亿亿。
- **保存时校验**：`checkFormatSpec(spec, { kinds? })` 不抛异常，返回全部问题 `{ code, path }[]`，`path` 是出问题的那一项的键路径。问题码：不是普通对象 `XH_EXPR_FORMAT_INVALID_SPEC`；种类缺失、不认识或不在 `kinds` 里 `XH_EXPR_FORMAT_INVALID_KIND`；取值不合法或必填项缺失 `XH_EXPR_FORMAT_INVALID_OPTION`；`decimals` 与 `minDecimals` / `maxDecimals` 同给、或 `minDecimals` 大于 `maxDecimals` `XH_EXPR_FORMAT_CONFLICT`；该种类没有的键 `XH_EXPR_FORMAT_UNKNOWN_KEY`（`formatValue` 本身不理会多余的键）。图表数值这类只收数字的位置传 `kinds: ["number", "percent"]`。
- **属性面板的选项**：`FORMAT_KINDS`（全部种类）、`FORMAT_ROUNDINGS`（全部舍入方式，第一个是缺省）、`NUMERAL_STYLES`（全部字形），小数位上限是 `FORMAT_DECIMALS_LIMIT`（34）。
- **注入类型**：设计器把格式化作为注入项时用 `ValueFormatter` 声明，签名与 `formatValue` 相同（`(value, spec, options) => string`），宿主直接传 `formatValue`。
- **出错**：格式说明不合法时抛 `TypeError("XH_EXPR_FORMAT_INVALID_SPEC")`，值不合法时抛 `TypeError("XH_EXPR_FORMAT_INVALID_VALUE")`，大写金额、中文数字或罗马数字超出范围时抛 `TypeError("XH_EXPR_FORMAT_OUT_OF_RANGE")`。

## 文本模板

标题、说明文字、页眉页脚这类「文字里嵌几个数据」的位置用文本模板，占位里只写数据路径，不写表达式；需要计算的内容另用表达式算好再交给模板。它在 `@xihan-ui/core` 的子入口 `./template`，不依赖表达式：

```ts
import { fillTextTemplate, parseTextTemplate } from "@xihan-ui/core/template";

fillTextTemplate("订单 {{order.items[0].name}}，第 {{$page}} / {{$pages}} 页", { order: { items: [{ name: "笔" }] }, $page: 2, $pages: 7 });
// { text: "订单 笔，第 2 / 7 页", nonScalar: [] }

parseTextTemplate("{{ price * qty }}").issues; // [{ code: "invalid-path", start: 0, end: 17 }]
```

- **路径**：写法同 `@xihan-ui/core/json` 的 `formatJsonPath`，由 `parseJsonPath` 解析：标识符以 `.` 相连，下标写成 `[0]`，不是标识符的键写成 `["unit price"]`；`$` 开头的宿主变量与中文名都按普通键处理。占位两侧的空白忽略。属性面板校验路径用 `isJsonPathText`。
- **问题**：`parseTextTemplate` 返回 `{ segments, issues }`，一次给出全部问题，`{ code, start, end }` 的区间是整个占位；问题码为 `unclosed-placeholder`（没有闭合）、`empty-placeholder`（空占位）、`invalid-path`（路径不合法，写了表达式也是这一条，与 core/json 的 `JsonPathError` 同名同义）。有问题的占位按原样文本保留。解析结果可以直接交给 `fillTextTemplate`，反复填充时省去重复解析。
- **读值**：同 `getJsonAt`，只读自有属性，下标只读数组，读不到的路径得到空串。
- **显示**：缺省规则即导出的 `displayText(value)`：`null` 与 `undefined` 为空串，字符串原样，有限数字、布尔与 `bigint` 转字符串，非有限数字与无效日期为空串，`Date` 转 ISO 文本；对象与数组不能直接显示，`displayText` 返回 `undefined`，占位得到空串并按出现顺序记入 `nonScalar`。在模板之外显示单个数据值时直接调用 `displayText`，与模板保持一致。传 `display(value, path)` 可以换掉这套规则，返回 `undefined` 表示不能显示。
- **页码**：页码不另设记号，模板里放宿主变量 `$page` 与 `$pages` 的占位；要罗马数字或中文数字时，宿主先用 `formatValue(n, { kind: "numeral", style })` 转好再放进数据。

## 表达式输入框

让使用者手写公式时，用[表达式输入框](/components/expression-input)：它不内置任何表达式规则，检查交给宿主的 `check`，补全来自宿主的 `completions` 与函数表 `functions`。把同一个引擎接进去，输入框报出的问题与运行时完全一致：

```vue
<script setup lang="ts">
import type { ExpressionCompletion } from "@xihan-ui/core";
import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";
import { XhExpressionInputRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const fields: ExpressionCompletion[] = [
  { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
  { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
  { label: "applicant", kind: "variable", detail: "文本", description: "申请人" },
];

// 检查与补全用同一份名字：补全给出的名字，检查时不会被判为未知
const check = createExpressionCheck(createExpressionEngine(), {
  identifiers: fields.map(field => field.label),
});

const formula = ref("ROUND(amount * quantity, 2) + amont");
</script>

<template>
  <XhExpressionInputRoot
    v-model:value="formula"
    label="合计公式"
    :completions="fields"
    :check="check"
    placeholder="如 amount * quantity"
  />
  <p data-demo-output>值：{{ formula || "（空）" }}</p>
</template>
```

```tsx
import type { ExpressionCompletion } from "@xihan-ui/core";
import type { ReactNode } from "react";
import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";
import { XhExpressionInputRoot } from "@xihan-ui/react";
import { useState } from "react";

const fields: ExpressionCompletion[] = [
  { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
  { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
  { label: "applicant", kind: "variable", detail: "文本", description: "申请人" },
];

// 检查与补全用同一份名字：补全给出的名字，检查时不会被判为未知
const check = createExpressionCheck(createExpressionEngine(), {
  identifiers: fields.map(field => field.label),
});

export default function Demo(): ReactNode {
  const [formula, setFormula] = useState("ROUND(amount * quantity, 2) + amont");

  return (
    <>
      <XhExpressionInputRoot
        value={formula}
        onValueChange={details => setFormula(details.value)}
        label="合计公式"
        completions={fields}
        check={check}
        placeholder="如 amount * quantity"
      />
      <p data-demo-output>{`值：${formula || "（空）"}`}</p>
    </>
  );
}
```

```html
<!-- 只写元素本身：标题、外框、补全浮层与问题列表由元素照标准结构铺出 -->
<xh-expression-input
  id="expression-input-basic"
  label="合计公式"
  placeholder="如 amount * quantity"
  default-value="ROUND(amount * quantity, 2) + amont"
></xh-expression-input>
<p id="expression-input-basic-output" data-demo-output>值：ROUND(amount * quantity, 2) + amont</p>

<script type="module">
  import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";

  const fields = [
    { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
    { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
    { label: "applicant", kind: "variable", detail: "文本", description: "申请人" },
  ];

  const input = document.getElementById("expression-input-basic");
  const output = document.getElementById("expression-input-basic-output");

  input.completions = fields;
  // 检查与补全用同一份名字：补全给出的名字，检查时不会被判为未知
  input.check = createExpressionCheck(createExpressionEngine(), {
    identifiers: fields.map((field) => field.label),
  });
  input.addEventListener("value-change", (event) => {
    output.textContent = `值：${event.detail.value || "（空）"}`;
  });
</script>
```

::: code-group

```vue [Vue]
<script setup lang="ts">
import type { ExpressionCompletion } from "@xihan-ui/core";
import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";
import { XhExpressionInputRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const fields: ExpressionCompletion[] = [
  { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
  { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
];
// 检查与补全用同一份名字：补全给出的名字，检查时不会被判为未知
const check = createExpressionCheck(createExpressionEngine(), {
  identifiers: fields.map(field => field.label),
});
const formula = ref("ROUND(amount * quantity, 2)");
</script>

<template>
  <XhExpressionInputRoot v-model:value="formula" label="合计公式" :completions="fields" :check="check" />
</template>
```

```tsx [React]
import type { ExpressionCompletion } from "@xihan-ui/core";
import type { ReactNode } from "react";
import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";
import { XhExpressionInputRoot } from "@xihan-ui/react";
import { useState } from "react";

const fields: ExpressionCompletion[] = [
  { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
  { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
];
const check = createExpressionCheck(createExpressionEngine(), {
  identifiers: fields.map(field => field.label),
});

export default function FormulaField(): ReactNode {
  const [formula, setFormula] = useState("ROUND(amount * quantity, 2)");
  return (
    <XhExpressionInputRoot
      value={formula}
      onValueChange={details => setFormula(details.value)}
      label="合计公式"
      completions={fields}
      check={check}
    />
  );
}
```

```html [Web Components]
<xh-expression-input id="formula" label="合计公式" default-value="ROUND(amount * quantity, 2)"></xh-expression-input>

<script type="module">
  import { createExpressionCheck, createExpressionEngine } from "@xihan-ui/expression";

  const fields = [
    { label: "amount", kind: "variable", detail: "数字", description: "报销金额" },
    { label: "quantity", kind: "variable", detail: "数字", description: "数量" },
  ];
  const input = document.getElementById("formula");
  // check、completions、functions 是属性，不是 attribute
  input.completions = fields;
  input.check = createExpressionCheck(createExpressionEngine(), {
    identifiers: fields.map(field => field.label),
  });
</script>
```

:::

- `createExpressionCheck(engine, { identifiers? })` 返回同步、无副作用的 `(source) => issues`：编译失败时是全部问题，成功时为空数组，正好是输入框 `check` 要的形状。输入框按 `checkDelay`（缺省 150 毫秒）去抖调用，失焦时立即调用，值为空时不检查。
- `completions` 可以是静态列表（输入框按前缀过滤），也可以是函数 `({ source, caret, word, member }) => completions`，在 `$row.` 之后只列行内字段，见组件页的「成员补全」示例。
- `functions` 缺省是全部内置函数。引擎用了 `builtins` 名单或宿主函数时，用同样的选项建一张 `createFunctionTable({ builtins, functions })` 交给输入框，补全与检查才对得上；宿主函数给出 `params`，签名提示才有参数名。
- 问题码的说明文字在输入框的文案里：中文与英文语言包写全了全部 `XH_EXPR_` 问题码、参数名与内置函数说明，其余语言回落英文。

## 辅助函数

| 函数 | 说明 |
| --- | --- |
| `print(ast)` | 打印成规范源码：单引号字符串、最少的括号、运算符两侧各一个空格；结果再解析得到同一棵树。`IF(a>1,'x' ,b.c["d e"])` 打印成 `IF(a > 1, 'x', b.c['d e'])` |
| `collectReferences(ast)` | 按源码顺序列出字段引用的最长静态路径 `{ path, start, end }`。`a.b[c].d` 得到 `['a', 'b']` 与 `['c']`：数字下标与表达式下标截断路径，下标里的引用另行列出 |
| `renameReferences(source, rename, options?)` | 按引用改写源码，见下文「按引用改名」 |
| `toPlain(value)` | 转成 JSON 能表示的值：数字转 JS 数字，日期转规范文本，列表与记录深拷贝；嵌套超过 64 层（含环）抛 `RangeError` |
| `toExpressionValue(raw)` | 把宿主值转成表达式值，不可表示时抛 `TypeError("XH_EXPR_UNSUPPORTED_VALUE")` |
| `isExprValue(value)` / `typeOf(value)` | 是不是表达式值；值的类型名（`null` `boolean` `number` `string` `date` `list` `record`） |
| `ExprList` / `ExprRecord` | 只读列表与记录：`ExprList.of(values)`、`length`、`at(i)`、`toArray()`、可迭代；`ExprRecord.from(plainObject)`、`has(key)`、`get(key)`、`keys()` |
| `isPlainName(text)` | 能否不加反引号写成标识符：`isPlainName("订单")` 为真，`"a b"` 与 `"true"` 为假 |
| `scanTokens(source)` | 容错的词法扫描：把源码切成 `identifier`、`number`、`string`、`operator`、`punctuation` 与 `unknown` 六类词，遇到错误不中断，未闭合的字符串到源码末尾；给编辑器判断光标所在的词与着色 |
| `createExpressionCheck(engine, options?)` | 用引擎的 `compile` 做检查，见上一节 |
| `createFunctionTable(options?)` / `FunctionTable` / `DEFAULT_FUNCTION_TABLE` | 函数表，见下文「宿主函数」；`DEFAULT_FUNCTION_TABLE` 是只含全部内置函数的缺省表 |
| `DEFAULT_LIMITS` | 四个上限的缺省值 |

### 按引用改名

字段、参数改名时，用 `renameReferences` 把公式里对它的引用一并改掉：

```ts
import { renameReferences } from "@xihan-ui/expression";

renameReferences("IF($year > 2025, $row.amount, 0)", path =>
  path[0] === "$year" ? ["$fiscalYear", ...path.slice(1)] : undefined);
// { ok: true, source: "IF($fiscalYear > 2025, $row.amount, 0)", renamed: 1 }
```

- `rename` 收到每一处引用的路径（与 `collectReferences` 相同），返回新路径；返回 `undefined` 或原路径表示不改；返回的不是非空字符串数组时抛 `TypeError`。
- 只重写名字变了的那几段，其余源码一字不动：字符串字面量与函数名里的同名文字、空白、括号、原来的点号或下标写法都保留。
- 新名字不合标识符规则或是关键字时加反引号，写进字符串下标时按字符串转义：把 `a` 改成 `订单 金额`，`a.b + 'a'` 得 `` `订单 金额`.b + 'a' ``。改写后的源码再解析，引用路径就是 `rename` 给的新路径。
- 新路径更长时多出的段接成点号成员，更短时去掉多出的段。
- 不改入参。源码解析失败时返回 `{ ok: false, source, issue }`，`source` 原样不动，不做半截改写。

## 上限

| 选项 | 缺省 | 作用于 | 超出时 |
| --- | --- | --- | --- |
| `maxLength` | 10000 | 源码长度 | `XH_EXPR_TOO_LONG` |
| `maxDepth` | 100 | 语法树深度；求值时也约束嵌套数据的层数 | 解析与检查报 `XH_EXPR_TOO_DEEP`，求值报 `XH_EXPR_DEPTH_LIMIT` |
| `maxSteps` | 100000 | 求值步数：每个节点一步，遍历列表时每个元素再一步 | `XH_EXPR_STEP_LIMIT` |
| `maxStringLength` | 100000 | 字符串结果长度 | `XH_EXPR_STRING_TOO_LONG` |

这些上限让任何输入都在有界的时间与内存内结束：深层括号、超长源码、巨大的数字字面量、带环的数据、十万行的列表、层层嵌套的 `REPLACE` 都会以问题码返回，不会耗尽调用栈或内存。上限选项必须是正整数，否则抛 `TypeError`。

## 问题码

| 阶段 | 问题码 |
| --- | --- |
| 解析 | `XH_EXPR_EMPTY` `XH_EXPR_TOO_LONG` `XH_EXPR_TOO_DEEP` `XH_EXPR_UNEXPECTED_CHARACTER` `XH_EXPR_UNEXPECTED_TOKEN` `XH_EXPR_UNEXPECTED_END` `XH_EXPR_UNTERMINATED_STRING` `XH_EXPR_INVALID_ESCAPE` `XH_EXPR_INVALID_NUMBER` `XH_EXPR_INVALID_IDENTIFIER` `XH_EXPR_CHAINED_COMPARISON` `XH_EXPR_INVALID_CALLEE` `XH_EXPR_NUMBER_OVERFLOW` |
| 检查 | `XH_EXPR_UNKNOWN_IDENTIFIER` `XH_EXPR_UNKNOWN_FUNCTION` `XH_EXPR_ARGUMENT_COUNT` `XH_EXPR_FORBIDDEN_MEMBER` `XH_EXPR_INVALID_AST` `XH_EXPR_TOO_DEEP` `XH_EXPR_NUMBER_OVERFLOW` |
| 依赖排序 | `XH_EXPR_DUPLICATE_NAME` `XH_EXPR_CYCLE`，见[依赖排序](#依赖排序) |
| 求值 | `XH_EXPR_TYPE_MISMATCH` `XH_EXPR_INVALID_ARGUMENT` `XH_EXPR_INVALID_INDEX` `XH_EXPR_DIVISION_BY_ZERO` `XH_EXPR_NUMBER_OVERFLOW` `XH_EXPR_DATE_OUT_OF_RANGE` `XH_EXPR_STRING_TOO_LONG` `XH_EXPR_STEP_LIMIT` `XH_EXPR_DEPTH_LIMIT` `XH_EXPR_UNSUPPORTED_VALUE` `XH_EXPR_NOW_UNAVAILABLE` `XH_EXPR_FUNCTION_FAILED`，以及运行时遇到的 `XH_EXPR_UNKNOWN_FUNCTION` `XH_EXPR_ARGUMENT_COUNT` `XH_EXPR_FORBIDDEN_MEMBER` `XH_EXPR_INVALID_AST` |

`data` 里的键：`name`（标识符、函数或成员名）、`function`（出错的函数）、`index`（第几个实参，从 0 起）、`operator`、`actual`（实际类型或实参个数）、`min` / `max`（实参个数范围，或上限）、`char`（不认识的字符）、`kind` / `token`（意外的记号）。

```ts
compile("ROUND()").issues;
// [{ code: "XH_EXPR_ARGUMENT_COUNT", start: 0, end: 7, data: { name: "ROUND", min: 1, actual: 0, max: 2 } }]
```

## 大型项目建议

- **前端检查只是体验，服务端才是权威。** 公式与它的结果要入库、要参与审批或结算时，后端在 Node.js 里用同一个包、同一份宿主函数定义、同样的上限与时区重新编译、重新求值，不信任前端送上来的结果。宿主函数写成一个前后端共用的模块，两边登记同一份定义。后端不是 Node.js 时，按仓库里的[一致性用例](https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/engine/expression/tests/fixtures/conformance.json)逐条比对自己的实现：每条给出源码、可选的作用域与当前时间，以及期望的值（编码成 `number:0.3`、`date:2026-10-16` 这样的文本）或问题；按引用改写另有 `rename-references.json`。
- **一个应用建一个引擎。** 引擎按源码缓存语法树，到处新建会让缓存失效。按场景收窄能力时（如打印模板只允许格式化与文本函数）建几个各自 `builtins` 不同的引擎，按场景取用。
- **名字与函数都走白名单。** `identifiers` 与表达式输入框的补全同源，从数据模型生成；`builtins` 只开场景需要的函数。
- **保存时一次查全。** 保存模板时跑 `checkExpressions`（未知名字、依赖环）与 `checkFormatSpec`，把问题挂回对应的字段，不要等到运行时才报。
- **批量求值共用缓存。** 列表、报表逐行求值时，一轮建一个 `Map` 传给 `evaluateSource`；计算字段先 `planExpressions` 一次，再对每一行 `evaluatePlan`。
- **按数据量收紧上限。** 使用者能写公式的地方，`maxSteps` 按最大数据量估一个余量后收紧，失控的公式会以 `XH_EXPR_STEP_LIMIT` 结束，不会拖住页面。
- **改名要连公式一起改。** 数据模型改字段名时，对所有模板跑一遍 `renameReferences`，改不动（解析失败）的列出来人工处理。
- **时区由宿主统一。** `now` 是墙钟时间，前后端约定同一个时区再取值；日期字段以 `YYYY-MM-DD` 文本存储，表达式里用 `TO_DATE` 转换。

存源码还是存语法树：

| 存什么 | 代价 | 建议 |
| --- | --- | --- |
| 源码字符串 | 求值前要解析（引擎有缓存） | 缺省选择：人能读能改，四款设计器与表达式输入框都按源码工作，改名靠 `renameReferences` |
| 语法树 JSON | 体积大、不便人工修改；来自不可信来源时必须先 `check` | 只在需要跨端传递已解析结果、且两端都不想再解析时使用 |

更多大型项目的组织方式见[大型项目](/practice/large-project)。

## 扩展与二次开发

文法本身不能扩展：不能加运算符、关键字或语句。需要新能力时登记宿主函数。

### 宿主函数

```ts
import { compile, createFunctionTable, evaluate } from "@xihan-ui/expression";

const functions = createFunctionTable({
  functions: [
    {
      name: "MASK_PHONE",
      minArgs: 1,
      maxArgs: 1,
      params: ["phone"],
      call: ([phone], context) => {
        if (phone === null)
          return null;
        if (typeof phone !== "string")
          return context.typeMismatch(0);
        return phone.length === 11 ? `${phone.slice(0, 3)}****${phone.slice(7)}` : phone;
      },
    },
  ],
});

const compiled = compile("MASK_PHONE(phone)", { functions });
if (compiled.ok)
  evaluate(compiled.ast, { phone: "13812345678" }, { functions }); // { ok: true, value: "138****5678" }
```

- 名字是大写 ASCII 字母开头的 `A-Z`、`0-9`、`_`，不能与已启用的内置函数重名；`builtins` 选项可只启用部分内置函数（`["SUM", "IF"]`）或全部不启用（`"none"`）。名字、实参个数或 `params` 不合规时，`createFunctionTable` 抛 `TypeError`。
- `minArgs` 是非负整数，`maxArgs` 是不小于它的整数，`null` 表示不限个数。
- `call` 收到的是表达式值（数字是 `ExprNumber`，日期是 `ExprDate`），返回值可以是表达式值，也可以是能转换的 JS 值（数字、字符串、数组、普通对象）。
- `context.invalidArgument(i)`、`context.typeMismatch(i)` 返回失败标记，直接 `return` 即可，问题会定位到第 `i` 个实参上；抛出的异常记为 `XH_EXPR_FUNCTION_FAILED`。`context.now` 是宿主传入的当前时间。
- `call` 必须是纯函数：只依赖实参与 `context.now`，不读时钟、随机数或外部状态，否则「结果确定」的承诺不成立。需要外部数据时，宿主先取好放进作用域。
- `params` 是参数名，可省略：给出时是小写字母开头的英文键，互不重复，个数等于 `maxArgs`，不限个数时等于 `max(minArgs, 1)`，最后一个表示可重复。编辑器按键取显示文字，省略时显示为「参数 1」「参数 2」。内置函数的参数名都已给出，如 `IF` 是 `condition`、`whenTrue`、`whenFalse`。
- `check` 与 `evaluate` 都接受同一个 `functions` 选项；用引擎时，把定义数组交给 `createExpressionEngine({ functions })`。

### 自己做编辑器

不用表达式输入框、自己做公式编辑器时，下面几样足够：

- **着色**：`scanTokens(source)` 给出每个词的种类与区间，写错的地方也能继续着色。
- **签名提示**：`table.names` 列出全部函数名（按字母序），`table.lookup(name)` 返回 `{ name, minArgs, maxArgs, params }`，名字不区分大小写。
- **问题标注**：问题的 `start` / `end` 是 UTF-16 下标，可以直接给 `setSelectionRange` 或画下划线；说明文字按 `code` 与 `data` 自己组织。
- **格式整理**：`print(ast)` 给出统一写法的源码。

## 常见问题

::: details `'1' + 1` 为什么报错，不是 `'11'`？
语言没有隐式转换。要拼接写 `CONCAT('1', 1)` 或 `TEXT(1)`；要相加先 `TO_NUMBER('1') + 1`。
:::

::: details 求值结果交给 JS 之后为什么又不精确了？
`toPlain` 与引擎的 `evaluate` 把十进制数转成最接近的 JS 数字，超过 JS 数字精度的位会丢：`1 / 3` 的规范文本有 34 位，转成 JS 数字只剩 `0.3333333333333333`；很大的 `bigint` 也一样。要保留全部位数时用 `evaluate` 拿到 `ExprNumber`，调用 `toString()`。
:::

::: details 条件写成 `qty` 为什么不生效？
条件必须是布尔或 `null`。`qty` 是数字，`conditionOf` 返回 `'not-boolean'`，`IF` 与 `?:` 报 `XH_EXPR_TYPE_MISMATCH`。写成 `qty > 0`。
:::

::: details `NOW()` 报 `XH_EXPR_NOW_UNAVAILABLE`？
没有传当前时间。给 `evaluate` 传 `now: ExprDate.fromParts(…)`，或给引擎传 `now: () => …`。
:::

::: details 作用域里放了 `Date`，为什么报 `XH_EXPR_UNSUPPORTED_VALUE`？
`Date` 带时区语义，表达式不接受。放 `ExprDate`，或放 `YYYY-MM-DD` 文本、在表达式里用 `TO_DATE` 转换。`Map`、类实例、函数同理，要先转成普通对象与数组。
:::

::: details 字段名带空格或连字符怎么写？
用反引号括起：`` `unit price` * qty ``、`` row.`order-no` ``；或用字符串下标 `row['order-no']`。中文名不需要括起。
:::

## 状态

这个包在[版本政策](/guide/versioning#实验)里属于实验级：四款设计器接入期间，内置函数表与宿主函数的上下文仍会补充，破坏性变更可能出现在 minor 中。文法与求值语义的修改同步更新一致性用例，并在[更新日志](/changelog)中逐条列出。

## 延伸阅读

- [eval()](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/eval)：MDN 上关于直接执行代码的风险说明。
- [抽象语法树](https://zh.wikipedia.org/wiki/%E6%8A%BD%E8%B1%A1%E8%AA%9E%E6%B3%95%E6%A8%B9)与[递归下降解析器](https://zh.wikipedia.org/wiki/%E9%80%92%E5%BD%92%E4%B8%8B%E9%99%8D%E8%A7%A3%E6%9E%90%E5%99%A8)：解析阶段的两个基本概念。
- [IEEE 754](https://zh.wikipedia.org/wiki/IEEE_754)：二进制浮点为什么算不准 `0.1 + 0.2`，以及十进制浮点格式。
- [舍入](https://zh.wikipedia.org/wiki/%E6%8D%A8%E5%85%A5)：四舍五入、四舍六入五成双等舍入方式的定义。
- [表达式输入框](/components/expression-input)、[表格导出](./xlsx)、[设计器内核](./designer-kit)。
