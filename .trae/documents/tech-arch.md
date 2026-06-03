## 1. 架构设计

```mermaid
graph TD
    A["index.html 页面结构"] --> B["style.css 样式"]
    A --> C["app.js 逻辑"]
    C --> D["localStorage 数据存储"]
    C --> E["Canvas API 图表绘制"]
```

## 2. 技术描述
- **前端技术栈**：原生 HTML5 + CSS3 + JavaScript (ES6+)
- **初始化方式**：直接创建静态文件，无需构建工具
- **数据存储**：浏览器 localStorage
- **图表绘制**：原生 Canvas API
- **外部依赖**：无任何第三方库

## 3. 文件结构

| 文件路径 | 用途 |
|---------|------|
| /index.html | 主页面结构 |
| /style.css | 全局样式与组件样式 |
| /app.js | 核心业务逻辑 |

## 4. 数据模型

### 4.1 单词数据结构
```javascript
{
  id: string,           // 唯一标识
  japanese: string,     // 日文（汉字/假名）
  kana: string,         // 假名读音
  meaning: string,      // 中文释义
  pos: string,          // 词性：名词/动词/形容词/副词/其他
  nextReview: string,   // 下次复习日期 (YYYY-MM-DD)
  createdAt: string     // 创建日期
}
```

### 4.2 localStorage Key
- `japaneseVocabulary` - 单词列表数组

## 5. 核心算法

### 5.1 间隔重复算法
| 自评等级 | 下次复习间隔 |
|---------|-------------|
| 1 (不认识) | 7天后 |
| 2 (有点印象) | 3天后 |
| 3 (已掌握) | 明天 |

### 5.2 日期计算
```javascript
// 计算下次复习日期
function getNextReviewDate(rating) {
  const days = rating === 1 ? 7 : rating === 2 ? 3 : 1;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}
```

## 6. Canvas 饼图绘制
- 计算各词性单词数量
- 按比例绘制扇形
- 标注词性名称和数量
- 使用五种不同颜色区分词性
